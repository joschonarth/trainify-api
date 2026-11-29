import { z } from 'zod'

export const WEIGHT_GOAL_ACHIEVED_V1 = 'weight.goal.achieved.v1'

export const weightGoalAchievedV1Schema = z.strictObject({
  eventId: z.uuid(),
  type: z.literal(WEIGHT_GOAL_ACHIEVED_V1),
  occurredAt: z.iso.datetime(),
  correlationId: z.string().min(1),
  data: z.strictObject({
    userId: z.string().min(1),
    goalId: z.string().min(1),
  }),
})

export type WeightGoalAchievedV1 = z.infer<typeof weightGoalAchievedV1Schema>

export interface WeightEventOutboxRepository {
  create(event: WeightGoalAchievedV1): Promise<void>
}
