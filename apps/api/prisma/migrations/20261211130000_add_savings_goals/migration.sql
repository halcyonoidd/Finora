CREATE TYPE "SavingsGoalStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'ARCHIVED');
CREATE TYPE "SavingsGoalEntryType" AS ENUM ('CONTRIBUTION', 'WITHDRAWAL');

CREATE TABLE "savings_goals" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(500),
    "target_amount" DECIMAL(19,4) NOT NULL,
    "current_amount" DECIMAL(19,4) NOT NULL DEFAULT 0,
    "currency" VARCHAR(3) NOT NULL,
    "status" "SavingsGoalStatus" NOT NULL DEFAULT 'ACTIVE',
    "target_date" DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "savings_goals_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "savings_goals_target_amount_positive" CHECK ("target_amount" > 0),
    CONSTRAINT "savings_goals_current_amount_nonnegative" CHECK ("current_amount" >= 0),
    CONSTRAINT "savings_goals_currency_format" CHECK ("currency" ~ '^[A-Z]{3}$')
);

CREATE TABLE "savings_goal_contributions" (
    "id" TEXT NOT NULL,
    "goal_id" TEXT NOT NULL,
    "type" "SavingsGoalEntryType" NOT NULL,
    "amount" DECIMAL(19,4) NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "note" VARCHAR(250),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "savings_goal_contributions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "savings_goal_contributions_amount_positive" CHECK ("amount" > 0),
    CONSTRAINT "savings_goal_contributions_currency_format" CHECK ("currency" ~ '^[A-Z]{3}$')
);

CREATE INDEX "savings_goals_user_id_status_created_at_idx"
ON "savings_goals"("user_id", "status", "created_at");

CREATE INDEX "savings_goal_contributions_goal_id_created_at_idx"
ON "savings_goal_contributions"("goal_id", "created_at");

ALTER TABLE "savings_goals"
ADD CONSTRAINT "savings_goals_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "savings_goal_contributions"
ADD CONSTRAINT "savings_goal_contributions_goal_id_fkey"
FOREIGN KEY ("goal_id") REFERENCES "savings_goals"("id")
ON DELETE CASCADE ON UPDATE CASCADE;