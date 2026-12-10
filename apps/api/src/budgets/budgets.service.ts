import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBudgetDto } from './dto/create-budget.dto.js';
import { UpdateBudgetDto } from './dto/update-budget.dto.js';

type MonthRange = {
  month: string;
  start: Date;
  end: Date;
};

@Injectable()
export class BudgetsService {
  constructor(private readonly prisma: PrismaService) {}

  private parseMonth(value?: string): MonthRange {
    const month = value ?? new Date().toISOString().slice(0, 7);
    const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month);

    if (!match || Number(match[1]) < 1900) {
      throw new BadRequestException('Month must use YYYY-MM format');
    }

    const year = Number(match[1]);
    const monthNumber = Number(match[2]);

    return {
      month,
      start: new Date(Date.UTC(year, monthNumber - 1, 1)),
      end: new Date(Date.UTC(year, monthNumber, 1)),
    };
  }

  private monthFromDate(date: Date): string {
    return date.toISOString().slice(0, 7);
  }

  private parseAmount(amount: string): Prisma.Decimal {
    let decimal: Prisma.Decimal;

    try {
      decimal = new Prisma.Decimal(amount);
    } catch {
      throw new BadRequestException('Amount must be a valid decimal');
    }

    if (!decimal.isFinite() || decimal.lte(0)) {
      throw new BadRequestException('Amount must be greater than zero');
    }

    return decimal;
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    );
  }

  private async validateExpenseCategory(userId: string, categoryId: string) {
    const category = await this.prisma.category.findFirst({
      where: { id: categoryId, userId },
      select: { id: true, type: true },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (category.type !== 'EXPENSE') {
      throw new BadRequestException(
        'Budgets can only be assigned to expense categories',
      );
    }

    return category;
  }

  async findAll(userId: string, month?: string) {
    const period = this.parseMonth(month);

    const [budgets, spending] = await Promise.all([
      this.prisma.budget.findMany({
        where: { userId, periodStart: period.start },
        orderBy: [{ category: { name: 'asc' } }, { currency: 'asc' }],
        select: {
          id: true,
          categoryId: true,
          periodStart: true,
          amount: true,
          currency: true,
          createdAt: true,
          updatedAt: true,
          category: {
            select: { id: true, name: true, icon: true, color: true },
          },
        },
      }),
      this.prisma.transaction.groupBy({
        by: ['categoryId', 'currency'],
        where: {
          userId,
          type: 'EXPENSE',
          occurredAt: { gte: period.start, lt: period.end },
        },
        _sum: { amount: true },
      }),
    ]);

    const spendingByCategory = new Map<string, Prisma.Decimal>();

    for (const group of spending) {
      if (!group.categoryId) continue;
      const key = group.categoryId + ':' + group.currency;
      spendingByCategory.set(
        key,
        new Prisma.Decimal(group._sum.amount?.toString() ?? '0'),
      );
    }

    return budgets.map((budget) => {
      const amount = new Prisma.Decimal(budget.amount.toString());
      const spent =
        spendingByCategory.get(budget.categoryId + ':' + budget.currency) ??
        new Prisma.Decimal(0);
      const remaining = amount.minus(spent);
      const percentageUsed = spent
        .dividedBy(amount)
        .times(100)
        .toDecimalPlaces(1)
        .toNumber();

      return {
        id: budget.id,
        categoryId: budget.categoryId,
        month: period.month,
        amount: amount.toString(),
        currency: budget.currency,
        spent: spent.toString(),
        remaining: remaining.toString(),
        percentageUsed,
        createdAt: budget.createdAt,
        updatedAt: budget.updatedAt,
        category: budget.category,
      };
    });
  }

  async findOne(userId: string, budgetId: string) {
    const budget = await this.prisma.budget.findFirst({
      where: { id: budgetId, userId },
      select: { id: true, periodStart: true },
    });

    if (!budget) {
      throw new NotFoundException('Budget not found');
    }

    const budgets = await this.findAll(
      userId,
      this.monthFromDate(budget.periodStart),
    );
    const result = budgets.find((item) => item.id === budgetId);

    if (!result) {
      throw new NotFoundException('Budget not found');
    }

    return result;
  }

  async create(userId: string, dto: CreateBudgetDto) {
    const amount = this.parseAmount(dto.amount);
    const period = this.parseMonth(dto.month);
    const category = await this.validateExpenseCategory(userId, dto.categoryId);
    const duplicate = await this.prisma.budget.findFirst({
      where: {
        userId,
        categoryId: category.id,
        periodStart: period.start,
        currency: dto.currency,
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException(
        'A budget already exists for this category, month, and currency',
      );
    }

    try {
      const budget = await this.prisma.budget.create({
        data: {
          userId,
          categoryId: category.id,
          periodStart: period.start,
          amount: amount.toString(),
          currency: dto.currency,
        },
        select: { id: true },
      });
      return this.findOne(userId, budget.id);
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException(
          'A budget already exists for this category, month, and currency',
        );
      }
      throw error;
    }
  }

  async update(userId: string, budgetId: string, dto: UpdateBudgetDto) {
    const current = await this.prisma.budget.findFirst({
      where: { id: budgetId, userId },
    });

    if (!current) {
      throw new NotFoundException('Budget not found');
    }

    const category = await this.validateExpenseCategory(
      userId,
      dto.categoryId ?? current.categoryId,
    );
    const period = this.parseMonth(
      dto.month ?? this.monthFromDate(current.periodStart),
    );
    const amount = this.parseAmount(dto.amount ?? current.amount.toString());
    const currency = dto.currency ?? current.currency;
    const duplicate = await this.prisma.budget.findFirst({
      where: {
        userId,
        categoryId: category.id,
        periodStart: period.start,
        currency,
        NOT: { id: budgetId },
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException(
        'A budget already exists for this category, month, and currency',
      );
    }

    try {
      await this.prisma.budget.update({
        where: { id: budgetId },
        data: {
          categoryId: category.id,
          periodStart: period.start,
          amount: amount.toString(),
          currency,
        },
      });
      return this.findOne(userId, budgetId);
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException(
          'A budget already exists for this category, month, and currency',
        );
      }
      throw error;
    }
  }

  async remove(userId: string, budgetId: string) {
    const budget = await this.prisma.budget.findFirst({
      where: { id: budgetId, userId },
      select: { id: true },
    });

    if (!budget) {
      throw new NotFoundException('Budget not found');
    }

    await this.prisma.budget.delete({ where: { id: budgetId } });
    return {
      message: 'Budget deleted successfully',
      id: budgetId,
    };
  }
}
