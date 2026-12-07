CREATE TABLE `ClinicalListItem` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`kind` enum('chronic_condition','red_flag') NOT NULL,
	`item_key` varchar(60) NOT NULL,
	`label` varchar(200) NOT NULL,
	`sort_order` int NOT NULL,
	`status` enum('draft','approved') NOT NULL DEFAULT 'draft',
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `ClinicalListItem_id` PRIMARY KEY(`id`),
	CONSTRAINT `clinical_list_item_kind_item_uq` UNIQUE(`kind`,`item_key`)
);
--> statement-breakpoint
CREATE TABLE `ClinicalRule` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`rule_key` varchar(100) NOT NULL,
	`type` enum('red_flag','threshold','intensity_limit') NOT NULL,
	`description` varchar(500) NOT NULL,
	`condition` json NOT NULL,
	`constraint` json NOT NULL,
	`version` int NOT NULL DEFAULT 1,
	`status` enum('draft','approved') NOT NULL DEFAULT 'draft',
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `ClinicalRule_id` PRIMARY KEY(`id`),
	CONSTRAINT `clinical_rule_rule_version_uq` UNIQUE(`rule_key`,`version`),
	CONSTRAINT `clinical_rule_version_min` CHECK(`ClinicalRule`.`version` >= 1)
);
--> statement-breakpoint
CREATE TABLE `Exercise` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`is_test_content` boolean NOT NULL DEFAULT false,
	`approval_removed` boolean NOT NULL DEFAULT false,
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `Exercise_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `ExerciseVersion` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`exercise_id` bigint NOT NULL,
	`version` int NOT NULL,
	`name` varchar(100) NOT NULL,
	`description` varchar(2000) NOT NULL,
	`steps` text NOT NULL,
	`video_url` varchar(500) NOT NULL,
	`region` enum('lower_back','neck','shoulder','knee') NOT NULL,
	`difficulty` enum('easy','medium','hard') NOT NULL,
	`contraindications` json NOT NULL,
	`sets_min` int NOT NULL,
	`sets_max` int NOT NULL,
	`reps_min` int NOT NULL,
	`reps_max` int NOT NULL,
	`duration_min` int NOT NULL,
	`duration_max` int NOT NULL,
	`approved` boolean NOT NULL DEFAULT false,
	`approved_by` bigint,
	`approved_at` datetime(3),
	`created_by` bigint,
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `ExerciseVersion_id` PRIMARY KEY(`id`),
	CONSTRAINT `exercise_version_exercise_version_uq` UNIQUE(`exercise_id`,`version`),
	CONSTRAINT `exercise_version_version_min` CHECK(`ExerciseVersion`.`version` >= 1)
);
--> statement-breakpoint
ALTER TABLE `ExerciseVersion` ADD CONSTRAINT `ExerciseVersion_exercise_id_Exercise_id_fk` FOREIGN KEY (`exercise_id`) REFERENCES `Exercise`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ExerciseVersion` ADD CONSTRAINT `ExerciseVersion_approved_by_User_id_fk` FOREIGN KEY (`approved_by`) REFERENCES `User`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ExerciseVersion` ADD CONSTRAINT `ExerciseVersion_created_by_User_id_fk` FOREIGN KEY (`created_by`) REFERENCES `User`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `exercise_version_region_idx` ON `ExerciseVersion` (`region`);