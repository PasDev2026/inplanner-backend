-- ============================================================
-- Módulo de Documentos — Inplanner
--
-- Migración manual e idempotente.
-- Aplicar después de CreateInplannerSchema.sql.
--
-- Todas las PK y FK nuevas usan UUID, excepto area_id,
-- que referencia la tabla existente inplanner.areas(id_area serial).
--
-- Idempotencia:
--   - create table if not exists
--   - create index if not exists
--   - create unique index if not exists
-- La migración puede ejecutarse varias veces sin duplicar objetos.
-- ============================================================

begin;

create schema if not exists inplanner;

-- ------------------------------------------------------------
-- Carpetas y subcarpetas
--
-- privacy_level:
--   0 = Público
--   1 = Solo mi área
--   2 = Solo mi sede
--   3 = Solo mencionados
--   4 = Privado
--
-- La privacidad se administra solo en la carpeta raíz.
-- Las subcarpetas copian los valores y se actualizan en cascada.
-- ------------------------------------------------------------
create table if not exists inplanner.document_folders
(
    id_folder        uuid primary key     default gen_random_uuid(),
    name             varchar(150) not null,
    parent_id        uuid references inplanner.document_folders (id_folder) on delete cascade,
    root_folder_id   uuid references inplanner.document_folders (id_folder) on delete cascade,
    owner_id         uuid         not null references inplanner.users (id_user) on delete restrict,
    privacy_level    smallint     not null default 0 check (privacy_level between 0 and 4),
    area_id          integer references inplanner.areas (id_area) on delete set null,
    sede_id          uuid,
    created_by_id    uuid         not null references inplanner.users (id_user) on delete restrict,
    updated_by_id    uuid references inplanner.users (id_user) on delete set null,
    deleted_by_id    uuid references inplanner.users (id_user) on delete set null,
    deleted_by_name  varchar(200),
    deleted_at       timestamp,
    deleted_batch_id uuid,
    created_at       timestamp    not null default current_timestamp,
    updated_at       timestamp    not null default current_timestamp
);

-- Los nombres de carpeta pueden repetirse. La ruta, sede, área, dueño y fecha
-- permiten distinguirlos. Se eliminan los índices únicos de versiones previas.
drop index if exists inplanner.uq_document_folders_parent_name;
drop index if exists inplanner.uq_document_folders_root_name;

create index if not exists idx_document_folders_parent
    on inplanner.document_folders (parent_id)
    where deleted_at is null;

create index if not exists idx_document_folders_root
    on inplanner.document_folders (root_folder_id)
    where deleted_at is null;

create index if not exists idx_document_folders_owner
    on inplanner.document_folders (owner_id)
    where deleted_at is null;

create index if not exists idx_document_folders_privacy
    on inplanner.document_folders (privacy_level)
    where deleted_at is null;

create index if not exists idx_document_folders_area
    on inplanner.document_folders (area_id)
    where deleted_at is null;

create index if not exists idx_document_folders_sede
    on inplanner.document_folders (sede_id)
    where deleted_at is null;

create index if not exists idx_document_folders_deleted_batch
    on inplanner.document_folders (deleted_batch_id)
    where deleted_at is not null;

-- ------------------------------------------------------------
-- Usuarios mencionados en carpetas con privacidad "Solo mencionados"
--
-- El dueño se considera incluido implícitamente.
-- Solo se insertan filas para carpetas raíz; las subcarpetas
-- heredan la lista a través de root_folder_id.
-- ------------------------------------------------------------
create table if not exists inplanner.document_folder_members
(
    id_member   uuid primary key     default gen_random_uuid(),
    folder_id   uuid         not null references inplanner.document_folders (id_folder) on delete cascade,
    user_id     uuid         not null references inplanner.users (id_user) on delete cascade,
    added_by_id uuid references inplanner.users (id_user) on delete set null,
    created_at  timestamp    not null default current_timestamp,
    constraint uq_document_folder_members unique (folder_id, user_id)
);

create index if not exists idx_document_folder_members_user
    on inplanner.document_folder_members (user_id);

-- ------------------------------------------------------------
-- Documentos
--
-- Siempre pertenecen a una carpeta; no se permiten en la raíz.
-- ------------------------------------------------------------
create table if not exists inplanner.documents
(
    id_document      uuid primary key     default gen_random_uuid(),
    folder_id        uuid         not null references inplanner.document_folders (id_folder) on delete cascade,
    file_name        varchar(255) not null,
    storage_key      text         not null unique,
    mime_type        varchar(150) not null,
    extension        varchar(16)  not null,
    bytes            integer      not null,
    uploaded_by_id   uuid         not null references inplanner.users (id_user) on delete restrict,
    updated_by_id    uuid references inplanner.users (id_user) on delete set null,
    deleted_by_id    uuid references inplanner.users (id_user) on delete set null,
    deleted_by_name  varchar(200),
    deleted_at       timestamp,
    deleted_batch_id uuid,
    created_at       timestamp    not null default current_timestamp,
    updated_at       timestamp    not null default current_timestamp
);

create index if not exists idx_documents_folder
    on inplanner.documents (folder_id)
    where deleted_at is null;

create index if not exists idx_documents_name
    on inplanner.documents (lower(file_name))
    where deleted_at is null;

create index if not exists idx_documents_uploaded_by
    on inplanner.documents (uploaded_by_id);

create index if not exists idx_documents_created_at
    on inplanner.documents (created_at desc)
    where deleted_at is null;

create index if not exists idx_documents_deleted_batch
    on inplanner.documents (deleted_batch_id)
    where deleted_at is not null;

-- ------------------------------------------------------------
-- Permisos por usuario
--
-- VIEWER: solo lectura
-- EDITOR: lectura y escritura
-- NONE:   acceso revocado
--
-- user_id       = usuario que recibe el permiso
-- granted_by_id = superadministrador que asignó el permiso vigente
-- ------------------------------------------------------------
create table if not exists inplanner.document_permissions
(
    id_permission uuid primary key     default gen_random_uuid(),
    user_id       uuid         not null unique references inplanner.users (id_user) on delete cascade,
    permission    varchar(10)  not null check (permission in ('VIEWER', 'EDITOR', 'NONE')),
    granted_by_id uuid references inplanner.users (id_user) on delete set null,
    created_at    timestamp    not null default current_timestamp,
    updated_at    timestamp    not null default current_timestamp
);

create index if not exists idx_document_permissions_level
    on inplanner.document_permissions (permission);

-- ------------------------------------------------------------
-- Opcional: búsqueda difusa por nombre.
-- Requiere privilegios para crear la extensión.
-- Si no está disponible, mantener comentado.
-- ------------------------------------------------------------
-- create extension if not exists pg_trgm;
-- create index if not exists idx_documents_name_trgm
--     on inplanner.documents using gin (file_name gin_trgm_ops)
--     where deleted_at is null;

commit;
