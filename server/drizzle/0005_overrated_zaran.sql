CREATE TABLE `ExercisePlan` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` bigint NOT NULL,
	`survey_id` bigint NOT NULL,
	`status` enum('pending_approval','active','suspended','under_review','completed','terminated') NOT NULL DEFAULT 'pending_approval',
	`start_date` date,
	`end_date` date,
	`rule_version` int NOT NULL,
	`prompt_version` varchar(50) NOT NULL,
	`generator` enum('ai','rule_based') NOT NULL DEFAULT 'ai',
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `ExercisePlan_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `PlanExercise` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`plan_id` bigint NOT NULL,
	`exercise_id` bigint NOT NULL,
	`exercise_version` int NOT NULL,
	`week` int NOT NULL,
	`day` int NOT NULL,
	`sets` int NOT NULL,
	`reps` int NOT NULL,
	`duration_seconds` int NOT NULL,
	CONSTRAINT `PlanExercise_id` PRIMARY KEY(`id`),
	CONSTRAINT `plan_exercise_slot_uq` UNIQUE(`plan_id`,`exercise_id`,`week`,`day`),
	CONSTRAINT `plan_exercise_week_range` CHECK(`PlanExercise`.`week` between 1 and 4),
	CONSTRAINT `plan_exercise_day_range` CHECK(`PlanExercise`.`day` between 1 and 7)
);
--> statement-breakpoint
ALTER TABLE `ExercisePlan` ADD CONSTRAINT `ExercisePlan_user_id_User_id_fk` FOREIGN KEY (`user_id`) REFERENCES `User`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ExercisePlan` ADD CONSTRAINT `ExercisePlan_survey_id_HealthSurvey_id_fk` FOREIGN KEY (`survey_id`) REFERENCES `HealthSurvey`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `PlanExercise` ADD CONSTRAINT `PlanExercise_plan_id_ExercisePlan_id_fk` FOREIGN KEY (`plan_id`) REFERENCES `ExercisePlan`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `PlanExercise` ADD CONSTRAINT `PlanExercise_exercise_id_Exercise_id_fk` FOREIGN KEY (`exercise_id`) REFERENCES `Exercise`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `exercise_plan_user_status_idx` ON `ExercisePlan` (`user_id`,`status`);