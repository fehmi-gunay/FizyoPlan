CREATE TABLE `SusResponse` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` bigint NOT NULL,
	`answers` json NOT NULL,
	`score` decimal(4,1) NOT NULL,
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `SusResponse_id` PRIMARY KEY(`id`),
	CONSTRAINT `sus_response_user_uq` UNIQUE(`user_id`)
);
--> statement-breakpoint
CREATE TABLE `SusSnooze` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` bigint NOT NULL,
	`snoozed_until` date NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `SusSnooze_id` PRIMARY KEY(`id`),
	CONSTRAINT `sus_snooze_user_uq` UNIQUE(`user_id`)
);
--> statement-breakpoint
ALTER TABLE `SusResponse` ADD CONSTRAINT `SusResponse_user_id_User_id_fk` FOREIGN KEY (`user_id`) REFERENCES `User`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `SusSnooze` ADD CONSTRAINT `SusSnooze_user_id_User_id_fk` FOREIGN KEY (`user_id`) REFERENCES `User`(`id`) ON DELETE cascade ON UPDATE no action;