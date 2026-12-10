
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateAccountDto } from './dto/create-account.dto.js';
import { UpdateAccountDto } from './dto/update-account.dto.js';

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  // Create a new virtual account
  async create(userId: string, dto: CreateAccountDto) {
    return this.prisma.account.create({
      data: {
        userId,
        name: dto.name.trim(),
        type: dto.type,
        currency: dto.currency ?? 'IDR',
        initialBalance: dto.initialBalance ?? '0',
      },
      select: {
        id: true,
        name: true,
        type: true,
        currency: true,
        initialBalance: true,
        isArchived: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  // Get all active accounts belonging to the user
  async findAll(userId: string) {
    return this.prisma.account.findMany({
      where: {
        userId,
        isArchived: false,
      },
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        name: true,
        type: true,
        currency: true,
        initialBalance: true,
        isArchived: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  // Get all archived accounts belonging to the user
  async findArchived(userId: string) {
    return this.prisma.account.findMany({
      where: {
        userId,
        isArchived: true,
      },
      orderBy: {
        updatedAt: 'desc',
      },
      select: {
        id: true,
        name: true,
        type: true,
        currency: true,
        initialBalance: true,
        isArchived: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  // Get one active account
  async findOne(userId: string, accountId: string) {
    const account = await this.prisma.account.findFirst({
      where: {
        id: accountId,
        userId,
        isArchived: false,
      },
      select: {
        id: true,
        name: true,
        type: true,
        currency: true,
        initialBalance: true,
        isArchived: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    return account;
  }

  // Update an existing active account
  async update(
    userId: string,
    accountId: string,
    dto: UpdateAccountDto,
  ) {
    const account = await this.prisma.account.findFirst({
      where: {
        id: accountId,
        userId,
        isArchived: false,
      },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    return this.prisma.account.update({
      where: {
        id: accountId,
      },
      data: {
        ...(dto.name !== undefined && {
          name: dto.name.trim(),
        }),
        ...(dto.type !== undefined && {
          type: dto.type,
        }),
        ...(dto.currency !== undefined && {
          currency: dto.currency,
        }),
        ...(dto.initialBalance !== undefined && {
          initialBalance: dto.initialBalance,
        }),
      },
      select: {
        id: true,
        name: true,
        type: true,
        currency: true,
        initialBalance: true,
        isArchived: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  // Archive an account instead of permanently deleting it
  async archive(userId: string, accountId: string) {
    const account = await this.prisma.account.findFirst({
      where: {
        id: accountId,
        userId,
        isArchived: false,
      },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    return this.prisma.account.update({
      where: {
        id: accountId,
      },
      data: {
        isArchived: true,
      },
      select: {
        id: true,
        name: true,
        type: true,
        currency: true,
        isArchived: true,
        updatedAt: true,
      },
    });
  }

  // Restore an archived account
  async restore(userId: string, accountId: string) {
    const account = await this.prisma.account.findFirst({
      where: {
        id: accountId,
        userId,
        isArchived: true,
      },
    });

    if (!account) {
      throw new NotFoundException('Archived account not found');
    }

    return this.prisma.account.update({
      where: {
        id: accountId,
      },
      data: {
        isArchived: false,
      },
      select: {
        id: true,
        name: true,
        type: true,
        currency: true,
        initialBalance: true,
        isArchived: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }
}
