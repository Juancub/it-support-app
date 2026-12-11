-- ============================================================================
-- Mesa de Soporte TI — Esquema Relacional PostgreSQL (PostgreSQL 16+)
-- ============================================================================
-- Decisiones de diseño clave:
-- 1. Normalización (3FN):
--    Se separan clientes (`customers`), usuarios/responsables (`users`),
--    solicitudes (`support_requests`) e historial inmutable de cambios
--    (`support_request_history`). Esto evita redundancia de datos maestros,
--    garantiza integridad referencial y facilita auditoría y reportes SLA.
-- 2. Fechas y zonas horarias:
--    Todas las marcas temporales usan `TIMESTAMPTZ` (almacenadas en UTC).
--    La conversión a zona horaria local se realiza únicamente en la capa de
--    presentación o consulta analítica (`AT TIME ZONE`), evitando ambigüedades
--    por horarios de verano (DST) o equipos distribuidos globalmente.
-- 3. Restricciones de dominio:
--    Se usan `CHECK` constraints explícitos para `priority` y `status` (en vez
--    de ENUM rígidos que requieren locks pesados al alterarse en producción),
--    más validaciones temporales (`resolved_at >= created_at`, etc.).
-- 4. Auditoría de cambios:
--    Cada tabla incluye columnas de auditoría (`created_at`, `updated_at`,
--    `created_by`, `updated_by`) y un trigger registra automáticamente cada
--    transición de estado, prioridad o responsable en `support_request_history`.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ----------------------------------------------------------------------------
-- 1. Tabla de Clientes
-- ----------------------------------------------------------------------------
CREATE TABLE customers (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            VARCHAR(32)  NOT NULL UNIQUE,
    name            VARCHAR(120) NOT NULL,
    tier            VARCHAR(20)  NOT NULL DEFAULT 'standard'
                    CONSTRAINT chk_customers_tier CHECK (tier IN ('standard', 'enterprise', 'strategic')),
    contact_email   VARCHAR(160) NOT NULL,
    timezone        VARCHAR(64)  NOT NULL DEFAULT 'UTC',
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. Tabla de Usuarios / Responsables de Soporte
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name       VARCHAR(120) NOT NULL,
    email           VARCHAR(160) NOT NULL UNIQUE,
    role            VARCHAR(30)  NOT NULL DEFAULT 'agent'
                    CONSTRAINT chk_users_role CHECK (role IN ('agent', 'lead', 'admin')),
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. Tabla de Solicitudes de Soporte
-- ----------------------------------------------------------------------------
CREATE TABLE support_requests (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_code  VARCHAR(24)  NOT NULL UNIQUE,
    customer_id     UUID         NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    assigned_to_id  UUID         NULL     REFERENCES users(id)     ON DELETE SET NULL,
    title           VARCHAR(120) NOT NULL CONSTRAINT chk_title_min_length CHECK (char_length(trim(title)) >= 5),
    description     TEXT         NOT NULL CONSTRAINT chk_description_min_length CHECK (char_length(trim(description)) >= 15),
    priority        VARCHAR(16)  NOT NULL
                    CONSTRAINT chk_support_requests_priority
                    CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    status          VARCHAR(16)  NOT NULL DEFAULT 'open'
                    CONSTRAINT chk_support_requests_status
                    CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
    due_at          TIMESTAMPTZ  NOT NULL,
    resolved_at     TIMESTAMPTZ  NULL,
    closed_at       TIMESTAMPTZ  NULL,
    created_by      UUID         NULL REFERENCES users(id) ON DELETE SET NULL,
    updated_by      UUID         NULL REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_resolved_after_created CHECK (resolved_at IS NULL OR resolved_at >= created_at),
    CONSTRAINT chk_closed_after_created   CHECK (closed_at   IS NULL OR closed_at   >= created_at),
    CONSTRAINT chk_resolved_status_consistency
        CHECK (status NOT IN ('resolved', 'closed') OR resolved_at IS NOT NULL)
);

-- ----------------------------------------------------------------------------
-- 4. Tabla de Historial de Cambios (Append-only / Auditoría)
-- ----------------------------------------------------------------------------
CREATE TABLE support_request_history (
    id                  BIGSERIAL   PRIMARY KEY,
    support_request_id  UUID        NOT NULL REFERENCES support_requests(id) ON DELETE CASCADE,
    previous_status     VARCHAR(16) NULL
                        CONSTRAINT chk_history_prev_status
                        CHECK (previous_status IS NULL OR previous_status IN ('open', 'in_progress', 'resolved', 'closed')),
    new_status          VARCHAR(16) NOT NULL
                        CONSTRAINT chk_history_new_status
                        CHECK (new_status IN ('open', 'in_progress', 'resolved', 'closed')),
    previous_priority   VARCHAR(16) NULL
                        CONSTRAINT chk_history_prev_priority
                        CHECK (previous_priority IS NULL OR previous_priority IN ('low', 'medium', 'high', 'critical')),
    new_priority        VARCHAR(16) NOT NULL
                        CONSTRAINT chk_history_new_priority
                        CHECK (new_priority IN ('low', 'medium', 'high', 'critical')),
    previous_assignee   UUID        NULL REFERENCES users(id) ON DELETE SET NULL,
    new_assignee        UUID        NULL REFERENCES users(id) ON DELETE SET NULL,
    changed_by          UUID        NULL REFERENCES users(id) ON DELETE SET NULL,
    change_reason       TEXT        NULL,
    changed_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Índices justificados según patrones reales de acceso
-- ============================================================================

-- 1. Listado principal filtrado por estado/prioridad y ordenado por fecha descendente.
CREATE INDEX idx_sr_status_priority_created
    ON support_requests (status, priority, created_at DESC);

-- 2. Índice parcial para consultas operativas de tickets vencidos (excluye resueltos/cerrados,
--    reduciendo tamaño del índice y mejorando el rendimiento en tablas de millones de filas).
CREATE INDEX idx_sr_active_due_at
    ON support_requests (due_at ASC)
    WHERE status IN ('open', 'in_progress');

-- 3. Índice parcial para carga de trabajo por responsable activo.
CREATE INDEX idx_sr_active_assignee
    ON support_requests (assigned_to_id)
    WHERE status IN ('open', 'in_progress') AND assigned_to_id IS NOT NULL;

-- 4. Consulta analítica de tiempos de resolución por cliente.
CREATE INDEX idx_sr_customer_resolved
    ON support_requests (customer_id, resolved_at)
    WHERE resolved_at IS NOT NULL;

-- 5. Búsqueda parcial rápida (ILIKE '%texto%') sobre título y descripción con pg_trgm.
CREATE INDEX idx_sr_title_trgm
    ON support_requests USING GIN (title gin_trgm_ops);

CREATE INDEX idx_sr_description_trgm
    ON support_requests USING GIN (description gin_trgm_ops);

-- 6. Búsqueda eficiente del último evento por solicitud en el historial de auditoría.
CREATE INDEX idx_srh_request_changed_at
    ON support_request_history (support_request_id, changed_at DESC, id DESC);

-- ============================================================================
-- Triggers de auditoría automática y mantenimiento de updated_at
-- ============================================================================

CREATE OR REPLACE FUNCTION fn_touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_customers_touch_updated_at
    BEFORE UPDATE ON customers
    FOR EACH ROW EXECUTE FUNCTION fn_touch_updated_at();

CREATE TRIGGER trg_users_touch_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION fn_touch_updated_at();

CREATE TRIGGER trg_support_requests_touch_updated_at
    BEFORE UPDATE ON support_requests
    FOR EACH ROW EXECUTE FUNCTION fn_touch_updated_at();

CREATE OR REPLACE FUNCTION fn_log_support_request_change()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO support_request_history (
            support_request_id,
            previous_status,
            new_status,
            previous_priority,
            new_priority,
            previous_assignee,
            new_assignee,
            changed_by,
            change_reason
        ) VALUES (
            NEW.id,
            NULL,
            NEW.status,
            NULL,
            NEW.priority,
            NULL,
            NEW.assigned_to_id,
            NEW.created_by,
            'Creación inicial de solicitud'
        );
        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' AND (
        OLD.status IS DISTINCT FROM NEW.status OR
        OLD.priority IS DISTINCT FROM NEW.priority OR
        OLD.assigned_to_id IS DISTINCT FROM NEW.assigned_to_id
    ) THEN
        INSERT INTO support_request_history (
            support_request_id,
            previous_status,
            new_status,
            previous_priority,
            new_priority,
            previous_assignee,
            new_assignee,
            changed_by
        ) VALUES (
            NEW.id,
            OLD.status,
            NEW.status,
            OLD.priority,
            NEW.priority,
            OLD.assigned_to_id,
            NEW.assigned_to_id,
            NEW.updated_by
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_support_requests_audit_history
    AFTER INSERT OR UPDATE ON support_requests
    FOR EACH ROW EXECUTE FUNCTION fn_log_support_request_change();
