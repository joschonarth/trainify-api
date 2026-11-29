import type { ConfirmChannel } from 'amqplib'
import { WEIGHT_GOAL_ACHIEVED_V1 } from '@/modules/weight/events/weight-goal-achieved-v1'
import { SESSION_EVENTS_EXCHANGE } from './workout-finalized-topology'

export const WEIGHT_GOAL_ACHIEVED_QUEUE =
  'trainify.notifications.weight-goal-achieved.v1'
export const WEIGHT_GOAL_ACHIEVED_DLQ = `${WEIGHT_GOAL_ACHIEVED_QUEUE}.dlq`

export async function declareWeightGoalAchievedTopology(
  channel: ConfirmChannel
) {
  await channel.assertExchange(SESSION_EVENTS_EXCHANGE, 'topic', {
    durable: true,
  })
  await channel.assertQueue(WEIGHT_GOAL_ACHIEVED_QUEUE, {
    durable: true,
    arguments: { 'x-queue-type': 'quorum', 'x-delivery-limit': -1 },
  })
  await channel.bindQueue(
    WEIGHT_GOAL_ACHIEVED_QUEUE,
    SESSION_EVENTS_EXCHANGE,
    WEIGHT_GOAL_ACHIEVED_V1
  )
  await channel.assertQueue(WEIGHT_GOAL_ACHIEVED_DLQ, {
    durable: true,
    arguments: { 'x-queue-type': 'quorum' },
  })
}
