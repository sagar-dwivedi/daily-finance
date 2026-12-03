PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_transactions` (
	`id` text PRIMARY KEY,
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
	CONSTRAINT `fk_transactions_account_id_accounts_id_fk` FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT,
	CONSTRAINT `fk_transactions_category_id_categories_id_fk` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE RESTRICT,
	CONSTRAINT `fk_transactions_from_account_id_accounts_id_fk` FOREIGN KEY (`from_account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT,
	CONSTRAINT `fk_transactions_to_account_id_accounts_id_fk` FOREIGN KEY (`to_account_id`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT,
	CONSTRAINT "transactions_type_valid" CHECK("type" IN ('income', 'expense', 'transfer')),
	CONSTRAINT "transactions_amount_positive" CHECK("amount" > 0),
	CONSTRAINT "transactions_occurred_format" CHECK("occurred_at" GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9].[0-9][0-9][0-9]Z'),
	CONSTRAINT "transactions_created_format" CHECK("created_at" GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9].[0-9][0-9][0-9]Z'),
	CONSTRAINT "transactions_updated_format" CHECK("updated_at" GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9].[0-9][0-9][0-9]Z'),
	CONSTRAINT "transactions_deleted_format" CHECK("deleted_at" IS NULL OR "deleted_at" GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9].[0-9][0-9][0-9]Z'),
	CONSTRAINT "transactions_shape" CHECK((
          "type" IN ('income', 'expense')
            AND "account_id" IS NOT NULL
            AND "from_account_id" IS NULL
            AND "to_account_id" IS NULL
        ) OR (
          "type" = 'transfer'
            AND "account_id" IS NULL
            AND "category_id" IS NULL
            AND "from_account_id" IS NOT NULL
            AND "to_account_id" IS NOT NULL
            AND "from_account_id" <> "to_account_id"
        ))
);
--> statement-breakpoint
INSERT INTO `__new_transactions`(`id`, `type`, `amount`, `description`, `occurred_at`, `created_at`, `updated_at`, `deleted_at`, `account_id`, `category_id`, `from_account_id`, `to_account_id`) SELECT `id`, `type`, `amount`, `description`, `occurred_at`, `created_at`, `updated_at`, `deleted_at`, `account_id`, `category_id`, `from_account_id`, `to_account_id` FROM `transactions`;--> statement-breakpoint
DROP TABLE `transactions`;--> statement-breakpoint
ALTER TABLE `__new_transactions` RENAME TO `transactions`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `transactions_account_occurred` ON `transactions` (`account_id`,`occurred_at`) WHERE "transactions"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `transactions_from_account_occurred` ON `transactions` (`from_account_id`,`occurred_at`) WHERE "transactions"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `transactions_to_account_occurred` ON `transactions` (`to_account_id`,`occurred_at`) WHERE "transactions"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `transactions_category_occurred` ON `transactions` (`category_id`,`occurred_at`) WHERE "transactions"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `transactions_occurred` ON `transactions` (`occurred_at`) WHERE "transactions"."deleted_at" IS NULL;