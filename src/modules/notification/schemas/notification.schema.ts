import { z } from 'zod'

const notificationIdSchema = z.cuid()
export const listNotificationsQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(20)
    .describe('Page size from 1 to 100.'),
  status: z.enum(['all', 'unread']).default('all'),
  cursor: z
    .base64url()
    .max(160)
    .optional()
    .describe('Cursor from the previous page.'),
})

export const notificationParamsSchema = z.object({
  notificationId: notificationIdSchema,
})

export const notificationPageTokenSchema = z.strictObject({
  createdAt: z.iso.datetime({ precision: 3 }),
  id: notificationIdSchema,
})

export const badgeNotificationDataSchema = z.object({
  badgeId: z.string().min(1),
  badgeName: z.string(),
  unlockedAt: z.iso.datetime(),
})

export const weightGoalNotificationDataSchema = z.object({
  goalId: z.string().min(1),
  achievedAt: z.iso.datetime(),
})

const notificationBaseSchema = z.object({
  id: notificationIdSchema,
  createdAt: z.iso.datetime(),
  readAt: z.iso.datetime().nullable(),
})

const badgeNotificationSchema = notificationBaseSchema.extend({
  type: z.literal('BADGE_UNLOCKED'),
  data: badgeNotificationDataSchema,
})

const weightGoalNotificationSchema = notificationBaseSchema.extend({
  type: z.literal('WEIGHT_GOAL_ACHIEVED'),
  data: weightGoalNotificationDataSchema,
})

export const notificationSchema = z.discriminatedUnion('type', [
  badgeNotificationSchema,
  weightGoalNotificationSchema,
])

export const readNotificationSchema = z.discriminatedUnion('type', [
  badgeNotificationSchema.extend({ readAt: z.iso.datetime() }),
  weightGoalNotificationSchema.extend({ readAt: z.iso.datetime() }),
])

export const notificationPageSchema = z.object({
  items: z.array(notificationSchema),
  nextCursor: z.string().nullable(),
})

export type ListNotificationsQuery = z.infer<
  typeof listNotificationsQuerySchema
>
export type NotificationParams = z.infer<typeof notificationParamsSchema>

export const notificationErrorSchema = z.object({ message: z.string() })
export const notificationBadRequestSchema = notificationErrorSchema.extend({
  issues: z.unknown().optional(),
})
