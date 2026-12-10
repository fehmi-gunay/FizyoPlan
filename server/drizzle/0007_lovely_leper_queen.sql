CREATE TABLE `Feedback` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`plan_id` bigint NOT NULL,
	`plan_exercise_id` bigint NOT NULL,
	`recorded_at` datetime(3) NOT NULL,
	`pain` int NOT NULL,
	`difficulty` int NOT NULL,
	`note` varchar(500),
	CONSTRAINT `Feedback_id` PRIMARY KEY(`id`),
	CONSTRAINT `feedback_plan_exercise_uq` UNIQUE(`plan_exercise_id`),
	CONSTRAINT `feedback_pain_range` CHECK(`Feedback`.`pain` between 0 and 10),
	CONSTRAINT `feedback_difficulty_range` CHECK(`Feedback`.`difficulty` between 0 and 10)
);
--> statement-breakpoint
CREATE TABLE `ProgressRecord` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`plan_id` bigint NOT NULL,
	`plan_exercise_id` bigint NOT NULL,
	`recorded_at` datetime(3) NOT NULL,
	`done` boolean NOT NULL DEFAULT true,
	`suspended_plan` boolean NOT NULL DEFAULT false,
	`suspend_pain_threshold` int,
	`suspend_difficulty_threshold` int,
	CONSTRAINT `ProgressRecord_id` PRIMARY KEY(`id`),
	CONSTRAINT `progress_record_plan_exercise_uq` UNIQUE(`plan_exercise_id`)
);
--> statement-breakpoint
ALTER TABLE `Feedback` ADD CONSTRAINT `Feedback_plan_id_ExercisePlan_id_fk` FOREIGN KEY (`plan_id`) REFERENCES `ExercisePlan`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `Feedback` ADD CONSTRAINT `Feedback_plan_exercise_id_PlanExercise_id_fk` FOREIGN KEY (`plan_exercise_id`) REFERENCES `PlanExercise`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ProgressRecord` ADD CONSTRAINT `ProgressRecord_plan_id_ExercisePlan_id_fk` FOREIGN KEY (`plan_id`) REFERENCES `ExercisePlan`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ProgressRecord` ADD CONSTRAINT `ProgressRecord_plan_exercise_id_PlanExercise_id_fk` FOREIGN KEY (`plan_exercise_id`) REFERENCES `PlanExercise`(`id`) ON DELETE cascade ON UPDATE no action;