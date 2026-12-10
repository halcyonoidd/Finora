
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/auth.guard.js';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';

import { AccountsService } from './accounts.service.js';
import { CreateAccountDto } from './dto/create-account.dto.js';
import { UpdateAccountDto } from './dto/update-account.dto.js';

@Controller('accounts')
@UseGuards(JwtAuthGuard)
export class AccountsController {
  constructor(
    private readonly accountsService: AccountsService,
  ) {}

  @Post()
  async create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateAccountDto,
  ) {
    return this.accountsService.create(req.user.sub, dto);
  }

  @Get()
  async findAll(@Req() req: AuthenticatedRequest) {
    return this.accountsService.findAll(req.user.sub);
  }

  // Get archived accounts.
  // Keep this route before @Get(':id').
  @Get('archived')
  async findArchived(@Req() req: AuthenticatedRequest) {
    return this.accountsService.findArchived(req.user.sub);
  }

  @Get(':id')
  async findOne(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.accountsService.findOne(req.user.sub, id);
  }

  @Patch(':id')
  async update(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateAccountDto,
  ) {
    return this.accountsService.update(
      req.user.sub,
      id,
      dto,
    );
  }

  @Patch(':id/archive')
  async archive(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.accountsService.archive(
      req.user.sub,
      id,
    );
  }

  @Patch(':id/restore')
  async restore(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.accountsService.restore(
      req.user.sub,
      id,
    );
  }
}
