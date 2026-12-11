import { z } from 'zod';
import { SUPPORT_PRIORITIES, SUPPORT_STATUSES } from '@/domain/entities/SupportRequest';

export const supportPrioritySchema = z.enum(SUPPORT_PRIORITIES, {
  errorMap: () => ({ message: 'Selecciona una prioridad válida.' }),
});

export const supportStatusSchema = z.enum(SUPPORT_STATUSES, {
  errorMap: () => ({ message: 'Selecciona un estado válido.' }),
});

export const createSupportRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, 'El título debe tener al menos 5 caracteres.')
    .max(120, 'El título no puede superar los 120 caracteres.'),
  description: z
    .string()
    .trim()
    .min(15, 'Describe el problema con al menos 15 caracteres.')
    .max(2000, 'La descripción no puede superar los 2000 caracteres.'),
  customer: z
    .string()
    .trim()
    .min(2, 'El nombre del cliente debe tener al menos 2 caracteres.')
    .max(100, 'El nombre del cliente no puede superar los 100 caracteres.'),
  priority: supportPrioritySchema,
  assignedTo: z
    .string()
    .trim()
    .max(80, 'El nombre del responsable no puede superar los 80 caracteres.')
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

export type CreateSupportRequestFormValues = z.input<typeof createSupportRequestSchema>;
export type ValidatedCreateSupportRequest = z.output<typeof createSupportRequestSchema>;

export const updateSupportRequestSchema = z.object({
  status: supportStatusSchema,
  priority: supportPrioritySchema,
  assignedTo: z
    .string()
    .trim()
    .max(80, 'El nombre del responsable no puede superar los 80 caracteres.')
    .optional(),
});

export type UpdateSupportRequestFormValues = z.infer<typeof updateSupportRequestSchema>;
