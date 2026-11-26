-- ============================================================
-- Movilidad — restringir el rol local a FINANZAS
--
-- La administración de empresas, ubicaciones y asignaciones es
-- exclusiva del SUPER_ADMINISTRADOR. El único rol local del
-- módulo es FINANZAS (Kathy y Andrés).
--
-- Idempotente: se puede ejecutar varias veces.
-- ============================================================

begin;

-- Limpia asignaciones del rol retirado.
delete from inplanner.mobility_user_roles
where rol = 'ADMIN_CATALOGOS';

-- Reemplaza el check anterior por uno que solo admite FINANZAS.
alter table inplanner.mobility_user_roles
    drop constraint if exists mobility_user_roles_rol_check;

alter table inplanner.mobility_user_roles
    add constraint mobility_user_roles_rol_check check (rol = 'FINANZAS');

commit;
