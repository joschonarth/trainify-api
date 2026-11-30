import type { Notification } from 'generated/prisma'

import { notificationSchema } from '../schemas/notification.schema'

export function toNotificationDto({
  id,
  type,
  data,
  createdAt,
  readAt,
}: Notification) {
  const snapshot = notificationSchema.safeParse({
    id,
    type,
    data,
    createdAt: createdAt.toISOString(),
    readAt: readAt?.toISOString() ?? null,
  })
  if (!snapshot.success) {
    throw new Error('Invalid persisted notification data')
  }

  return snapshot.data
}
