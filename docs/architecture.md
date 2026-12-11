# Arquitectura de Despliegue en AWS — Mesa de Soporte TI

![Diagrama de Arquitectura AWS](./architecture-diagram.svg)

## 1. Visión general

La arquitectura propuesta sigue un modelo **cloud-native serverless y administrado** en AWS para maximizar disponibilidad, seguridad y eficiencia en costos sin sacrificar consistencia relacional en PostgreSQL.

Flujo principal de tráfico:
`Usuario (HTTPS/TLS 1.3)` → `Amazon Route 53` → `Amazon CloudFront + AWS WAF` →
- `/*`: **Amazon S3** (bucket privado vía Origin Access Control) sirviendo la SPA compilada con Vite.
- `/api/*`: **Amazon API Gateway (HTTP API)** con autorizador JWT de **Amazon Cognito** → **AWS Lambda** (en subredes privadas) → **Amazon RDS Proxy** → **Amazon RDS PostgreSQL (Multi-AZ)**.

---

## 2. Componentes y responsabilidades

| Capa | Servicio AWS | Responsabilidad |
|---|---|---|
| **DNS y TLS** | Route 53 + AWS Certificate Manager (ACM) | Resolución DNS con health checks y certificados TLS renovados automáticamente. |
| **Distribución y Perímetro** | CloudFront + AWS WAF + Shield Standard | Entrega global de baja latencia, caché agresiva de assets con hash (`Cache-Control: immutable`), protección contra OWASP Top 10, bots y rate limiting. |
| **Hosting Frontend** | Amazon S3 (bucket privado + OAC) | Almacenamiento estático versionado del bundle SPA sin acceso público directo. |
| **Autenticación y Autorización** | Amazon Cognito | Login OIDC/OAuth2, MFA opcional/obligatorio, emisión de JWT con grupos RBAC (`agent`, `lead`, `admin`) validados en API Gateway. |
| **API REST** | API Gateway (HTTP API) + AWS Lambda (Node.js/TS) | Exposición segura de `/support-requests`, validación de esquema (Zod), reglas de dominio hexagonales y escalado elástico automático. |
| **Persistencia** | Amazon RDS Proxy + Amazon RDS PostgreSQL (Multi-AZ) | Pooling de conexiones para cargas serverless, alta disponibilidad con réplica síncrona en segunda AZ, backups automáticos diarios y Point-in-Time Recovery (PITR). |
| **Secretos y Cifrado** | AWS Secrets Manager + AWS KMS | Almacenamiento cifrado y rotación automática de credenciales de PostgreSQL. Cifrado en reposo (KMS) y en tránsito (TLS 1.2/1.3). |
| **Observabilidad** | CloudWatch Logs/Metrics/Alarms + AWS X-Ray + CloudTrail | Logs JSON con `correlationId`, métricas p50/p95/p99, alertas ante errores 5xx o saturación RDS, trazabilidad extremo a extremo y auditoría de acciones IAM. |

---

## 3. Justificación de atributos de calidad

### Seguridad y protección de credenciales
- **Cero secretos en frontend ni repositorios:** el bundle de React solo recibe variables públicas no sensibles (`VITE_API_BASE_URL`, IDs públicos de Cognito).
- **Aislamiento de red:** Lambda, RDS Proxy y RDS PostgreSQL operan en subredes privadas sin IP pública; los Security Groups restringen el tráfico estrictamente por puerto y origen (`Lambda SG → RDS Proxy SG → RDS SG:5432`).
- **Principio de menor privilegio:** cada función Lambda utiliza un rol IAM dedicado con permisos granulares (solo leer su secreto en Secrets Manager y escribir logs en su Log Group).
- **Headers de seguridad en CloudFront:** `Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`.
- **Protección en CI/CD:** GitHub Actions asume roles temporales mediante **OIDC Federation** (sin claves estáticas `AWS_ACCESS_KEY_ID` guardadas como secretos permanentes).

### Escalabilidad
- **Frontend:** CloudFront + S3 absorben picos globales de tráfico de forma prácticamente ilimitada.
- **API:** API Gateway y Lambda escalan horizontalmente por demanda; **RDS Proxy** evita el agotamiento de conexiones TCP en PostgreSQL cuando hay picos de concurrencia en Lambda.
- **Base de datos:** escalado vertical de instancia RDS y posibilidad de añadir **Read Replicas** para reportes analíticos pesados sin impactar las escrituras transaccionales.

### Alta disponibilidad y resiliencia
- **Multi-AZ en RDS PostgreSQL:** replicación síncrona y failover automático (~60 segundos) ante caída de una Zona de Disponibilidad.
- **Rollback rápido en frontend:** S3 Versioning permite revertir el despliegue en segundos; en Lambda, despliegues tipo *Canary* (10% → 100%) con rollback automático ante alarmas CloudWatch.
- **Resiliencia en cliente:** la SPA preserva borradores locales ante fallos 5xx/red y ofrece reintentos sin pérdida de datos.

### Optimización de costos
- Modelo *pay-per-use* en S3, CloudFront, API Gateway y Lambda: costo cercano a cero en horarios no laborales.
- En ambientes `dev` y `staging`: RDS Single-AZ de instancia pequeña (`db.t4g.micro`) con apagado programado fuera de horario laboral; en `prod`: Multi-AZ con instancias reservadas (Savings Plans / Reserved Instances) cuando el uso se estabiliza.
- Políticas de ciclo de vida en CloudWatch Logs (retención de 14 días en `dev`, 90 días en `prod` y archivado económico en S3 Glacier para auditoría).

---

## 4. Separación de ambientes y estrategia CI/CD

### Ambientes aislados
Se recomiendan **cuentas AWS separadas** bajo AWS Organizations (`dev`, `staging`, `prod`) gestionadas mediante **Infraestructura como Código (Terraform o AWS CDK)**:
- `dev`: despliegues continuos desde `develop` / Pull Requests (ambientes efímeros opcionales).
- `staging`: espejo productivo con datos anonimizados para pruebas E2E, accesibilidad y rendimiento.
- `prod`: despliegue controlado mediante aprobación manual y *release tags* semánticos.

### Pipeline CI/CD (GitHub Actions)
1. **Validación en PR:** `npm run lint` → `npm run typecheck` → `npm test` → `npm run build`.
2. **Seguridad:** auditoría de dependencias y escaneo estático (SAST / secretos).
3. **Despliegue Frontend:**
   - Subida de assets con hash (`assets/*`) a S3 con `Cache-Control: public, max-age=31536000, immutable`.
   - Subida de `index.html` con `Cache-Control: no-cache, no-store, must-revalidate`.
   - Invalidación selectiva en CloudFront de `/index.html`.
4. **Despliegue Backend y BD:** ejecución de migraciones SQL versionadas (Flyway/Prisma/node-pg-migrate) con compatibilidad hacia atrás (*expand-and-contract*) seguida de despliegue progresivo en Lambda.
