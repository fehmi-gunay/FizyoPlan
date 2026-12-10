CREATE TABLE `PlanReview` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`plan_id` bigint NOT NULL,
	`expert_id` bigint NOT NULL,
	`decision` enum('suitable','not_suitable') NOT NULL,
	`note` varchar(500),
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `PlanReview_id` PRIMARY KEY(`id`),
	CONSTRAINT `plan_review_plan_expert_uq` UNIQUE(`plan_id`,`expert_id`)
);
--> statement-breakpoint
ALTER TABLE `PlanReview` ADD CONSTRAINT `PlanReview_plan_id_ExercisePlan_id_fk` FOREIGN KEY (`plan_id`) REFERENCES `ExercisePlan`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `PlanReview` ADD CONSTRAINT `PlanReview_expert_id_User_id_fk` FOREIGN KEY (`expert_id`) REFERENCES `User`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `plan_review_plan_updated_idx` ON `PlanReview` (`plan_id`,`updated_at`,`id`);