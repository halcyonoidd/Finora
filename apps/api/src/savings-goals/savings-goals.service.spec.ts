import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SavingsGoalsService } from './savings-goals.service.js';

describe('SavingsGoalsService', () => {
  const transactionClient = {
    savingsGoal: {
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
    savingsGoalContribution: {
      create: vi.fn(),
    },
  };

  const prisma = {
    savingsGoal: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    savingsGoalContribution: {
      findMany: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  const makeGoal = (overrides: Record<string, unknown> = {}) => ({
    id: 'goal-1',
    userId: 'user-1',
    name: 'Emergency fund',
    description: null,
    targetAmount: new Prisma.Decimal('100'),
    currentAmount: new Prisma.Decimal('40'),
    currency: 'USD',
    status: 'ACTIVE' as const,
    targetDate: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    _count: { contributions: 2 },
    ...overrides,
  });

  let service: SavingsGoalsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new SavingsGoalsService(prisma as unknown as PrismaService);
  });

  it('calculates exact goal progress and remaining amount', async () => {
    prisma.savingsGoal.findMany.mockResolvedValue([
      makeGoal({
        targetAmount: new Prisma.Decimal('1000.25'),
        currentAmount: new Prisma.Decimal('425.10'),
      }),
    ]);

    const [goal] = await service.findAll('user-1');

    expect(prisma.savingsGoal.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'user-1' } }),
    );
    expect(goal).toMatchObject({
      currentAmount: '425.1',
      targetAmount: '1000.25',
      remainingAmount: '575.15',
      progressPercentage: 42.5,
      contributionCount: 2,
    });
  });

  it('does not return another user savings goal', async () => {
    prisma.savingsGoal.findFirst.mockResolvedValue(null);

    await expect(service.findOne('user-2', 'goal-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.savingsGoal.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'goal-1', userId: 'user-2' },
      }),
    );
  });

  it('archives a goal while preserving its contribution history', async () => {
    prisma.savingsGoal.findFirst
      .mockResolvedValueOnce(makeGoal())
      .mockResolvedValueOnce(makeGoal({ status: 'ARCHIVED' }));
    prisma.savingsGoal.update.mockResolvedValue({});

    const archived = await service.remove('user-1', 'goal-1');

    expect(prisma.savingsGoal.update).toHaveBeenCalledWith({
      where: { id: 'goal-1', userId: 'user-1' },
      data: { status: 'ARCHIVED' },
    });
    expect(prisma.savingsGoalContribution.findMany).not.toHaveBeenCalled();
    expect(archived.status).toBe('ARCHIVED');
  });

  it('prevents changing currency after contribution history exists', async () => {
    prisma.savingsGoal.findFirst.mockResolvedValue(makeGoal());

    await expect(
      service.update('user-1', 'goal-1', { currency: 'IDR' }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.savingsGoal.update).not.toHaveBeenCalled();
  });

  it('prevents withdrawals from making the saved amount negative', async () => {
    transactionClient.savingsGoal.findFirst.mockResolvedValue(
      makeGoal({ currentAmount: new Prisma.Decimal('10') }),
    );
    prisma.$transaction.mockImplementation(
      async (
        operation: (client: typeof transactionClient) => Promise<unknown>,
      ) => operation(transactionClient),
    );

    await expect(
      service.addContribution('user-1', 'goal-1', {
        type: 'WITHDRAWAL',
        amount: '10.0001',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(transactionClient.savingsGoal.updateMany).not.toHaveBeenCalled();
    expect(
      transactionClient.savingsGoalContribution.create,
    ).not.toHaveBeenCalled();
  });

  it('marks a goal complete when a contribution reaches its target in one transaction', async () => {
    const createdAt = new Date('2026-02-01T00:00:00.000Z');
    transactionClient.savingsGoal.findFirst.mockResolvedValue(
      makeGoal({ currentAmount: new Prisma.Decimal('90') }),
    );
    transactionClient.savingsGoal.updateMany.mockResolvedValue({ count: 1 });
    transactionClient.savingsGoalContribution.create.mockResolvedValue({
      id: 'entry-1',
      goalId: 'goal-1',
      type: 'CONTRIBUTION',
      amount: new Prisma.Decimal('10'),
      currency: 'USD',
      note: 'Payday',
      createdAt,
    });
    prisma.$transaction.mockImplementation(
      async (
        operation: (client: typeof transactionClient) => Promise<unknown>,
      ) => operation(transactionClient),
    );
    prisma.savingsGoal.findFirst.mockResolvedValue(
      makeGoal({
        currentAmount: new Prisma.Decimal('100'),
        status: 'COMPLETED',
        _count: { contributions: 3 },
      }),
    );

    const result = await service.addContribution('user-1', 'goal-1', {
      type: 'CONTRIBUTION',
      amount: '10',
      note: 'Payday',
    });

    expect(transactionClient.savingsGoal.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'goal-1',
          userId: 'user-1',
          currentAmount: new Prisma.Decimal('90'),
        }),
        data: {
          currentAmount: '100',
          status: 'COMPLETED',
        },
      }),
    );
    expect(
      transactionClient.savingsGoalContribution.create,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          goalId: 'goal-1',
          type: 'CONTRIBUTION',
          amount: '10',
          currency: 'USD',
          note: 'Payday',
        },
      }),
    );
    expect(result.goal.status).toBe('COMPLETED');
    expect(result.contribution.amount).toBe('10');
  });

  it('blocks contributions to completed and archived goals', async () => {
    transactionClient.savingsGoal.findFirst
      .mockResolvedValueOnce(makeGoal({ status: 'COMPLETED' }))
      .mockResolvedValueOnce(makeGoal({ status: 'ARCHIVED' }));
    prisma.$transaction.mockImplementation(
      async (
        operation: (client: typeof transactionClient) => Promise<unknown>,
      ) => operation(transactionClient),
    );

    await expect(
      service.addContribution('user-1', 'goal-1', {
        type: 'CONTRIBUTION',
        amount: '1',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    await expect(
      service.addContribution('user-1', 'goal-1', {
        type: 'WITHDRAWAL',
        amount: '1',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(transactionClient.savingsGoal.updateMany).not.toHaveBeenCalled();
  });
});
