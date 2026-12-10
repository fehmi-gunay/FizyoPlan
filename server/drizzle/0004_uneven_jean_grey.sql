CREATE TABLE `PasswordResetCode` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`email_key` varchar(64) NOT NULL,
	`code_hash` varchar(64) NOT NULL,
	`previous_code_hash` varchar(64),
	`attempts` int NOT NULL DEFAULT 0,
	`expires_at` datetime(3) NOT NULL,
	`used_at` datetime(3),
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `PasswordResetCode_id` PRIMARY KEY(`id`),
	CONSTRAINT `PasswordResetCode_email_key_unique` UNIQUE(`email_key`)
);
