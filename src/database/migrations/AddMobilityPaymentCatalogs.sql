-- ============================================================
-- Movilidad — catálogo de métodos y orígenes de pago
--
-- Reemplaza los valores fijos de transfer_payments:
--   method: TRANSFERENCIA | EFECTIVO
--   origin: BCP | BBVA | PROFORMA
--
-- Ahora Finanzas puede administrar los métodos y orígenes desde
-- Configuración → Pagos. Las columnas method/origin siguen
-- guardando el código del catálogo.
--
-- Idempotente: se puede ejecutar varias veces.
-- ============================================================

begin;

create schema if not exists inplanner;

-- ------------------------------------------------------------
-- Métodos de abono
--
-- origen_modo:
--   NO          -> no lleva origen
--   OPCIONAL    -> puede llevar origen
--   OBLIGATORIO -> debe llevar origen
-- ------------------------------------------------------------
create table if not exists inplanner.mobility_payment_methods
(
    id_method          uuid primary key     default gen_random_uuid(),
    codigo             varchar(30)  not null,
    nombre             varchar(100) not null,
    origen_modo        varchar(15)  not null default 'NO'
        check (origen_modo in ('NO', 'OPCIONAL', 'OBLIGATORIO')),
    requiere_sustento  boolean      not null default true,
    activo             boolean      not null default true,
    orden              integer      not null default 0,
    created_at         timestamptz  not null default current_timestamp,
    updated_at         timestamptz  not null default current_timestamp
);

create unique index if not exists uq_mobility_payment_methods_codigo
    on inplanner.mobility_payment_methods (codigo);

create index if not exists idx_mobility_payment_methods_activo
    on inplanner.mobility_payment_methods (activo);

-- ------------------------------------------------------------
-- Orígenes / fuentes del abono
--
-- Incluye "Proforma" porque el Excel lo usa como origen de los
-- pagos en efectivo. No es un método de pago.
-- ------------------------------------------------------------
create table if not exists inplanner.mobility_payment_sources
(
    id_source  uuid primary key     default gen_random_uuid(),
    codigo     varchar(30)  not null,
    nombre     varchar(100) not null,
    activo     boolean      not null default true,
    orden      integer      not null default 0,
    created_at timestamptz  not null default current_timestamp,
    updated_at timestamptz  not null default current_timestamp
);

create unique index if not exists uq_mobility_payment_sources_codigo
    on inplanner.mobility_payment_sources (codigo);

create index if not exists idx_mobility_payment_sources_activo
    on inplanner.mobility_payment_sources (activo);

-- ------------------------------------------------------------
-- Seeds
-- ------------------------------------------------------------
insert into inplanner.mobility_payment_methods
    (codigo, nombre, origen_modo, requiere_sustento, orden)
select 'EFECTIVO', 'Efectivo', 'OPCIONAL', false, 10
where not exists (
    select 1 from inplanner.mobility_payment_methods where codigo = 'EFECTIVO'
);

insert into inplanner.mobility_payment_methods
    (codigo, nombre, origen_modo, requiere_sustento, orden)
select 'TRANSFERENCIA', 'Transferencia bancaria', 'OBLIGATORIO', true, 20
where not exists (
    select 1 from inplanner.mobility_payment_methods where codigo = 'TRANSFERENCIA'
);

insert into inplanner.mobility_payment_methods
    (codigo, nombre, origen_modo, requiere_sustento, orden)
select 'YAPE', 'Yape', 'NO', true, 30
where not exists (
    select 1 from inplanner.mobility_payment_methods where codigo = 'YAPE'
);

insert into inplanner.mobility_payment_methods
    (codigo, nombre, origen_modo, requiere_sustento, orden)
select 'PLIN', 'Plin', 'NO', true, 40
where not exists (
    select 1 from inplanner.mobility_payment_methods where codigo = 'PLIN'
);

insert into inplanner.mobility_payment_methods
    (codigo, nombre, origen_modo, requiere_sustento, orden)
select 'DEPOSITO', 'Depósito en cuenta', 'OBLIGATORIO', true, 50
where not exists (
    select 1 from inplanner.mobility_payment_methods where codigo = 'DEPOSITO'
);

insert into inplanner.mobility_payment_sources (codigo, nombre, orden)
select 'BCP', 'Banco BCP', 10
where not exists (
    select 1 from inplanner.mobility_payment_sources where codigo = 'BCP'
);

insert into inplanner.mobility_payment_sources (codigo, nombre, orden)
select 'BBVA', 'BBVA', 20
where not exists (
    select 1 from inplanner.mobility_payment_sources where codigo = 'BBVA'
);

insert into inplanner.mobility_payment_sources (codigo, nombre, orden)
select 'INTERBANK', 'Interbank', 30
where not exists (
    select 1 from inplanner.mobility_payment_sources where codigo = 'INTERBANK'
);

insert into inplanner.mobility_payment_sources (codigo, nombre, orden)
select 'CAJA', 'Caja', 40
where not exists (
    select 1 from inplanner.mobility_payment_sources where codigo = 'CAJA'
);

insert into inplanner.mobility_payment_sources (codigo, nombre, orden)
select 'PROFORMA', 'Proforma', 50
where not exists (
    select 1 from inplanner.mobility_payment_sources where codigo = 'PROFORMA'
);

insert into inplanner.mobility_payment_sources (codigo, nombre, orden)
select 'OTRO', 'Otro', 60
where not exists (
    select 1 from inplanner.mobility_payment_sources where codigo = 'OTRO'
);

-- ------------------------------------------------------------
-- Relajar los checks rígidos de transfer_payments
--
-- Los códigos ahora son administrables, por lo que la validación
-- de método/origen/sustento se hace en la aplicación contra el
-- catálogo. La BD solo valida la coherencia básica del estado.
-- ------------------------------------------------------------
alter table inplanner.transfer_payments
    drop constraint if exists transfer_payments_method_check;

alter table inplanner.transfer_payments
    drop constraint if exists transfer_payments_origin_check;

alter table inplanner.transfer_payments
    drop constraint if exists chk_transfer_payments_estado;

alter table inplanner.transfer_payments
    add constraint chk_transfer_payments_estado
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
        )
    );

create index if not exists idx_transfer_payments_method
    on inplanner.transfer_payments (method);

create index if not exists idx_transfer_payments_origin
    on inplanner.transfer_payments (origin);

commit;
