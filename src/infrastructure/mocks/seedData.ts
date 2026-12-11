import type { SupportRequest } from '@/domain/entities/SupportRequest';

export const AVAILABLE_AGENTS = [
  'Ana Martínez',
  'Carlos Mendoza',
  'Diego Herrera',
  'Laura Gómez',
  'Sofía Ramírez',
] as const;

export const AVAILABLE_CUSTOMERS = [
  'Banco Andino S.A.',
  'Clínica Santa María',
  'Logística Pacífico',
  'Retail Nova Corp',
  'Energía Solar Sur',
  'Aseguradora Horizonte',
  'Universidad Técnica Central',
  'Fintech Pulse',
] as const;

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

export function createSeedSupportRequests(): SupportRequest[] {
  return [
    {
      id: 'REQ-1001',
      title: 'Caída intermitente en pasarela de pagos API v2',
      description:
        'Desde las 08:15 UTC los clientes reportan errores HTTP 502 al confirmar transferencias interbancarias. El balanceador muestra picos de latencia superiores a 8 segundos en la zona us-east-1a.',
      customer: 'Banco Andino S.A.',
      priority: 'critical',
      status: 'in_progress',
      assignedTo: 'Carlos Mendoza',
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(1),
    },
    {
      id: 'REQ-1002',
      title: 'Certificado TLS próximo a vencer en portal de pacientes',
      description:
        'El certificado wildcard del dominio pacientes.clinicasantamaria.org vence en 48 horas y la renovación automática en ACM quedó bloqueada por un registro DNS CNAME faltante.',
      customer: 'Clínica Santa María',
      priority: 'critical',
      status: 'open',
      assignedTo: 'Ana Martínez',
      createdAt: hoursAgo(5),
      updatedAt: hoursAgo(5),
    },
    {
      id: 'REQ-1003',
      title: 'Sincronización lenta en módulo de inventario de bodegas',
      description:
        'La carga masiva de guías de despacho tarda más de 4 minutos cuando supera los 500 registros. Se sospecha falta de índice compuesto en tabla de movimientos.',
      customer: 'Logística Pacífico',
      priority: 'high',
      status: 'open',
      createdAt: hoursAgo(16),
      updatedAt: hoursAgo(16),
    },
    {
      id: 'REQ-1004',
      title: 'Error de autenticación SSO con Azure AD para nuevos ingresos',
      description:
        'Los colaboradores incorporados esta semana reciben mensaje "Claim de grupo inválido" al iniciar sesión en el panel administrativo.',
      customer: 'Retail Nova Corp',
      priority: 'high',
      status: 'in_progress',
      assignedTo: 'Laura Gómez',
      createdAt: hoursAgo(9),
      updatedAt: hoursAgo(2),
    },
    {
      id: 'REQ-1005',
      title: 'Fallo al exportar reportes mensuales en formato CSV',
      description:
        'Cuando el filtro incluye tildes o caracteres especiales en el nombre de la sucursal, Excel muestra caracteres corruptos por ausencia de BOM UTF-8.',
      customer: 'Aseguradora Horizonte',
      priority: 'medium',
      status: 'open',
      assignedTo: 'Diego Herrera',
      createdAt: hoursAgo(18),
      updatedAt: hoursAgo(18),
    },
    {
      id: 'REQ-1006',
      title: 'Actualización de permisos para rol de auditor externo',
      description:
        'Se requiere habilitar acceso de solo lectura al historial de cambios de pólizas para tres cuentas de auditoría temporal durante el cierre trimestral.',
      customer: 'Aseguradora Horizonte',
      priority: 'low',
      status: 'resolved',
      assignedTo: 'Sofía Ramírez',
      createdAt: hoursAgo(42),
      updatedAt: hoursAgo(10),
    },
    {
      id: 'REQ-1007',
      title: 'Pérdida de telemetría en inversores de planta norte',
      description:
        'El broker MQTT dejó de recibir métricas de 14 inversores solares tras el mantenimiento programado del firewall perimetral.',
      customer: 'Energía Solar Sur',
      priority: 'critical',
      status: 'open',
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(2),
    },
    {
      id: 'REQ-1008',
      title: 'Notificaciones por correo llegan con retraso de 20 minutos',
      description:
        'Las alertas transaccionales enviadas mediante Amazon SES se acumulan en la cola SQS durante horas pico de matrícula estudiantil.',
      customer: 'Universidad Técnica Central',
      priority: 'medium',
      status: 'in_progress',
      assignedTo: 'Ana Martínez',
      createdAt: hoursAgo(28),
      updatedAt: hoursAgo(4),
    },
    {
      id: 'REQ-1009',
      title: 'Descuadre de zona horaria en recibos de cobro recurrente',
      description:
        'Los comprobantes generados después de las 19:00 hora local aparecen con fecha del día siguiente por conversión directa a UTC sin formato regional.',
      customer: 'Fintech Pulse',
      priority: 'high',
      status: 'resolved',
      assignedTo: 'Carlos Mendoza',
      createdAt: hoursAgo(50),
      updatedAt: hoursAgo(14),
    },
    {
      id: 'REQ-1010',
      title: 'Solicitud de ampliación de cuota de almacenamiento S3',
      description:
        'El bucket de respaldo de historias clínicas alcanzó el 82% de la cuota definida en políticas de ciclo de vida. Se solicita configurar transición a Glacier.',
      customer: 'Clínica Santa María',
      priority: 'low',
      status: 'open',
      assignedTo: 'Diego Herrera',
      createdAt: hoursAgo(36),
      updatedAt: hoursAgo(36),
    },
    {
      id: 'REQ-1011',
      title: 'Bloqueo de sesiones móviles tras renovación de token JWT',
      description:
        'La aplicación iOS cierra la sesión del repartidor cuando el refresh token se rota mientras el dispositivo recupera señal en ruta.',
      customer: 'Logística Pacífico',
      priority: 'high',
      status: 'in_progress',
      assignedTo: 'Sofía Ramírez',
      createdAt: hoursAgo(11),
      updatedAt: hoursAgo(3),
    },
    {
      id: 'REQ-1012',
      title: 'Ajuste de contraste en tablero de métricas de ventas',
      description:
        'El equipo comercial reporta dificultad para leer etiquetas secundarias en proyectores de sala de juntas. Solicitan cumplir contraste WCAG AA.',
      customer: 'Retail Nova Corp',
      priority: 'low',
      status: 'closed',
      assignedTo: 'Laura Gómez',
      createdAt: hoursAgo(96),
      updatedAt: hoursAgo(48),
    },
    {
      id: 'REQ-1013',
      title: 'Webhook de conciliación duplica eventos al reintentar',
      description:
        'Ante respuestas lentas del ERP del cliente, el servicio reintenta el webhook sin clave de idempotencia, generando asientos duplicados.',
      customer: 'Fintech Pulse',
      priority: 'high',
      status: 'open',
      assignedTo: 'Carlos Mendoza',
      createdAt: hoursAgo(7),
      updatedAt: hoursAgo(7),
    },
    {
      id: 'REQ-1014',
      title: 'Integración de doble factor (MFA) para portal docente',
      description:
        'Configurar autenticación TOTP opcional en Amazon Cognito para 120 coordinadores académicos antes del inicio del semestre.',
      customer: 'Universidad Técnica Central',
      priority: 'medium',
      status: 'closed',
      assignedTo: 'Ana Martínez',
      createdAt: hoursAgo(120),
      updatedAt: hoursAgo(72),
    },
    {
      id: 'REQ-1015',
      title: 'Lentitud al consultar historial de auditoría mayor a 6 meses',
      description:
        'Las consultas de cumplimiento regulatorio en el módulo de auditoría tardan más de 15 segundos al filtrar por rango anual.',
      customer: 'Banco Andino S.A.',
      priority: 'medium',
      status: 'resolved',
      assignedTo: 'Diego Herrera',
      createdAt: hoursAgo(64),
      updatedAt: hoursAgo(20),
    },
    {
      id: 'REQ-1016',
      title: 'Configuración de alertas de consumo anómalo en CloudWatch',
      description:
        'Establecer umbrales de CPU > 80% y conexiones activas RDS para notificar automáticamente al canal de guardia de infraestructura.',
      customer: 'Energía Solar Sur',
      priority: 'low',
      status: 'in_progress',
      assignedTo: 'Laura Gómez',
      createdAt: hoursAgo(30),
      updatedAt: hoursAgo(12),
    },
  ];
}
