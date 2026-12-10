CREATE TABLE `HealthSurvey` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` bigint NOT NULL,
	`age` int NOT NULL,
	`height_cm` int NOT NULL,
	`weight_kg` decimal(4,1) NOT NULL,
	`activity_level` enum('low','medium','high') NOT NULL,
	`pain_regions` json NOT NULL,
	`chronic_conditions` json NOT NULL,
	`red_flags` json NOT NULL,
	`recent_surgery` boolean NOT NULL,
	`trauma_history` boolean NOT NULL,
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `HealthSurvey_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `HealthSurvey` ADD CONSTRAINT `HealthSurvey_user_id_User_id_fk` FOREIGN KEY (`user_id`) REFERENCES `User`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `health_survey_user_created_idx` ON `HealthSurvey` (`user_id`,`created_at`,`id`);