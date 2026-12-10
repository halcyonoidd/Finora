
import { Injectable } from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TransactionsService } from '../transactions/transactions.service.js';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transactionsService: TransactionsService,
  ) {}

  async getOverview(userId: string) {
    const now = new Date();

    // Current month boundaries in UTC
    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
    );

    const nextMonthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1),
    );

    // 1. Get active accounts
    const accounts = await this.prisma.account.findMany({
      where: {
        userId,
        isArchived: false,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // 2. Calculate each account balance
    const accountBalances = await Promise.all(
      accounts.map((account) =>
        this.transactionsService.getAccountBalance(
          userId,
          account.id,
        ),
      ),
    );

    // 3. Group balances by currency
    const currencyMap = new Map<
      string,
      {
        totalBalance: Prisma.Decimal;
        income: Prisma.Decimal;
        expense: Prisma.Decimal;
      }
    >();

    for (const account of accountBalances) {
      if (!currencyMap.has(account.currency)) {
        currencyMap.set(account.currency, {
          totalBalance: new Prisma.Decimal(0),
          income: new Prisma.Decimal(0),
          expense: new Prisma.Decimal(0),
        });
      }

      const summary = currencyMap.get(account.currency)!;

      summary.totalBalance = summary.totalBalance.plus(
        account.balance,
      );
    }

    // 4. Aggregate current month's income and expense
    const monthlyTransactions =
      await this.prisma.transaction.groupBy({
        by: ['currency', 'type'],
        where: {
          userId,
          occurredAt: {
            gte: monthStart,
            lt: nextMonthStart,
          },
          type: {
            in: ['INCOME', 'EXPENSE'],
          },
        },
        _sum: {
          amount: true,
        },
      });

    for (const transaction of monthlyTransactions) {
      if (!currencyMap.has(transaction.currency)) {
        currencyMap.set(transaction.currency, {
          totalBalance: new Prisma.Decimal(0),
          income: new Prisma.Decimal(0),
          expense: new Prisma.Decimal(0),
        });
      }

      const summary = currencyMap.get(transaction.currency)!;

      const amount = new Prisma.Decimal(
        transaction._sum.amount?.toString() ?? '0',
      );

      if (transaction.type === 'INCOME') {
        summary.income = summary.income.plus(amount);
      }

      if (transaction.type === 'EXPENSE') {
        summary.expense = summary.expense.plus(amount);
      }
    }

    // 5. Format financial summaries
    const currencies = Array.from(currencyMap.entries()).map(
      ([currency, summary]) => ({
        currency,
        totalBalance: summary.totalBalance.toString(),
        monthlyIncome: summary.income.toString(),
        monthlyExpense: summary.expense.toString(),
        netCashFlow: summary.income
          .minus(summary.expense)
          .toString(),
      }),
    );

    // 6. Get the 10 most recent transactions
    const recentTransactions =
      await this.prisma.transaction.findMany({
        where: {
          userId,
        },
        orderBy: [
          {
            occurredAt: 'desc',
          },
          {
            createdAt: 'desc',
          },
        ],
        take: 10,
        include: {
          account: {
            select: {
              id: true,
              name: true,
              currency: true,
            },
          },
          destinationAccount: {
            select: {
              id: true,
              name: true,
              currency: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
              type: true,
            },
          },
        },
      });

    return {
      period: {
        start: monthStart.toISOString(),
        end: nextMonthStart.toISOString(),
        timezone: 'UTC',
      },
      accounts: accountBalances,
      currencies,
      recentTransactions,
    };
  }
}
