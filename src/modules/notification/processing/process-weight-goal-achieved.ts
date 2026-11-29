import { Prisma, type PrismaClient } from 'generated/prisma'

import type { WeightGoalAchievedV1 } from '@/modules/weight/events/weight-goal-achieved-v1'

export class ProcessWeightGoalAchieved {
  constructor(private readonly db: PrismaClient) {}

  async execute({ eventId, occurredAt, data }: WeightGoalAchievedV1) {
    const [recipient] = await this.db.$queryRaw<{ id: string }[]>`
      SELECT id FROM users WHERE id = ${data.userId}
    `
    if (!recipient) {
      return 'user_not_found'
    }

    try {
      await this.db.notification.createMany({
        skipDuplicates: true,
        data: {
          eventId,
          recipientId: data.userId,
          type: 'WEIGHT_GOAL_ACHIEVED',
          data: {
            goalId: data.goalId,
            achievedAt: occurredAt,
          },
        },
      })
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== 'P2003'
      ) {
        throw error
      }

      // A recipient can disappear after the initial existence check.
      const [remaining] = await this.db.$queryRaw<
        { id: string }[]
      >`SELECT id FROM users WHERE id = ${data.userId}`
      if (!remaining) {
        return 'user_not_found'
      }

      throw error
    }

    return 'completed'
  }
}
