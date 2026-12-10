ALTER TABLE `ClinicalRule` ADD `approved_by` bigint;--> statement-breakpoint
ALTER TABLE `ClinicalRule` ADD `approved_at` datetime(3);--> statement-breakpoint
ALTER TABLE `ClinicalRule` ADD `created_by` bigint;--> statement-breakpoint
ALTER TABLE `ClinicalRule` ADD CONSTRAINT `ClinicalRule_approved_by_User_id_fk` FOREIGN KEY (`approved_by`) REFERENCES `User`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ClinicalRule` ADD CONSTRAINT `ClinicalRule_created_by_User_id_fk` FOREIGN KEY (`created_by`) REFERENCES `User`(`id`) ON DELETE set null ON UPDATE no action;