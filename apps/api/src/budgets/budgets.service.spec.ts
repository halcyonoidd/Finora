import { BadRequestException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BudgetsService } from './budgets.service.js';

describe('BudgetsService', () => {
  const prisma = {
    budget: {
      create: vi.fn(),
      delete: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    category: {
      findFirst: vi.fn(),
    },
    transaction: {
      groupBy: vi.fn(),
    },
  };

  let service: BudgetsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new BudgetsService(prisma as unknown as PrismaService);
  });

  it('calculates monthly expense progress by category and currency', async () => {
    prisma.budget.findMany.mockResolvedValue([
      {
        id: 'budget-1',
        categoryId: 'category-1',
        periodStart: new Date('2026-06-01T00:00:00.000Z'),
        amount: new Prisma.Decimal('100'),
        currency: 'USD',
        createdAt: new Date('2026-06-01T00:00:00.000Z'),
        updatedAt: new Date('2026-06-01T00:00:00.000Z'),
        category: {
          id: 'category-1',
          name: 'Groceries',
          icon: 'shopping-bag',
          color: '#10b981',
        },
      },
    ]);
    prisma.transaction.groupBy.mockResolvedValue([
      {
        categoryId: 'category-1',
        currency: 'USD',
        _sum: { amount: new Prisma.Decimal('75.25') },
      },
      {
        categoryId: 'category-1',
        currency: 'IDR',
        _sum: { amount: new Prisma.Decimal('50000') },
      },
      {
        categoryId: 'category-2',
        currency: 'USD',
        _sum: { amount: new Prisma.Decimal('20') },
      },
    ]);

    const result = await service.findAll('user-1', '2026-06');

    expect(prisma.transaction.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: 'user-1',
          type: 'EXPENSE',
          occurredAt: {
            gte: new Date('2026-06-01T00:00:00.000Z'),
            lt: new Date('2026-07-01T00:00:00.000Z'),
          },
        }),
      }),
    );
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: 'budget-1',
      month: '2026-06',
      amount: '100',
      currency: 'USD',
      spent: '75.25',
      remaining: '24.75',
      percentageUsed: 75.3,
    });
  });

  it('rejects malformed or out-of-range months', async () => {
    await expect(service.findAll('user-1', '2026-13')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.budget.findMany).not.toHaveBeenCalled();
  });

  it('rejects a zero budget amount before querying the database', async () => {
    await expect(
      service.create('user-1', {
        categoryId: 'category-1',
        month: '2026-06',
        amount: '0',
        currency: 'USD',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.category.findFirst).not.toHaveBeenCalled();
  });
});
