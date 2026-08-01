CREATE TABLE `guest_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`stay_id` text NOT NULL,
	`user_id` text NOT NULL,
	`rating` integer NOT NULL,
	`body` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`stay_id`) REFERENCES `stays`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "guest_reviews_rating_whole_stars" CHECK(rating BETWEEN 1 AND 5)
);
--> statement-breakpoint
CREATE INDEX `guest_reviews_stay_idx` ON `guest_reviews` (`stay_id`);--> statement-breakpoint
CREATE INDEX `guest_reviews_user_idx` ON `guest_reviews` (`user_id`);