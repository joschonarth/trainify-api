import type { PrismaClient } from 'generated/prisma'

import { prisma } from '@/lib/prisma'
import { PrismaUsersRepository } from '@/modules/user/repositories/prisma/prisma-users.repository'
import type {
  WeightRepositories,
  WeightUnitOfWork,
} from '../weight-unit-of-work'
import { PrismaWeightGoalsRepository } from './prisma-weight-goals.repository'
import { PrismaWeightLogsRepository } from './prisma-weight-logs.repository'

export class PrismaWeightUnitOfWork implements WeightUnitOfWork {
  constructor(private readonly client: PrismaClient = prisma) {}

  async execute<T>(
    userId: string,
    operation: (repositories: WeightRepositories) => Promise<T>
  ): Promise<T> {
    return await this.client.$transaction(async (transaction) => {
      // Serialize weight mutations by user, including active-goal replacement.
      await transaction.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`

      return await operation({
        outbox: {
          async create(event) {
            await transaction.weightEventOutbox.create({
              data: {
                eventId: event.eventId,
                type: event.type,
                goalId: event.data.goalId,
                envelope: event,
              },
            })
          },
        },
        goals: new PrismaWeightGoalsRepository(transaction),
        logs: new PrismaWeightLogsRepository(transaction),
        users: new PrismaUsersRepository(transaction),
      })
    })
  }
}
