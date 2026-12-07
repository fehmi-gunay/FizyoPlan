CREATE TABLE `LoginLog` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` bigint,
	`subject` enum('user','unknown_email','deleted_user') NOT NULL,
	`event` enum('sign_in','sign_out','password_reset','expert_account_change') NOT NULL,
	`result` enum('success','failure') NOT NULL,
	`ip` varchar(45) NOT NULL,
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `LoginLog_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `User` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`first_name` varchar(50) NOT NULL,
	`last_name` varchar(50) NOT NULL,
	`birth_date` date NOT NULL,
	`email` varchar(254) NOT NULL,
	`password_hash` varchar(100) NOT NULL,
	`role` enum('user','expert','admin') NOT NULL DEFAULT 'user',
	`status` enum('active','deactivated') NOT NULL DEFAULT 'active',
	`session_version` int NOT NULL DEFAULT 0,
	`must_change_password` boolean NOT NULL DEFAULT false,
	`kvkk_consent_at` datetime(3),
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `User_id` PRIMARY KEY(`id`),
	CONSTRAINT `User_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
ALTER TABLE `LoginLog` ADD CONSTRAINT `LoginLog_user_id_User_id_fk` FOREIGN KEY (`user_id`) REFERENCES `User`(`id`) ON DELETE set null ON UPDATE no action;