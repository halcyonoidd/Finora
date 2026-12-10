
import {
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Matches,
} from 'class-validator';

const TRANSACTION_TYPES = [
  'INCOME',
  'EXPENSE',
  'TRANSFER',
] as const;

export class CreateTransactionDto {
  @IsIn(TRANSACTION_TYPES)
  type: (typeof TRANSACTION_TYPES)[number];

  @IsUUID()
  accountId: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsUUID()
  destinationAccountId?: string;

  @IsString()
  @Matches(/^(?:0|[1-9]\d{0,14})(?:\.\d{1,4})?$/, {
    message: 'amount must be a positive decimal with up to 4 decimal places',
  })
  amount: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsDateString()
  occurredAt?: string;
}
