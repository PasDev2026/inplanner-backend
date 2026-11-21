-- ============================================================
-- ML Foundation — Inplanner
--
-- Migración manual e idempotente para QA/PROD.
-- Aplicar después de CreateInplannerSchema.sql en instalaciones nuevas.
--
-- Contenido:
--   1. completed_at + completed_at_source en tasks/projects + backfill + triggers
--   2. task_snapshots + triggers de captura
--   3. ml_models (registro de modelos)
--   4. ml_predictions (auditoría/monitoreo) + outcome triggers task/project
--
-- Notas:
--   - El modelo binario (.json) NO se guarda en PostgreSQL.
--     Se guarda en S3/MinIO/volumen; aquí solo va la metadata.
--   - El backfill histórico usa updated_at como proxy de finalización.
--   - Las tablas son idempotentes: se pueden volver a ejecutar.
-- ============================================================

begin;

create schema if not exists inplanner;

-- ============================================================
-- 1. completed_at
-- ============================================================

alter table inplanner.tasks
    add column if not exists completed_at timestamp;

alter table inplanner.tasks
    add column if not exists completed_at_source text;

alter table inplanner.projects
    add column if not exists completed_at timestamp;

alter table inplanner.projects
    add column if not exists completed_at_source text;

-- Restricciones de origen (idempotentes).
do $$
begin
    if not exists (
        select 1
        from pg_constraint
        where conrelid = 'inplanner.tasks'::regclass
          and conname = 'chk_tasks_completed_at_source'
    ) then
        alter table inplanner.tasks
            add constraint chk_tasks_completed_at_source
            check (
                completed_at_source is null
                or completed_at_source in ('trigger', 'proxy_updated_at', 'manual', 'import')
            );
    end if;

    if not exists (
        select 1
        from pg_constraint
        where conrelid = 'inplanner.projects'::regclass
          and conname = 'chk_projects_completed_at_source'
    ) then
        alter table inplanner.projects
            add constraint chk_projects_completed_at_source
            check (
                completed_at_source is null
                or completed_at_source in ('trigger', 'proxy_updated_at', 'manual', 'import')
            );
    end if;
end $$;

-- Backfill histórico.
-- IMPORTANTE: se ejecuta antes de crear los triggers para que el valor
-- histórico sea updated_at y no now(). Se marca como proxy para que el
-- entrenamiento pueda filtrar solo datos limpios.
update inplanner.tasks
set completed_at = coalesce(completed_at, updated_at),
    completed_at_source = coalesce(completed_at_source, 'proxy_updated_at')
where status = 4;

update inplanner.projects
set completed_at = coalesce(completed_at, updated_at),
    completed_at_source = coalesce(completed_at_source, 'proxy_updated_at')
where status = 3;

comment on column inplanner.tasks.completed_at is
    'Fecha de finalización. Proxy histórico con updated_at; a partir de la migración la mantiene un trigger.';

comment on column inplanner.tasks.completed_at_source is
    'Origen de completed_at: trigger, proxy_updated_at, manual o import. El entrenamiento debe usar solo trigger.';

comment on column inplanner.projects.completed_at is
    'Fecha de finalización del proyecto. Proxy histórico con updated_at; a partir de la migración la mantiene un trigger.';

comment on column inplanner.projects.completed_at_source is
    'Origen de completed_at: trigger, proxy_updated_at, manual o import. El entrenamiento debe usar solo trigger.';

create or replace function inplanner.set_task_completed_at()
returns trigger as $$
begin
    if new.status = 4 then
        if new.completed_at is null then
            new.completed_at = now();
            new.completed_at_source = 'trigger';
        elsif new.completed_at_source is null then
            new.completed_at_source = 'manual';
        end if;
    else
        new.completed_at = null;
        new.completed_at_source = null;
    end if;
    return new;
end;
$$ language plpgsql;

drop trigger if exists trg_tasks_completed_at on inplanner.tasks;
create trigger trg_tasks_completed_at
before insert or update on inplanner.tasks
for each row execute function inplanner.set_task_completed_at();

create or replace function inplanner.set_project_completed_at()
returns trigger as $$
begin
    if new.status = 3 then
        if new.completed_at is null then
            new.completed_at = now();
            new.completed_at_source = 'trigger';
        elsif new.completed_at_source is null then
            new.completed_at_source = 'manual';
        end if;
    else
        new.completed_at = null;
        new.completed_at_source = null;
    end if;
    return new;
end;
$$ language plpgsql;

drop trigger if exists trg_projects_completed_at on inplanner.projects;
create trigger trg_projects_completed_at
before insert or update on inplanner.projects
for each row execute function inplanner.set_project_completed_at();

-- ============================================================
-- 2. task_snapshots
-- ============================================================

create table if not exists inplanner.task_snapshots
(
    id_snapshot        bigserial primary key,
    task_id            integer   not null references inplanner.tasks (id_task) on delete cascade,
    project_id         integer   not null references inplanner.projects (id_project) on delete cascade,
    snapshot_at        timestamp not null default current_timestamp,
    source             text      not null default 'task',
    status             smallint,
    priority           smallint,
    start_date         timestamp,
    due_date           timestamp,
    parent_task_id     integer,
    name_length        integer,
    description_length integer,
    assignees_count    integer,
    subtasks_count     integer,
    notes_count        integer,
    project_status     smallint,
    project_priority   smallint,
    project_start_date timestamp,
    project_due_date   timestamp,
    project_progress   numeric(6, 2),
    constraint chk_task_snapshots_source check (
        source in ('initial', 'task', 'assignment', 'note', 'subtask', 'daily')
    ),
    constraint chk_task_snapshots_counts check (
        (name_length is null or name_length >= 0)
        and (description_length is null or description_length >= 0)
        and (assignees_count is null or assignees_count >= 0)
        and (subtasks_count is null or subtasks_count >= 0)
        and (notes_count is null or notes_count >= 0)
    ),
    constraint chk_task_snapshots_progress check (
        project_progress is null
        or (project_progress >= 0 and project_progress <= 100)
    )
);

create index if not exists idx_task_snapshots_task
    on inplanner.task_snapshots (task_id, snapshot_at desc);

create index if not exists idx_task_snapshots_project
    on inplanner.task_snapshots (project_id, snapshot_at desc);

create index if not exists idx_task_snapshots_date
    on inplanner.task_snapshots (snapshot_at desc);

create index if not exists idx_task_snapshots_source
    on inplanner.task_snapshots (source, snapshot_at desc);

comment on table inplanner.task_snapshots is
    'Historial point-in-time de features de tareas para entrenamiento y monitoreo.';

/**
 * Captura un snapshot del estado actual de una tarea.
 * Se usa desde triggers y puede invocarse desde un job diario.
 */
create or replace function inplanner.capture_task_snapshot_for(
    p_task_id integer,
    p_source text
)
returns void as $$
begin
    insert into inplanner.task_snapshots (
        task_id,
        project_id,
        snapshot_at,
        source,
        status,
        priority,
        start_date,
        due_date,
        parent_task_id,
        name_length,
        description_length,
        assignees_count,
        subtasks_count,
        notes_count,
        project_status,
        project_priority,
        project_start_date,
        project_due_date,
        project_progress
    )
    select
        t.id_task,
        t.project_id,
        now()::timestamp,
        p_source,
        t.status,
        t.priority,
        t.start_date,
        t.due_date,
        t.parent_task_id,
        char_length(t.task_name),
        char_length(coalesce(t.task_description, '')),
        (select count(*)::int from inplanner.task_assignments ta where ta.task_id = t.id_task),
        (select count(*)::int from inplanner.tasks c where c.parent_task_id = t.id_task),
        (select count(*)::int from inplanner.notes n where n.task_id = t.id_task),
        p.status,
        p.priority,
        p.start_date,
        p.due_date,
        coalesce((
            select count(*) filter (where pt.status = 4) * 100.0 / nullif(count(*), 0)
            from inplanner.tasks pt
            where pt.project_id = t.project_id
        ), 0)
    from inplanner.tasks t
    join inplanner.projects p on p.id_project = t.project_id
    where t.id_task = p_task_id;
end;
$$ language plpgsql;

-- Trigger de creación de tarea.
create or replace function inplanner.trg_tasks_snapshot_insert()
returns trigger as $$
begin
    perform inplanner.capture_task_snapshot_for(new.id_task, 'task');

    if new.parent_task_id is not null then
        perform inplanner.capture_task_snapshot_for(new.parent_task_id, 'subtask');
    end if;

    return new;
end;
$$ language plpgsql;

drop trigger if exists trg_tasks_snapshot_insert on inplanner.tasks;
create trigger trg_tasks_snapshot_insert
after insert on inplanner.tasks
for each row execute function inplanner.trg_tasks_snapshot_insert();

-- Trigger de cambios relevantes de tarea.
create or replace function inplanner.trg_tasks_snapshot_update()
returns trigger as $$
begin
    perform inplanner.capture_task_snapshot_for(new.id_task, 'task');

    if new.parent_task_id is not null then
        perform inplanner.capture_task_snapshot_for(new.parent_task_id, 'subtask');
    end if;

    if tg_op = 'UPDATE' then
        if old.parent_task_id is distinct from new.parent_task_id
           and old.parent_task_id is not null then
            perform inplanner.capture_task_snapshot_for(old.parent_task_id, 'subtask');
        end if;
    end if;

    return new;
end;
$$ language plpgsql;

drop trigger if exists trg_tasks_snapshot_update on inplanner.tasks;
create trigger trg_tasks_snapshot_update
after update of status, priority, start_date, due_date, parent_task_id, task_name, task_description
on inplanner.tasks
for each row execute function inplanner.trg_tasks_snapshot_update();

-- Trigger de borrado de tarea: actualiza el snapshot del padre.
create or replace function inplanner.trg_tasks_snapshot_delete()
returns trigger as $$
begin
    if old.parent_task_id is not null then
        perform inplanner.capture_task_snapshot_for(old.parent_task_id, 'subtask');
    end if;
    return old;
end;
$$ language plpgsql;

drop trigger if exists trg_tasks_snapshot_delete on inplanner.tasks;
create trigger trg_tasks_snapshot_delete
after delete on inplanner.tasks
for each row execute function inplanner.trg_tasks_snapshot_delete();

-- Trigger de cambios de asignaciones.
create or replace function inplanner.trg_task_assignments_snapshot()
returns trigger as $$
declare
    v_task_id integer;
begin
    if tg_op = 'DELETE' then
        v_task_id := old.task_id;
    else
        v_task_id := new.task_id;
    end if;

    perform inplanner.capture_task_snapshot_for(v_task_id, 'assignment');

    if tg_op = 'DELETE' then
        return old;
    end if;
    return new;
end;
$$ language plpgsql;

drop trigger if exists trg_task_assignments_snapshot on inplanner.task_assignments;
create trigger trg_task_assignments_snapshot
after insert or delete on inplanner.task_assignments
for each row execute function inplanner.trg_task_assignments_snapshot();

-- Trigger de cambios de notas.
create or replace function inplanner.trg_notes_snapshot()
returns trigger as $$
declare
    v_task_id integer;
begin
    if tg_op = 'DELETE' then
        v_task_id := old.task_id;
    else
        v_task_id := new.task_id;
    end if;

    perform inplanner.capture_task_snapshot_for(v_task_id, 'note');

    if tg_op = 'DELETE' then
        return old;
    end if;
    return new;
end;
$$ language plpgsql;

drop trigger if exists trg_notes_snapshot on inplanner.notes;
create trigger trg_notes_snapshot
after insert or update or delete on inplanner.notes
for each row execute function inplanner.trg_notes_snapshot();

-- Snapshot inicial de las tareas existentes.
-- Es idempotente: solo inserta si no existe un snapshot 'initial' para la tarea.
select inplanner.capture_task_snapshot_for(t.id_task, 'initial')
from inplanner.tasks t
where not exists (
    select 1
    from inplanner.task_snapshots s
    where s.task_id = t.id_task
      and s.source = 'initial'
);

-- ============================================================
-- 3. ml_models
-- ============================================================

create table if not exists inplanner.ml_models
(
    id_model       bigserial primary key,
    model_name     text      not null,
    version        text      not null,
    artifact_path  text      not null,
    checksum       text,
    feature_schema jsonb     not null,
    metrics        jsonb     not null default '{}'::jsonb,
    training_rows  integer,
    positive_rate  numeric(6, 4),
    threshold      numeric(6, 4),
    status         text      not null default 'training',
    trained_at     timestamp,
    activated_at   timestamp,
    notes          text,
    created_at     timestamp not null default current_timestamp,
    constraint uq_ml_models_name_version unique (model_name, version),
    constraint chk_ml_models_status check (
        status in ('training', 'active', 'archived', 'failed')
    ),
    constraint chk_ml_models_training_rows check (
        training_rows is null or training_rows >= 0
    ),
    constraint chk_ml_models_positive_rate check (
        positive_rate is null or (positive_rate >= 0 and positive_rate <= 1)
    ),
    constraint chk_ml_models_threshold check (
        threshold is null or (threshold >= 0 and threshold <= 1)
    )
);

create unique index if not exists uq_ml_models_active
    on inplanner.ml_models (model_name)
    where status = 'active';

create index if not exists idx_ml_models_status
    on inplanner.ml_models (status, created_at desc);

comment on table inplanner.ml_models is
    'Registro de versiones de modelos ML. El binario vive en S3/MinIO/volumen.';

-- ============================================================
-- 4. ml_predictions
-- ============================================================

create table if not exists inplanner.ml_predictions
(
    id_prediction          bigserial primary key,
    id_model               bigint references inplanner.ml_models (id_model) on delete set null,
    model_version          text      not null,
    entity_type            text      not null,
    entity_id              bigint    not null,
    project_id             integer references inplanner.projects (id_project) on delete set null,
    features               jsonb     not null,
    feature_schema_version text,
    probability            numeric(6, 4) not null,
    risk_level             text      not null,
    threshold              numeric(6, 4),
    source                 text      not null default 'api',
    requested_by           uuid references inplanner.users (id_user) on delete set null,
    latency_ms             integer,
    actual_label           smallint,
    actual_completed_at    timestamp,
    outcome_recorded_at    timestamp,
    created_at             timestamp not null default current_timestamp,
    constraint chk_ml_predictions_entity_type check (
        entity_type in ('task', 'project')
    ),
    constraint chk_ml_predictions_probability check (
        probability >= 0 and probability <= 1
    ),
    constraint chk_ml_predictions_threshold check (
        threshold is null or (threshold >= 0 and threshold <= 1)
    ),
    constraint chk_ml_predictions_risk_level check (
        risk_level in ('low', 'medium', 'high')
    ),
    constraint chk_ml_predictions_source check (
        source in ('api', 'batch', 'shadow')
    ),
    constraint chk_ml_predictions_latency check (
        latency_ms is null or latency_ms >= 0
    ),
    constraint chk_ml_predictions_actual_label check (
        actual_label is null or actual_label in (0, 1)
    )
);

create index if not exists idx_ml_predictions_entity
    on inplanner.ml_predictions (entity_type, entity_id, created_at desc);

create index if not exists idx_ml_predictions_model
    on inplanner.ml_predictions (model_version, created_at desc);

create index if not exists idx_ml_predictions_project
    on inplanner.ml_predictions (project_id, created_at desc);

create index if not exists idx_ml_predictions_outcome
    on inplanner.ml_predictions (actual_label);

comment on table inplanner.ml_predictions is
    'Auditoría de predicciones generadas. No es caché; la caché vive en NestJS.';

-- Registra el resultado real cuando una tarea se completa.
create or replace function inplanner.record_task_prediction_outcome(
    p_task_id integer
)
returns void as $$
begin
    update inplanner.ml_predictions mp
    set actual_label = case
            when t.completed_at > t.due_date then 1
            else 0
        end,
        actual_completed_at = t.completed_at,
        outcome_recorded_at = now()
    from inplanner.tasks t
    where t.id_task = p_task_id
      and mp.entity_type = 'task'
      and mp.entity_id = t.id_task
      and t.status = 4
      and t.completed_at is not null
      and t.completed_at_source = 'trigger'
      and t.due_date is not null
      and mp.actual_label is null;
end;
$$ language plpgsql;

create or replace function inplanner.trg_tasks_prediction_outcome()
returns trigger as $$
begin
    if new.status = 4 then
        perform inplanner.record_task_prediction_outcome(new.id_task);
    else
        -- Si la tarea se reabre, el outcome deja de ser final.
        update inplanner.ml_predictions
        set actual_label = null,
            actual_completed_at = null,
            outcome_recorded_at = null
        where entity_type = 'task'
          and entity_id = new.id_task;
    end if;

    return new;
end;
$$ language plpgsql;

drop trigger if exists trg_tasks_prediction_outcome on inplanner.tasks;
create trigger trg_tasks_prediction_outcome
after update of status on inplanner.tasks
for each row execute function inplanner.trg_tasks_prediction_outcome();

-- Registra el resultado real cuando un proyecto se completa.
create or replace function inplanner.record_project_prediction_outcome(
    p_project_id integer
)
returns void as $$
begin
    update inplanner.ml_predictions mp
    set actual_label = case
            when p.completed_at > p.due_date then 1
            else 0
        end,
        actual_completed_at = p.completed_at,
        outcome_recorded_at = now()
    from inplanner.projects p
    where p.id_project = p_project_id
      and mp.entity_type = 'project'
      and mp.entity_id = p.id_project
      and p.status = 3
      and p.completed_at is not null
      and p.completed_at_source = 'trigger'
      and p.due_date is not null
      and mp.actual_label is null;
end;
$$ language plpgsql;

create or replace function inplanner.trg_projects_prediction_outcome()
returns trigger as $$
begin
    if new.status = 3 then
        perform inplanner.record_project_prediction_outcome(new.id_project);
    else
        -- Si el proyecto se reabre, el outcome deja de ser final.
        update inplanner.ml_predictions
        set actual_label = null,
            actual_completed_at = null,
            outcome_recorded_at = null
        where entity_type = 'project'
          and entity_id = new.id_project;
    end if;

    return new;
end;
$$ language plpgsql;

drop trigger if exists trg_projects_prediction_outcome on inplanner.projects;
create trigger trg_projects_prediction_outcome
after update of status on inplanner.projects
for each row execute function inplanner.trg_projects_prediction_outcome();

commit;
