CREATE TABLE `accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`opening_balance` integer NOT NULL,
	`archived` integer DEFAULT false NOT NULL,
	CONSTRAINT "accounts_archived_bool" CHECK("accounts"."archived" IN (0, 1))
);
--> statement-breakpoint
CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`archived` integer DEFAULT false NOT NULL,
	CONSTRAINT "categories_type_valid" CHECK("categories"."type" IN ('income', 'expense')),
	CONSTRAINT "categories_archived_bool" CHECK("categories"."archived" IN (0, 1))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categories_type_name_unique` ON `categories` (`type`,lower("name"));--> statement-breakpoint
CREATE TABLE `transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`description` text,
	`occurred_at` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`account_id` text,
	`category_id` text,
	`from_account_id` text,
	`to_account_id` text,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`from_account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`to_account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "transactions_type_valid" CHECK("transactions"."type" IN ('income', 'expense', 'transfer')),
	CONSTRAINT "transactions_amount_positive" CHECK("transactions"."amount" > 0),
	CONSTRAINT "transactions_shape" CHECK((
          "transactions"."type" IN ('income', 'expense')
            AND "transactions"."account_id" IS NOT NULL
            AND "transactions"."from_account_id" IS NULL
            AND "transactions"."to_account_id" IS NULL
        ) OR (
          "transactions"."type" = 'transfer'
            AND "transactions"."account_id" IS NULL
            AND "transactions"."category_id" IS NULL
            AND "transactions"."from_account_id" IS NOT NULL
            AND "transactions"."to_account_id" IS NOT NULL
            AND "transactions"."from_account_id" <> "transactions"."to_account_id"
        ))
);
--> statement-breakpoint
CREATE INDEX `transactions_account_occurred` ON `transactions` (`account_id`,`occurred_at`) WHERE "transactions"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `transactions_from_account_occurred` ON `transactions` (`from_account_id`,`occurred_at`) WHERE "transactions"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `transactions_to_account_occurred` ON `transactions` (`to_account_id`,`occurred_at`) WHERE "transactions"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `transactions_category_occurred` ON `transactions` (`category_id`,`occurred_at`) WHERE "transactions"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `transactions_occurred` ON `transactions` (`occurred_at`) WHERE "transactions"."deleted_at" IS NULL;