-- ============================================================================
-- Mesa de Soporte TI — Consultas SQL Analíticas y Operativas (PostgreSQL)
-- ============================================================================
-- Notas técnicas sobre las consultas:
-- - Zonas horarias: todas las comparaciones usan `NOW()` contra `TIMESTAMPTZ`
--   en UTC; para reportes locales se aplica `AT TIME ZONE c.timezone`.
-- - Rendimiento: cada consulta aprovecha los índices compuestos y parciales
--   definidos en `database/schema.sql`, evitando Full Table Scans en tablas grandes.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Solicitudes abiertas por prioridad
--    Ordenadas de mayor a menor criticidad usando ponderación explícita.
--    Aprovecha el índice compuesto `idx_sr_status_priority_created`.
-- ----------------------------------------------------------------------------
SELECT
    sr.priority,
    COUNT(*) AS open_requests_count
FROM support_requests AS sr
WHERE sr.status = 'open'
GROUP BY sr.priority
ORDER BY CASE sr.priority
    WHEN 'critical' THEN 1
    WHEN 'high'     THEN 2
    WHEN 'medium'   THEN 3
    WHEN 'low'      THEN 4
END;


-- ----------------------------------------------------------------------------
-- 2. Solicitudes vencidas sin resolver
--    Filtra tickets en estado activo (`open`, `in_progress`) cuyo `due_at`
--    ya expiró. Aprovecha el índice parcial `idx_sr_active_due_at`.
-- ----------------------------------------------------------------------------
SELECT
    sr.reference_code,
    sr.title,
    c.name AS customer_name,
    sr.priority,
    sr.status,
    COALESCE(u.full_name, 'Sin asignar') AS assigned_to,
    sr.due_at AT TIME ZONE c.timezone AS due_at_customer_local,
    ROUND(EXTRACT(EPOCH FROM (NOW() - sr.due_at)) / 3600.0, 2) AS hours_overdue
FROM support_requests AS sr
INNER JOIN customers AS c ON c.id = sr.customer_id
LEFT  JOIN users     AS u ON u.id = sr.assigned_to_id
WHERE sr.status IN ('open', 'in_progress')
  AND sr.due_at < NOW()
ORDER BY
    CASE sr.priority
        WHEN 'critical' THEN 1
        WHEN 'high'     THEN 2
        WHEN 'medium'   THEN 3
        WHEN 'low'      THEN 4
    END,
    sr.due_at ASC;


-- ----------------------------------------------------------------------------
-- 3. Tiempo promedio de resolución por cliente
--    Calcula el tiempo medio en horas entre `created_at` y `resolved_at`
--    exclusivamente sobre solicitudes resueltas o cerradas.
--    Aprovecha el índice parcial `idx_sr_customer_resolved`.
-- ----------------------------------------------------------------------------
SELECT
    c.id AS customer_id,
    c.name AS customer_name,
    c.tier,
    COUNT(sr.id) AS resolved_tickets,
    ROUND(
        AVG(EXTRACT(EPOCH FROM (sr.resolved_at - sr.created_at)) / 3600.0)::NUMERIC,
        2
    ) AS avg_resolution_hours,
    ROUND(
        PERCENTILE_CONT(0.95) WITHIN GROUP (
            ORDER BY EXTRACT(EPOCH FROM (sr.resolved_at - sr.created_at)) / 3600.0
        )::NUMERIC,
        2
    ) AS p95_resolution_hours
FROM customers AS c
INNER JOIN support_requests AS sr ON sr.customer_id = c.id
WHERE sr.resolved_at IS NOT NULL
GROUP BY c.id, c.name, c.tier
ORDER BY avg_resolution_hours DESC;


-- ----------------------------------------------------------------------------
-- 4. Último estado de cada solicitud desde el historial de cambios
--    Usa `DISTINCT ON` (característica optimizada de PostgreSQL) junto al
--    índice `idx_srh_request_changed_at (support_request_id, changed_at DESC, id DESC)`.
-- ----------------------------------------------------------------------------
SELECT DISTINCT ON (srh.support_request_id)
    sr.reference_code,
    sr.title,
    c.name AS customer_name,
    srh.previous_status,
    srh.new_status AS latest_status,
    srh.new_priority AS latest_priority,
    COALESCE(actor.full_name, 'Sistema') AS last_changed_by,
    srh.changed_at AS latest_change_at
FROM support_request_history AS srh
INNER JOIN support_requests AS sr    ON sr.id = srh.support_request_id
INNER JOIN customers        AS c     ON c.id  = sr.customer_id
LEFT  JOIN users            AS actor ON actor.id = srh.changed_by
ORDER BY srh.support_request_id, srh.changed_at DESC, srh.id DESC;


-- ----------------------------------------------------------------------------
-- 5. Responsables con más solicitudes pendientes
--    Cuenta solicitudes activas (`open`, `in_progress`) por agente activo,
--    desglosando además cuántas son críticas/altas para balanceo de carga.
--    Aprovecha el índice parcial `idx_sr_active_assignee`.
-- ----------------------------------------------------------------------------
SELECT
    u.id AS user_id,
    u.full_name AS agent_name,
    u.email,
    COUNT(sr.id) AS pending_requests_count,
    COUNT(sr.id) FILTER (WHERE sr.priority IN ('critical', 'high')) AS high_severity_count,
    COUNT(sr.id) FILTER (WHERE sr.due_at < NOW()) AS overdue_count
FROM users AS u
INNER JOIN support_requests AS sr ON sr.assigned_to_id = u.id
WHERE u.is_active = TRUE
  AND sr.status IN ('open', 'in_progress')
GROUP BY u.id, u.full_name, u.email
ORDER BY pending_requests_count DESC, high_severity_count DESC, u.full_name ASC;
