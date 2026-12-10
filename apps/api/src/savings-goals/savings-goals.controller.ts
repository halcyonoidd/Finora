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
import { CreateSavingsGoalContributionDto } from './dto/create-savings-goal-contribution.dto.js';
import { CreateSavingsGoalDto } from './dto/create-savings-goal.dto.js';
import { UpdateSavingsGoalDto } from './dto/update-savings-goal.dto.js';
import { SavingsGoalsService } from './savings-goals.service.js';

@Controller('savings-goals')
@UseGuards(JwtAuthGuard)
export class SavingsGoalsController {
  constructor(private readonly savingsGoalsService: SavingsGoalsService) {}

  @Post()
  async create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateSavingsGoalDto,
  ) {
    return this.savingsGoalsService.create(req.user.sub, dto);
  }

  @Get()
  async findAll(@Req() req: AuthenticatedRequest) {
    return this.savingsGoalsService.findAll(req.user.sub);
  }

  @Get(':id/contributions')
  async findContributions(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.savingsGoalsService.findContributions(req.user.sub, id);
  }

  @Post(':id/contributions')
  async addContribution(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: CreateSavingsGoalContributionDto,
  ) {
    return this.savingsGoalsService.addContribution(req.user.sub, id, dto);
  }

  @Get(':id')
  async findOne(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.savingsGoalsService.findOne(req.user.sub, id);
  }

  @Patch(':id')
  async update(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateSavingsGoalDto,
  ) {
    return this.savingsGoalsService.update(req.user.sub, id, dto);
  }

  @Delete(':id')
  async remove(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.savingsGoalsService.remove(req.user.sub, id);
  }
}
