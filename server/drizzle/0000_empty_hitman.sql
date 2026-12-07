CREATE TABLE `ErrorLog` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`operation` varchar(120) NOT NULL,
	`code` varchar(40) NOT NULL,
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `ErrorLog_id` PRIMARY KEY(`id`)
);
