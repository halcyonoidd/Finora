
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';

import { TransactionsService } from './transactions.service.js';
import { CreateTransactionDto } from './dto/create-transaction.dto.js';
import { UpdateTransactionDto } from './dto/update-transaction.dto.js';

@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransactionsController {
  constructor(
    private readonly transactionsService: TransactionsService,
  ) {}

  // Create transaction
  @Post()
  async create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateTransactionDto,
  ) {
    return this.transactionsService.create(
      req.user.sub,
      dto,
    );
  }

  // Get all transactions
  @Get()
  async findAll(@Req() req: AuthenticatedRequest) {
    return this.transactionsService.findAll(req.user.sub);
  }

  // Get account balance
  @Get('account/:accountId/balance')
  async getAccountBalance(
    @Req() req: AuthenticatedRequest,
    @Param('accountId') accountId: string,
  ) {
    return this.transactionsService.getAccountBalance(
      req.user.sub,
      accountId,
    );
  }

  // Get transaction detail
  @Get(':id')
  async findOne(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.transactionsService.findOne(
      req.user.sub,
      id,
    );
  }

  // Update transaction
  @Patch(':id')
  async update(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateTransactionDto,
  ) {
    return this.transactionsService.update(
      req.user.sub,
      id,
      dto,
    );
  }

  // Delete transaction
  @Delete(':id')
  async remove(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.transactionsService.remove(
      req.user.sub,
      id,
    );
  }
}
