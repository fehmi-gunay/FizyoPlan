ALTER TABLE `ExerciseVersion` MODIFY COLUMN `reps_min` int;--> statement-breakpoint
ALTER TABLE `ExerciseVersion` MODIFY COLUMN `reps_max` int;--> statement-breakpoint
ALTER TABLE `ExerciseVersion` MODIFY COLUMN `duration_min` int;--> statement-breakpoint
ALTER TABLE `ExerciseVersion` MODIFY COLUMN `duration_max` int;--> statement-breakpoint
ALTER TABLE `PlanExercise` MODIFY COLUMN `reps` int;--> statement-breakpoint
ALTER TABLE `PlanExercise` MODIFY COLUMN `duration_seconds` int;--> statement-breakpoint
UPDATE `ExerciseVersion` SET `duration_min` = NULL, `duration_max` = NULL WHERE `measure` = 'reps';--> statement-breakpoint
UPDATE `ExerciseVersion` SET `reps_min` = NULL, `reps_max` = NULL WHERE `measure` = 'duration';--> statement-breakpoint
UPDATE `PlanExercise` `pe` INNER JOIN `ExerciseVersion` `ev` ON `ev`.`exercise_id` = `pe`.`exercise_id` AND `ev`.`version` = `pe`.`exercise_version` SET `pe`.`duration_seconds` = NULL WHERE `ev`.`measure` = 'reps';--> statement-breakpoint
UPDATE `PlanExercise` `pe` INNER JOIN `ExerciseVersion` `ev` ON `ev`.`exercise_id` = `pe`.`exercise_id` AND `ev`.`version` = `pe`.`exercise_version` SET `pe`.`reps` = NULL WHERE `ev`.`measure` = 'duration';