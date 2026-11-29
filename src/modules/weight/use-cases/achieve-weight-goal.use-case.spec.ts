import { beforeEach, describe, expect, it } from 'vitest'

import { NotAllowedError } from '@/shared/errors/not-allowed.error'
import { ResourceNotFoundError } from '@/shared/errors/resource-not-found.error'

import { WeightGoalNotAchievedError } from '../errors/weight-goal-not-achieved.error'
import { InMemoryWeightUnitOfWork } from '../repositories/in-memory/in-memory-weight-unit-of-work'
import { makeWeightGoal } from '../tests/factories/make-weight-goal'
import { makeWeightLog } from '../tests/factories/make-weight-log'
import { AchieveWeightGoalUseCase } from './achieve-weight-goal.use-case'

describe('AchieveWeightGoalUseCase', () => {
  let unitOfWork: InMemoryWeightUnitOfWork
  let sut: AchieveWeightGoalUseCase

  beforeEach(() => {
    unitOfWork = new InMemoryWeightUnitOfWork()
    sut = new AchieveWeightGoalUseCase(unitOfWork)
  })

  it('persists the achievement timestamp and emits only once across repeated confirmations', async () => {
    unitOfWork.goals.push(makeWeightGoal())
    unitOfWork.logs.push(makeWeightLog({ weight: 69 }))

    const result = await sut.execute({ goalId: 'goal-1', userId: 'user-1' })

    expect(result.progress).toBe(100)
    expect(unitOfWork.goals[0]?.isActive).toBe(false)
    expect(unitOfWork.events).toHaveLength(1)
    expect(unitOfWork.events[0]?.occurredAt).toBe(
      unitOfWork.goals[0]?.achievedAt?.toISOString()
    )
    expect(unitOfWork.events[0]?.correlationId).toBe(
      unitOfWork.events[0]?.eventId
    )
    await sut.execute({ goalId: 'goal-1', userId: 'user-1' })
    expect(unitOfWork.events).toHaveLength(1)
  })

  it.each([
    'LOSE',
    'GAIN',
    'MAINTAIN',
  ] as const)('emits a correlated event for %s', async (goalType) => {
    unitOfWork.goals.push(
      makeWeightGoal({
        goalType,
        startWeight: 80,
        targetWeight: { LOSE: 70, GAIN: 90, MAINTAIN: 80 }[goalType],
      })
    )
    unitOfWork.logs.push(
      makeWeightLog({
        weight: { LOSE: 69, GAIN: 91, MAINTAIN: 80 }[goalType],
      })
    )
    if (goalType === 'MAINTAIN') {
      unitOfWork.logs.push(
        makeWeightLog({ id: 'log-2', weight: 80, date: new Date('2025-01-02') })
      )
    }

    await sut.execute({
      userId: 'user-1',
      goalId: 'goal-1',
      correlationId: 'request-1',
    })
    expect(unitOfWork.events).toHaveLength(1)
    expect(unitOfWork.events[0]).toMatchObject({
      type: 'weight.goal.achieved.v1',
      correlationId: 'request-1',
      data: { userId: 'user-1', goalId: 'goal-1' },
    })
  })

  it.each([
    {
      name: 'inactive',
      overrides: { isActive: false },
      error: NotAllowedError,
    },
    {
      name: 'foreign',
      overrides: { userId: 'another-user' },
      error: ResourceNotFoundError,
    },
    {
      name: 'insufficient progress',
      overrides: { targetWeight: 50 },
      error: WeightGoalNotAchievedError,
    },
  ])('rejects a $name goal without an event', async ({ overrides, error }) => {
    unitOfWork.goals.push(makeWeightGoal(overrides))
    unitOfWork.logs.push(makeWeightLog({ weight: 69 }))

    await expect(
      sut.execute({ userId: 'user-1', goalId: 'goal-1' })
    ).rejects.toBeInstanceOf(error)

    expect(unitOfWork.events).toHaveLength(0)
  })

  it('requires two measurements to achieve a maintenance goal', async () => {
    unitOfWork.goals.push(
      makeWeightGoal({
        goalType: 'MAINTAIN',
        startWeight: 80,
        targetWeight: 80,
      })
    )
    unitOfWork.logs.push(makeWeightLog({ weight: 80 }))
    await expect(
      sut.execute({ goalId: 'goal-1', userId: 'user-1' })
    ).rejects.toBeInstanceOf(WeightGoalNotAchievedError)
  })

  it('returns an already achieved goal idempotently', async () => {
    unitOfWork.goals.push(
      makeWeightGoal({ achievedAt: new Date(), isActive: false })
    )
    await expect(
      sut.execute({ goalId: 'goal-1', userId: 'user-1' })
    ).resolves.toMatchObject({ progress: 100 })
    expect(unitOfWork.events).toHaveLength(0)
  })
})
