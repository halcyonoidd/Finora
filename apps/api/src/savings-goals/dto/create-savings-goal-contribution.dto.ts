import {
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

const SAVINGS_GOAL_ENTRY_TYPES = ['CONTRIBUTION', 'WITHDRAWAL'] as const;

export class CreateSavingsGoalContributionDto {
  @IsIn(SAVINGS_GOAL_ENTRY_TYPES)
  type: (typeof SAVINGS_GOAL_ENTRY_TYPES)[number];

  @IsString()
  @Matches(/^(?:0|[1-9]\d{0,14})(?:\.\d{1,4})?$/, {
    message: 'amount must be a positive decimal with up to 4 decimal places',
  })
  amount: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  note?: string;
}
