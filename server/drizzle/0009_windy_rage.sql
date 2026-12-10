ALTER TABLE `LoginLog` MODIFY COLUMN `event` enum('sign_in','sign_out','password_reset_requested','password_reset','password_set','expert_created','expert_deactivated','expert_reactivated','expert_password_resent') NOT NULL;--> statement-breakpoint
ALTER TABLE `LoginLog` ADD `failure_reason` enum('wrong_password','unknown_account','account_closed','rate_limited','wrong_code','code_expired');--> statement-breakpoint
ALTER TABLE `LoginLog` ADD `actor_id` bigint;--> statement-breakpoint
ALTER TABLE `User` ADD `title` varchar(30);--> statement-breakpoint
ALTER TABLE `LoginLog` ADD CONSTRAINT `LoginLog_actor_id_User_id_fk` FOREIGN KEY (`actor_id`) REFERENCES `User`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `login_log_created_at_idx` ON `LoginLog` (`created_at`);