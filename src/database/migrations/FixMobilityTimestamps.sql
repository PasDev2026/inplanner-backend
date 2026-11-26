-- ============================================================
-- Corrección de zonas horarias del módulo de Movilidad
--
-- Contexto:
--   - PostgreSQL corre con TimeZone = UTC.
--   - El backend corre con TimeZone = America/Lima.
--   - Las columnas eran "timestamp" (sin zona horaria), por lo que
--     CURRENT_TIMESTAMP guardaba la hora UTC y node-postgres la leía
--     como hora de Lima. Resultado: +5 horas en el historial.
--
-- Solución:
--   - Convertir las columnas a timestamptz.
--   - Interpretar los valores existentes según su origen:
--       * created_at / updated_at automáticos -> UTC
--       * paid_at / closed_at / updated_at explícitos -> America/Lima
--   - Recalcular updated_at desde el último evento para evitar
--     valores mezclados.
--
-- Migración idempotente: solo altera columnas que aún son
-- "timestamp without time zone".
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. transfer_requests
-- ------------------------------------------------------------
do $$
begin
    if exists (
        select 1
        from information_schema.columns
        where table_schema = 'inplanner'
          and table_name = 'transfer_requests'
          and column_name = 'created_at'
          and data_type = 'timestamp without time zone'
    ) then
        alter table inplanner.transfer_requests
            alter column created_at type timestamptz using created_at at time zone 'UTC',
            alter column updated_at type timestamptz using updated_at at time zone 'UTC',
            alter column closed_at  type timestamptz using closed_at  at time zone 'America/Lima';
    end if;
end $$;

-- ------------------------------------------------------------
-- 2. transfer_request_events
-- ------------------------------------------------------------
do $$
begin
    if exists (
        select 1
        from information_schema.columns
        where table_schema = 'inplanner'
          and table_name = 'transfer_request_events'
          and column_name = 'created_at'
          and data_type = 'timestamp without time zone'
    ) then
        alter table inplanner.transfer_request_events
            alter column created_at type timestamptz using created_at at time zone 'UTC';
    end if;
end $$;

-- ------------------------------------------------------------
-- 3. transfer_request_files
-- ------------------------------------------------------------
do $$
begin
    if exists (
        select 1
        from information_schema.columns
        where table_schema = 'inplanner'
          and table_name = 'transfer_request_files'
          and column_name = 'created_at'
          and data_type = 'timestamp without time zone'
    ) then
        alter table inplanner.transfer_request_files
            alter column created_at type timestamptz using created_at at time zone 'UTC';
    end if;
end $$;

-- ------------------------------------------------------------
-- 4. transfer_payments
-- ------------------------------------------------------------
do $$
begin
    if exists (
        select 1
        from information_schema.columns
        where table_schema = 'inplanner'
          and table_name = 'transfer_payments'
          and column_name = 'created_at'
          and data_type = 'timestamp without time zone'
    ) then
        alter table inplanner.transfer_payments
            alter column created_at type timestamptz using created_at at time zone 'UTC',
            alter column updated_at type timestamptz using updated_at at time zone 'UTC',
            alter column paid_at    type timestamptz using paid_at    at time zone 'America/Lima';
    end if;
end $$;

-- ------------------------------------------------------------
-- 5. Catálogos (consistencia, no visibles en pantalla)
-- ------------------------------------------------------------
do $$
begin
    if exists (
        select 1
        from information_schema.columns
        where table_schema = 'inplanner'
          and table_name = 'mobility_companies'
          and column_name = 'created_at'
          and data_type = 'timestamp without time zone'
    ) then
        alter table inplanner.mobility_companies
            alter column created_at type timestamptz using created_at at time zone 'UTC',
            alter column updated_at type timestamptz using updated_at at time zone 'UTC';
    end if;
end $$;

do $$
begin
    if exists (
        select 1
        from information_schema.columns
        where table_schema = 'inplanner'
          and table_name = 'mobility_locations'
          and column_name = 'created_at'
          and data_type = 'timestamp without time zone'
    ) then
        alter table inplanner.mobility_locations
            alter column created_at type timestamptz using created_at at time zone 'UTC',
            alter column updated_at type timestamptz using updated_at at time zone 'UTC';
    end if;
end $$;

do $$
begin
    if exists (
        select 1
        from information_schema.columns
        where table_schema = 'inplanner'
          and table_name = 'mobility_payment_methods'
          and column_name = 'created_at'
          and data_type = 'timestamp without time zone'
    ) then
        alter table inplanner.mobility_payment_methods
            alter column created_at type timestamptz using created_at at time zone 'UTC',
            alter column updated_at type timestamptz using updated_at at time zone 'UTC';
    end if;
end $$;

do $$
begin
    if exists (
        select 1
        from information_schema.columns
        where table_schema = 'inplanner'
          and table_name = 'mobility_payment_sources'
          and column_name = 'created_at'
          and data_type = 'timestamp without time zone'
    ) then
        alter table inplanner.mobility_payment_sources
            alter column created_at type timestamptz using created_at at time zone 'UTC',
            alter column updated_at type timestamptz using updated_at at time zone 'UTC';
    end if;
end $$;

do $$
begin
    if exists (
        select 1
        from information_schema.columns
        where table_schema = 'inplanner'
          and table_name = 'mobility_user_roles'
          and column_name = 'created_at'
          and data_type = 'timestamp without time zone'
    ) then
        alter table inplanner.mobility_user_roles
            alter column created_at type timestamptz using created_at at time zone 'UTC';
    end if;
end $$;

-- ------------------------------------------------------------
-- 6. Recalcular updated_at de solicitudes desde el último evento
-- ------------------------------------------------------------
update inplanner.transfer_requests r
set updated_at = coalesce(
        (
            select max(e.created_at)
            from inplanner.transfer_request_events e
            where e.request_id = r.id_request
        ),
        r.created_at
    );

-- ------------------------------------------------------------
-- 7. Recalcular updated_at de pagos
-- ------------------------------------------------------------
update inplanner.transfer_payments
set updated_at = coalesce(paid_at, created_at);

commit;
