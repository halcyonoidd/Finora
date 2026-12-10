
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    );
  }

  async create(userId: string, dto: CreateCategoryDto) {
    const name = dto.name.trim();

    const existing = await this.prisma.category.findFirst({
      where: {
        userId,
        name,
        type: dto.type,
      },
    });

    if (existing) {
      throw new ConflictException('Category already exists');
    }

    try {
      return await this.prisma.category.create({
        data: {
          userId,
          name,
          type: dto.type,
          icon: dto.icon,
          color: dto.color,
        },
        select: {
          id: true,
          name: true,
          type: true,
          icon: true,
          color: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException('Category already exists');
      }

      throw error;
    }
  }

  async findAll(userId: string) {
    return this.prisma.category.findMany({
      where: { userId },
      orderBy: [
        { type: 'asc' },
        { name: 'asc' },
      ],
      select: {
        id: true,
        name: true,
        type: true,
        icon: true,
        color: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            transactions: true,
            budgets: true,
          },
        },
      },
    });
  }

  async findOne(userId: string, categoryId: string) {
    const category = await this.prisma.category.findFirst({
      where: {
        id: categoryId,
        userId,
      },
      select: {
        id: true,
        name: true,
        type: true,
        icon: true,
        color: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            transactions: true,
            budgets: true,
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return category;
  }

  async update(
    userId: string,
    categoryId: string,
    dto: UpdateCategoryDto,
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

    // Prevent changing category type when transactions already use it.
    if (dto.type !== undefined && dto.type !== category.type) {
      const transactionCount = await this.prisma.transaction.count({
        where: {
          categoryId,
          userId,
        },
      });

      if (transactionCount > 0) {
        throw new ConflictException(
          'Cannot change category type because it is used by transactions',
        );
      }

      const budgetCount = await this.prisma.budget.count({
        where: { categoryId, userId },
      });

      if (budgetCount > 0) {
        throw new ConflictException(
          'Cannot change category type because it is used by budgets',
        );
      }
    }

    const name = dto.name?.trim();

    if (name !== undefined) {
      const duplicate = await this.prisma.category.findFirst({
        where: {
          userId,
          name,
          type: dto.type ?? category.type,
          NOT: { id: categoryId },
        },
      });

      if (duplicate) {
        throw new ConflictException('Category already exists');
      }
    }

    try {
      return await this.prisma.category.update({
        where: { id: categoryId },
        data: {
          ...(name !== undefined && { name }),
          ...(dto.type !== undefined && { type: dto.type }),
          ...(dto.icon !== undefined && { icon: dto.icon }),
          ...(dto.color !== undefined && { color: dto.color }),
        },
        select: {
          id: true,
          name: true,
          type: true,
          icon: true,
          color: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              transactions: true,
              budgets: true,
            },
          },
        },
      });
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException('Category already exists');
      }

      throw error;
    }
  }

  async remove(userId: string, categoryId: string) {
    const category = await this.prisma.category.findFirst({
      where: {
        id: categoryId,
        userId,
      },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const transactionCount = await this.prisma.transaction.count({
      where: {
        categoryId,
        userId,
      },
    });

    if (transactionCount > 0) {
      throw new ConflictException(
        'Cannot delete a category that is used by transactions',
      );
    }

    const budgetCount = await this.prisma.budget.count({
      where: { categoryId, userId },
    });

    if (budgetCount > 0) {
      throw new ConflictException(
        'Cannot delete a category that is used by budgets',
      );
    }

    await this.prisma.category.delete({
      where: { id: categoryId },
    });

    return {
      message: 'Category deleted successfully',
      id: categoryId,
    };
  }
}
