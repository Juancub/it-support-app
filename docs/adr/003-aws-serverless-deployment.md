# ADR-003: Despliegue Serverless en AWS con CloudFront + S3 y Lambda + RDS PostgreSQL

- **Estado:** Aceptada
- **Fecha:** 2026-12-10

## Contexto
La mesa de soporte TI tiene patrones de tráfico variables (picos en horario laboral y baja demanda nocturna), requiere acceso rápido desde múltiples ubicaciones, cumplimiento de auditoría relacional y control estricto de costos operativos.

## Decisión
Desplegar el frontend como artefacto estático en **Amazon S3 + CloudFront + AWS WAF**, autenticación con **Amazon Cognito**, y el backend sobre **API Gateway (HTTP API) + AWS Lambda + Amazon RDS Proxy + Amazon RDS PostgreSQL Multi-AZ**, respaldado por **Secrets Manager**, **CloudWatch** y **AWS X-Ray**.

## Consecuencias
- **Positivas:** Eliminación de mantenimiento de servidores EC2, escalado elástico automático, alta disponibilidad Multi-AZ en PostgreSQL, conexión segura gestionada con RDS Proxy y despliegue continuo sin credenciales estáticas vía GitHub Actions OIDC.
- **Compensaciones:** Se debe considerar *cold starts* en Lambda (mitigables con bundles ligeros en Node.js y *Provisioned Concurrency* solo si el SLA de latencia lo exige) y la gestión cuidadosa de migraciones SQL compatibles hacia atrás.
