import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateSavingsGoalContributionDto } from './dto/create-savings-goal-contribution.dto.js';
import { CreateSavingsGoalDto } from './dto/create-savings-goal.dto.js';
import { UpdateSavingsGoalDto } from './dto/update-savings-goal.dto.js';

const MAX_AMOUNT = new Prisma.Decimal('999999999999999.9999');

type GoalRecord = {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  targetAmount: Prisma.Decimal;
  currentAmount: Prisma.Decimal;
  currency: string;
  status: 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
  targetDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
  _count: { contributions: number };
};

@Injectable()
export class SavingsGoalsService {
  constructor(private readonly prisma: PrismaService) {}

  private parseAmount(value: string, fieldName = 'Amount'): Prisma.Decimal {
    if (!/^(?:0|[1-9]\d{0,14})(?:\.\d{1,4})?$/.test(value)) {
      throw new BadRequestException(
        fieldName + ' must be a positive decimal with up to 4 decimal places',
      );
    }

    const amount = new Prisma.Decimal(value);
    if (amount.lte(0) || amount.gt(MAX_AMOUNT)) {
      throw new BadRequestException(
        fieldName + ' is outside the supported range',
      );
    }

    return amount;
  }

  private parseCurrency(currency: string): string {
    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new BadRequestException(
        'Currency must be a 3-letter uppercase currency code',
      );
    }
    return currency;
  }

  private parseTargetDate(value: string): Date {
    const date = new Date(value + 'T00:00:00.000Z');
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value
    ) {
      throw new BadRequestException(
        'Target date must use a valid YYYY-MM-DD date',
      );
    }
    return date;
  }

  private async findOwnedGoal(userId: string, goalId: string) {
    const goal = await this.prisma.savingsGoal.findFirst({
      where: { id: goalId, userId },
      include: { _count: { select: { contributions: true } } },
    });

    if (!goal) {
      throw new NotFoundException('Savings goal not found');
    }

    return goal as GoalRecord;
  }

  private toSummary(goal: GoalRecord) {
    const targetAmount = new Prisma.Decimal(goal.targetAmount.toString());
    const currentAmount = new Prisma.Decimal(goal.currentAmount.toString());
    const remaining = targetAmount.minus(currentAmount);
    const excess = currentAmount.minus(targetAmount);
    const progressPercentage = currentAmount
      .dividedBy(targetAmount)
      .times(100)
      .toDecimalPlaces(1)
      .toNumber();

    return {
      id: goal.id,
      name: goal.name,
      description: goal.description,
      targetAmount: targetAmount.toString(),
      currentAmount: currentAmount.toString(),
      remainingAmount: remaining.gt(0) ? remaining.toString() : '0',
      excessAmount: excess.gt(0) ? excess.toString() : '0',
      currency: goal.currency,
      status: goal.status,
      targetDate: goal.targetDate?.toISOString().slice(0, 10) ?? null,
      progressPercentage,
      contributionCount: goal._count.contributions,
      createdAt: goal.createdAt,
      updatedAt: goal.updatedAt,
    };
  }

  async create(userId: string, dto: CreateSavingsGoalDto) {
    const targetAmount = this.parseAmount(dto.targetAmount, 'Target amount');
    const currency = this.parseCurrency(dto.currency);
    const goal = await this.prisma.savingsGoal.create({
      data: {
        userId,
        name: dto.name.trim(),
        description: dto.description?.trim() || null,
        targetAmount: targetAmount.toString(),
        currency,
        targetDate: dto.targetDate
          ? this.parseTargetDate(dto.targetDate)
          : null,
      },
      select: { id: true },
    });

    return this.findOne(userId, goal.id);
  }

  async findAll(userId: string) {
    const goals = await this.prisma.savingsGoal.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: { _count: { select: { contributions: true } } },
    });

    return goals.map((goal) => this.toSummary(goal as GoalRecord));
  }

  async findOne(userId: string, goalId: string) {
    return this.toSummary(await this.findOwnedGoal(userId, goalId));
  }

  async update(userId: string, goalId: string, dto: UpdateSavingsGoalDto) {
    const current = await this.findOwnedGoal(userId, goalId);

    if (current.status === 'ARCHIVED') {
      throw new ConflictException('Archived savings goals cannot be edited');
    }

    const currency = dto.currency
      ? this.parseCurrency(dto.currency)
      : current.currency;
    if (currency !== current.currency && current._count.contributions > 0) {
      throw new ConflictException(
        'Currency cannot be changed after a contribution has been recorded',
      );
    }

    const targetAmount =
      dto.targetAmount !== undefined
        ? this.parseAmount(dto.targetAmount, 'Target amount')
        : new Prisma.Decimal(current.targetAmount.toString());
    const status = current.currentAmount.gte(targetAmount)
      ? 'COMPLETED'
      : current.status === 'COMPLETED'
        ? 'ACTIVE'
        : current.status;

    await this.prisma.savingsGoal.update({
      where: { id: goalId, userId },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.description !== undefined && {
          description: dto.description?.trim() || null,
        }),
        ...(dto.targetAmount !== undefined && {
          targetAmount: targetAmount.toString(),
        }),
        ...(dto.currency !== undefined && { currency }),
        ...(dto.targetDate !== undefined && {
          targetDate: dto.targetDate
            ? this.parseTargetDate(dto.targetDate)
            : null,
        }),
        status,
      },
    });

    return this.findOne(userId, goalId);
  }

  async remove(userId: string, goalId: string) {
    const goal = await this.findOwnedGoal(userId, goalId);

    if (goal.status !== 'ARCHIVED') {
      await this.prisma.savingsGoal.update({
        where: { id: goalId, userId },
        data: { status: 'ARCHIVED' },
      });
    }

    return this.findOne(userId, goalId);
  }

  async findContributions(userId: string, goalId: string) {
    await this.findOwnedGoal(userId, goalId);
    const contributions = await this.prisma.savingsGoalContribution.findMany({
      where: { goalId },
      orderBy: { createdAt: 'desc' },
    });

    return contributions.map((contribution) => ({
      ...contribution,
      amount: contribution.amount.toString(),
    }));
  }

  async addContribution(
    userId: string,
    goalId: string,
    dto: CreateSavingsGoalContributionDto,
  ) {
    const amount = this.parseAmount(dto.amount);
    const contribution = await this.prisma.$transaction(async (tx) => {
      const goal = await tx.savingsGoal.findFirst({
        where: { id: goalId, userId },
      });

      if (!goal) {
        throw new NotFoundException('Savings goal not found');
      }
      if (goal.status === 'ARCHIVED') {
        throw new ConflictException(
          'Archived savings goals cannot receive contributions or withdrawals',
        );
      }
      if (dto.type === 'CONTRIBUTION' && goal.status === 'COMPLETED') {
        throw new ConflictException(
          'Completed savings goals cannot receive more contributions',
        );
      }

      const currentAmount = new Prisma.Decimal(goal.currentAmount.toString());
      const targetAmount = new Prisma.Decimal(goal.targetAmount.toString());
      const nextAmount =
        dto.type === 'CONTRIBUTION'
          ? currentAmount.plus(amount)
          : currentAmount.minus(amount);

      if (nextAmount.lt(0)) {
        throw new BadRequestException(
          'Withdrawal cannot exceed the current saved amount',
        );
      }
      if (nextAmount.gt(MAX_AMOUNT)) {
        throw new BadRequestException(
          'The resulting saved amount is outside the supported range',
        );
      }

      const status = nextAmount.gte(targetAmount) ? 'COMPLETED' : 'ACTIVE';

      const update = await tx.savingsGoal.updateMany({
        where: {
          id: goalId,
          userId,
          status: goal.status,
          currentAmount: goal.currentAmount,
        },
        data: {
          currentAmount: nextAmount.toString(),
          status,
        },
      });

      if (update.count !== 1) {
        throw new ConflictException(
          'Savings goal changed during this operation. Please try again.',
        );
      }

      return tx.savingsGoalContribution.create({
        data: {
          goalId,
          type: dto.type,
          amount: amount.toString(),
          currency: goal.currency,
          note: dto.note?.trim() || null,
        },
      });
    });

    return {
      goal: await this.findOne(userId, goalId),
      contribution: {
        ...contribution,
        amount: contribution.amount.toString(),
      },
    };
  }
}
