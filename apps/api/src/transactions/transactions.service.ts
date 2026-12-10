
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

import { CreateTransactionDto } from './dto/create-transaction.dto.js';
import { UpdateTransactionDto } from './dto/update-transaction.dto.js';

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  private async findOwnedAccount(userId: string, accountId: string) {
    const account = await this.prisma.account.findFirst({
      where: {
        id: accountId,
        userId,
      },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    if (account.isArchived) {
      throw new BadRequestException('Account is archived');
    }

    return account;
  }

  private async validateCategory(
    userId: string,
    categoryId: string,
    transactionType: 'INCOME' | 'EXPENSE',
  ) {
    const category = await this.prisma.category.findFirst({
      where: {
        id: categoryId,
        userId,
      },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (category.type !== transactionType) {
      throw new BadRequestException(
        `Category type must be ${transactionType}`,
      );
    }

    return category;
  }

  private async findOwnedTransaction(
    userId: string,
    transactionId: string,
  ) {
    const transaction = await this.prisma.transaction.findFirst({
      where: {
        id: transactionId,
        userId,
      },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    return transaction;
  }

  // CREATE TRANSACTION
  async create(userId: string, dto: CreateTransactionDto) {
    if (new Prisma.Decimal(dto.amount).lte(0)) {
      throw new BadRequestException('Amount must be greater than zero');
    }

    const sourceAccount = await this.findOwnedAccount(
      userId,
      dto.accountId,
    );

    let destinationAccountId: string | undefined;
    let categoryId: string | undefined;

    if (dto.type === 'TRANSFER') {
      if (!dto.destinationAccountId) {
        throw new BadRequestException(
          'Destination account is required for transfers',
        );
      }

      if (dto.categoryId) {
        throw new BadRequestException(
          'Transfer transactions cannot have a category',
        );
      }

      if (dto.destinationAccountId === dto.accountId) {
        throw new BadRequestException(
          'Source and destination accounts must be different',
        );
      }

      const destinationAccount = await this.findOwnedAccount(
        userId,
        dto.destinationAccountId,
      );

      if (sourceAccount.currency !== destinationAccount.currency) {
        throw new BadRequestException(
          'Transfers between different currencies are not supported yet',
        );
      }

      destinationAccountId = destinationAccount.id;
    } else {
      if (dto.destinationAccountId) {
        throw new BadRequestException(
          'Destination account is only allowed for transfers',
        );
      }

      if (!dto.categoryId) {
        throw new BadRequestException(
          'Category is required for income and expense transactions',
        );
      }

      const category = await this.validateCategory(
        userId,
        dto.categoryId,
        dto.type,
      );

      categoryId = category.id;
    }

    return this.prisma.transaction.create({
      data: {
        userId,
        accountId: sourceAccount.id,
        destinationAccountId,
        categoryId,
        type: dto.type,
        amount: dto.amount,
        currency: sourceAccount.currency,
        description: dto.description?.trim(),
        occurredAt: dto.occurredAt
          ? new Date(dto.occurredAt)
          : undefined,
      },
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
  }

  // GET ALL TRANSACTIONS
  async findAll(userId: string) {
    return this.prisma.transaction.findMany({
      where: {
        userId,
      },
      orderBy: {
        occurredAt: 'desc',
      },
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
  }

  // GET TRANSACTION DETAIL
  async findOne(userId: string, transactionId: string) {
    const transaction = await this.prisma.transaction.findFirst({
      where: {
        id: transactionId,
        userId,
      },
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

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    return transaction;
  }

  // UPDATE TRANSACTION
  async update(
    userId: string,
    transactionId: string,
    dto: UpdateTransactionDto,
  ) {
    const transaction = await this.findOwnedTransaction(
      userId,
      transactionId,
    );

    if (dto.amount !== undefined) {
      if (new Prisma.Decimal(dto.amount).lte(0)) {
        throw new BadRequestException(
          'Amount must be greater than zero',
        );
      }
    }

    if (dto.categoryId !== undefined) {
      if (transaction.type === 'TRANSFER') {
        throw new BadRequestException(
          'Transfer transactions cannot have a category',
        );
      }

      await this.validateCategory(
        userId,
        dto.categoryId,
        transaction.type,
      );
    }

    return this.prisma.transaction.update({
      where: {
        id: transactionId,
      },
      data: {
        ...(dto.amount !== undefined && {
          amount: dto.amount,
        }),
        ...(dto.categoryId !== undefined && {
          categoryId: dto.categoryId,
        }),
        ...(dto.description !== undefined && {
          description: dto.description.trim(),
        }),
        ...(dto.occurredAt !== undefined && {
          occurredAt: new Date(dto.occurredAt),
        }),
      },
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
  }

  // DELETE TRANSACTION
  async remove(userId: string, transactionId: string) {
    await this.findOwnedTransaction(userId, transactionId);

    await this.prisma.transaction.delete({
      where: {
        id: transactionId,
      },
    });

    return {
      message: 'Transaction deleted successfully',
      id: transactionId,
    };
  }

  // CALCULATE ACCOUNT BALANCE
  async getAccountBalance(userId: string, accountId: string) {
    const account = await this.prisma.account.findFirst({
      where: {
        id: accountId,
        userId,
      },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    const [income, expense, transferOut, transferIn] =
      await Promise.all([
        this.prisma.transaction.aggregate({
          where: {
            userId,
            accountId,
            type: 'INCOME',
          },
          _sum: { amount: true },
        }),

        this.prisma.transaction.aggregate({
          where: {
            userId,
            accountId,
            type: 'EXPENSE',
          },
          _sum: { amount: true },
        }),

        this.prisma.transaction.aggregate({
          where: {
            userId,
            accountId,
            type: 'TRANSFER',
          },
          _sum: { amount: true },
        }),

        this.prisma.transaction.aggregate({
          where: {
            userId,
            destinationAccountId: accountId,
            type: 'TRANSFER',
          },
          _sum: { amount: true },
        }),
      ]);

    const initialBalance = new Prisma.Decimal(
      account.initialBalance.toString(),
    );

    const totalIncome = new Prisma.Decimal(
      income._sum.amount?.toString() ?? '0',
    );

    const totalExpense = new Prisma.Decimal(
      expense._sum.amount?.toString() ?? '0',
    );

    const totalTransferOut = new Prisma.Decimal(
      transferOut._sum.amount?.toString() ?? '0',
    );

    const totalTransferIn = new Prisma.Decimal(
      transferIn._sum.amount?.toString() ?? '0',
    );

    const balance = initialBalance
      .plus(totalIncome)
      .minus(totalExpense)
      .minus(totalTransferOut)
      .plus(totalTransferIn);

    return {
      accountId,
      accountName: account.name,
      currency: account.currency,
      initialBalance: initialBalance.toString(),
      totalIncome: totalIncome.toString(),
      totalExpense: totalExpense.toString(),
      totalTransferOut: totalTransferOut.toString(),
      totalTransferIn: totalTransferIn.toString(),
      balance: balance.toString(),
    };
  }
}
