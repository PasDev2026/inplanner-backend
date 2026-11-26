-- ============================================================
-- Módulo de Movilidad / Solicitud de Traslados — Inplanner
--
-- Migración manual e idempotente.
-- Aplicar después de CreateInplannerSchema.sql.
--
-- Contenido:
--   1. mobility_companies  (empresas que financian los traslados)
--   2. mobility_locations  (sedes/puntos de origen y destino)
--   3. mobility_user_roles (solo Finanzas/Controller)
--   4. users.jefe_id + users.company_id
--   5. transfer_requests   (solicitud de traslado)
--   6. transfer_request_files
--   7. transfer_request_events (auditoría de estados)
--   8. transfer_payments   (control de pagos, 1:1 con la solicitud)
--   9. Seeds de empresas y ubicaciones
--
-- Idempotencia:
--   - create table if not exists
--   - create index if not exists
--   - add column if not exists
--   - constraints verificadas con pg_constraint
--   - seeds con "where not exists"
--
-- Estructura de estados de la solicitud:
--   PENDIENTE_JEFATURA -> PENDIENTE_FINANZAS -> OK -> SUSTENTADO -> PAGADO
--   Cualquier aprobación puede derivar en RECHAZADO.
--   PAGADO y RECHAZADO son estados finales (la solicitud se cierra).
-- ============================================================

begin;

create schema if not exists inplanner;

-- ------------------------------------------------------------
-- 1. Empresas
--
-- La empresa seleccionada en la solicitud debe coincidir con la
-- empresa del colaborador (users.company_id). La validación de
-- negocio se realiza en el servicio; aquí solo se guarda la FK.
-- ------------------------------------------------------------
create table if not exists inplanner.mobility_companies
(
    id_company uuid primary key     default gen_random_uuid(),
    nombre     varchar(150) not null,
    ruc        varchar(11) check (ruc is null or ruc ~ '^(10|15|17|20)[0-9]{9}$'),
    activo     boolean      not null default true,
    created_at timestamptz  not null default current_timestamp,
    updated_at timestamptz  not null default current_timestamp
);

create unique index if not exists uq_mobility_companies_nombre
    on inplanner.mobility_companies (lower(nombre));

create unique index if not exists uq_mobility_companies_ruc
    on inplanner.mobility_companies (ruc)
    where ruc is not null;

create index if not exists idx_mobility_companies_activo
    on inplanner.mobility_companies (activo);

-- ------------------------------------------------------------
-- 2. Ubicaciones (origen y destino)
--
-- Catálogo propio del módulo. No se reutilizan las sedes del
-- centralizado porque las direcciones del Excel son oficinas
-- concretas (Hub, Sur, Golf, etc.).
-- ------------------------------------------------------------
create table if not exists inplanner.mobility_locations
(
    id_location uuid primary key     default gen_random_uuid(),
    nombre      varchar(150) not null,
    direccion   text,
    activo      boolean      not null default true,
    created_at  timestamptz  not null default current_timestamp,
    updated_at  timestamptz  not null default current_timestamp
);

create unique index if not exists uq_mobility_locations_nombre
    on inplanner.mobility_locations (lower(nombre));

create index if not exists idx_mobility_locations_activo
    on inplanner.mobility_locations (activo);

-- ------------------------------------------------------------
-- 3. Roles locales de movilidad
--
-- Los roles del centralizado son clínicos y no incluyen Finanzas.
-- El único rol local del módulo es FINANZAS:
--   FINANZAS -> Kathy y Andrés: aprueban, pagan y cierran.
--
-- El mantenimiento de empresas, ubicaciones y asignaciones es
-- exclusivo del SUPER_ADMINISTRADOR, que no requiere un rol local.
-- ------------------------------------------------------------
create table if not exists inplanner.mobility_user_roles
(
    id_user_role  uuid primary key     default gen_random_uuid(),
    user_id       uuid         not null references inplanner.users (id_user) on delete cascade,
    rol           varchar(20)  not null check (rol = 'FINANZAS'),
    assigned_by_id uuid references inplanner.users (id_user) on delete set null,
    created_at    timestamptz  not null default current_timestamp,
    constraint uq_mobility_user_roles unique (user_id, rol)
);

create index if not exists idx_mobility_user_roles_user
    on inplanner.mobility_user_roles (user_id);

create index if not exists idx_mobility_user_roles_rol
    on inplanner.mobility_user_roles (rol);

-- ------------------------------------------------------------
-- 4. Datos de movilidad en users
--
-- jefe_id    -> jefe directo que aprueba en primera instancia.
-- company_id -> empresa (planilla) a la que pertenece el colaborador.
--
-- Sin jefe o sin empresa, el usuario no puede crear solicitudes.
-- ------------------------------------------------------------
alter table inplanner.users
    add column if not exists jefe_id uuid;

alter table inplanner.users
    add column if not exists company_id uuid;

do $$
begin
    if not exists (
        select 1
        from pg_constraint
        where conrelid = 'inplanner.users'::regclass
          and conname = 'fk_users_jefe'
    ) then
        alter table inplanner.users
            add constraint fk_users_jefe
            foreign key (jefe_id) references inplanner.users (id_user)
            on delete set null;
    end if;

    if not exists (
        select 1
        from pg_constraint
        where conrelid = 'inplanner.users'::regclass
          and conname = 'fk_users_company'
    ) then
        alter table inplanner.users
            add constraint fk_users_company
            foreign key (company_id) references inplanner.mobility_companies (id_company)
            on delete set null;
    end if;

    if not exists (
        select 1
        from pg_constraint
        where conrelid = 'inplanner.users'::regclass
          and conname = 'chk_users_jefe_distinto'
    ) then
        alter table inplanner.users
            add constraint chk_users_jefe_distinto
            check (jefe_id is null or jefe_id <> id_user);
    end if;
end $$;

create index if not exists idx_users_jefe
    on inplanner.users (jefe_id);

create index if not exists idx_users_company
    on inplanner.users (company_id);

-- ------------------------------------------------------------
-- 5. Solicitudes de traslado
--
-- Origen y destino:
--   - Deben informarse por catálogo (origin_location_id) o por
--     texto libre (origin_other), nunca ambos ni ninguno.
--   - Deben ser distintos.
--
-- Montos:
--   - estimated_amount: estimado antes del viaje, obligatorio.
--   - final_amount: real después del viaje, obligatorio al sustentar.
--   - La diferencia se calcula en la aplicación.
-- ------------------------------------------------------------
create table if not exists inplanner.transfer_requests
(
    id_request             uuid primary key     default gen_random_uuid(),
    company_id             uuid         not null references inplanner.mobility_companies (id_company) on delete restrict,
    requester_id           uuid         not null references inplanner.users (id_user) on delete restrict,
    -- Jefe que debe aprobar, copiado de users.jefe_id al crear la solicitud.
    -- Se guarda aquí para que un cambio posterior de jefatura no altere
    -- el flujo de aprobación de una solicitud ya registrada.
    supervisor_id          uuid references inplanner.users (id_user) on delete set null,
    travel_date            date         not null,
    origin_location_id     uuid references inplanner.mobility_locations (id_location) on delete restrict,
    origin_other           varchar(200),
    destination_location_id uuid references inplanner.mobility_locations (id_location) on delete restrict,
    destination_other      varchar(200),
    reason                 text         not null,
    estimated_amount       numeric(12, 2) not null check (estimated_amount > 0),
    currency               varchar(3)   not null default 'PEN' check (currency = upper(currency) and length(currency) = 3),
    status                 varchar(30)  not null default 'PENDIENTE_JEFATURA'
        check (status in (
            'PENDIENTE_JEFATURA',
            'PENDIENTE_FINANZAS',
            'OK',
            'SUSTENTADO',
            'PAGADO',
            'RECHAZADO'
        )),
    final_amount           numeric(12, 2) check (final_amount is null or final_amount > 0),
    created_at             timestamptz  not null default current_timestamp,
    updated_at             timestamptz  not null default current_timestamp,
    closed_at              timestamptz,

    -- Origen: exactamente un mecanismo de identificación y texto no vacío.
    constraint chk_transfer_requests_origin
        check (
            (origin_location_id is not null and origin_other is null)
            or
            (origin_location_id is null and origin_other is not null and length(btrim(origin_other)) > 0)
        ),

    -- Destino: exactamente un mecanismo de identificación y texto no vacío.
    constraint chk_transfer_requests_destination
        check (
            (destination_location_id is not null and destination_other is null)
            or
            (destination_location_id is null and destination_other is not null and length(btrim(destination_other)) > 0)
        ),

    -- Origen distinto de destino por catálogo y por texto libre.
    constraint chk_transfer_requests_distintos
        check (
            (origin_location_id is null or destination_location_id is null or origin_location_id <> destination_location_id)
            and
            (origin_other is null or destination_other is null or lower(btrim(origin_other)) <> lower(btrim(destination_other)))
        ),

    -- El monto final solo existe desde que el solicitante sustenta.
    constraint chk_transfer_requests_final_amount
        check (final_amount is null or status in ('SUSTENTADO', 'PAGADO')),

    -- Cierre coherente con estados finales.
    constraint chk_transfer_requests_closed
        check (
            (status in ('PAGADO', 'RECHAZADO') and closed_at is not null)
            or (status not in ('PAGADO', 'RECHAZADO') and closed_at is null)
        )
);

create index if not exists idx_transfer_requests_requester
    on inplanner.transfer_requests (requester_id, created_at desc);

create index if not exists idx_transfer_requests_supervisor
    on inplanner.transfer_requests (supervisor_id, status, created_at desc);

create index if not exists idx_transfer_requests_company
    on inplanner.transfer_requests (company_id, created_at desc);

create index if not exists idx_transfer_requests_status
    on inplanner.transfer_requests (status, created_at desc);

create index if not exists idx_transfer_requests_travel_date
    on inplanner.transfer_requests (travel_date);

create index if not exists idx_transfer_requests_created_at
    on inplanner.transfer_requests (created_at desc);

-- ------------------------------------------------------------
-- 6. Archivos de la solicitud
--
-- kind:
--   EVIDENCIA           -> sustento del taxi (Yape, recibo, etc.)
--   SUSTENTO_DEVOLUCION -> foto/comprobante de la transferencia
--
-- Formatos permitidos: imágenes y PDF. Límite de 25 MB validado
-- en la aplicación. El binario vive en S3; aquí solo la metadata.
-- ------------------------------------------------------------
create table if not exists inplanner.transfer_request_files
(
    id_file       uuid primary key     default gen_random_uuid(),
    request_id    uuid         not null references inplanner.transfer_requests (id_request) on delete cascade,
    kind          varchar(30)  not null check (kind in ('EVIDENCIA', 'SUSTENTO_DEVOLUCION')),
    file_name     varchar(255) not null,
    mime_type     varchar(100) not null
        check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
    bytes         integer      not null check (bytes > 0),
    storage_key   text         not null unique,
    uploaded_by_id uuid        not null references inplanner.users (id_user) on delete restrict,
    created_at    timestamptz  not null default current_timestamp
);

create index if not exists idx_transfer_request_files_request
    on inplanner.transfer_request_files (request_id, kind);

create index if not exists idx_transfer_request_files_uploaded_by
    on inplanner.transfer_request_files (uploaded_by_id);

-- ------------------------------------------------------------
-- 7. Auditoría de la solicitud
--
-- Cada creación, aprobación, rechazo, sustento y pago deja un
-- evento con usuario, fecha y hora. El comentario es obligatorio
-- en los rechazos (validado en el servicio).
-- ------------------------------------------------------------
create table if not exists inplanner.transfer_request_events
(
    id_event    uuid primary key     default gen_random_uuid(),
    request_id  uuid         not null references inplanner.transfer_requests (id_request) on delete cascade,
    event_type  varchar(30)  not null
        check (event_type in (
            'CREATED',
            'SUPERVISOR_APPROVED',
            'SUPERVISOR_REJECTED',
            'FINANCE_APPROVED',
            'FINANCE_REJECTED',
            'EVIDENCE_UPLOADED',
            'PAYMENT_REGISTERED'
        )),
    from_status varchar(30),
    to_status   varchar(30),
    actor_id    uuid         not null references inplanner.users (id_user) on delete restrict,
    comment     text,
    created_at  timestamptz  not null default current_timestamp
);

create index if not exists idx_transfer_request_events_request
    on inplanner.transfer_request_events (request_id, created_at);

create index if not exists idx_transfer_request_events_actor
    on inplanner.transfer_request_events (actor_id);

-- ------------------------------------------------------------
-- 8. Control de pagos (1:1 con la solicitud)
--
-- Se crea junto con la solicitud en estado PENDIENTE.
--
-- Reglas:
--   - Solo se marca PAGADO desde SUSTENTADO (validado en servicio).
--   - TRANSFERENCIA exige origin (BCP, BBVA, PROFORMA), paid_at y
--     paid_by_id, además de al menos un archivo SUSTENTO_DEVOLUCION.
--   - EFECTIVO no lleva origin ni adjunto.
--   - PENDIENTE no lleva datos de pago.
-- ------------------------------------------------------------
create table if not exists inplanner.transfer_payments
(
    id_payment uuid primary key     default gen_random_uuid(),
    request_id uuid         not null unique references inplanner.transfer_requests (id_request) on delete cascade,
    status     varchar(20)  not null default 'PENDIENTE'
        check (status in ('PENDIENTE', 'PAGADO')),
    method     varchar(20)  check (method in ('TRANSFERENCIA', 'EFECTIVO')),
    origin     varchar(20)  check (origin in ('BCP', 'BBVA', 'PROFORMA')),
    paid_by_id uuid references inplanner.users (id_user) on delete set null,
    paid_at    timestamptz,
    created_at timestamptz  not null default current_timestamp,
    updated_at timestamptz  not null default current_timestamp,

    constraint chk_transfer_payments_estado
        check (
            (
                status = 'PENDIENTE'
                and method is null
                and origin is null
                and paid_by_id is null
                and paid_at is null
            )
            or
            (
                status = 'PAGADO'
                and method is not null
                and paid_by_id is not null
                and paid_at is not null
                and (
                    (method = 'TRANSFERENCIA' and origin is not null)
                    or
                    (method = 'EFECTIVO' and origin is null)
                )
            )
        )
);

create index if not exists idx_transfer_payments_status
    on inplanner.transfer_payments (status);

-- ------------------------------------------------------------
-- 9. Seeds
--
-- Empresas y ubicaciones iniciales del requerimiento.
-- Los nombres de Sánchez Carrión y Arenales quedan pendientes de
-- confirmar; se cargan con un nombre neutro.
-- ------------------------------------------------------------
insert into inplanner.mobility_companies (nombre)
select 'Insalud Hub S.A.C.'
where not exists (
    select 1 from inplanner.mobility_companies where lower(nombre) = lower('Insalud Hub S.A.C.')
);

insert into inplanner.mobility_companies (nombre)
select 'Insalud Sur Medic S.A.C.'
where not exists (
    select 1 from inplanner.mobility_companies where lower(nombre) = lower('Insalud Sur Medic S.A.C.')
);

insert into inplanner.mobility_locations (nombre, direccion)
select 'Hub', 'Av. Manuel Olguín 335, Santiago de Surco (Link Tower)'
where not exists (
    select 1 from inplanner.mobility_locations where lower(nombre) = lower('Hub')
);

insert into inplanner.mobility_locations (nombre, direccion)
select 'Sur', 'Mz. J Lote 27, A.H. José Carlos Mariátegui, San Juan de Miraflores'
where not exists (
    select 1 from inplanner.mobility_locations where lower(nombre) = lower('Sur')
);

insert into inplanner.mobility_locations (nombre, direccion)
select 'Golf', 'Av. Circunvalación Golf Los Inkas 206-208, Torre Los Inkas, Santiago de Surco'
where not exists (
    select 1 from inplanner.mobility_locations where lower(nombre) = lower('Golf')
);

insert into inplanner.mobility_locations (nombre, direccion)
select 'Sánchez Carrión', 'Av. Faustino Sánchez Carrión 615'
where not exists (
    select 1 from inplanner.mobility_locations where lower(nombre) = lower('Sánchez Carrión')
);

insert into inplanner.mobility_locations (nombre, direccion)
select 'Arenales', 'Av. Arenales 1912, piso 13, oficina 1303, Lince'
where not exists (
    select 1 from inplanner.mobility_locations where lower(nombre) = lower('Arenales')
);

commit;
