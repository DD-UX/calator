CREATE TABLE `blocked_dates` (
	`id` text PRIMARY KEY NOT NULL,
	`stay_id` text NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	FOREIGN KEY (`stay_id`) REFERENCES `stays`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "blocked_dates_ordered" CHECK(start_date < end_date)
);
--> statement-breakpoint
CREATE INDEX `blocked_dates_stay_idx` ON `blocked_dates` (`stay_id`);--> statement-breakpoint
CREATE TABLE `bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`confirmation_code` text NOT NULL,
	`user_id` text NOT NULL,
	`stay_id` text NOT NULL,
	`check_in` text NOT NULL,
	`check_out` text NOT NULL,
	`guests` integer NOT NULL,
	`guest_name` text NOT NULL,
	`guest_email` text NOT NULL,
	`subtotal_cents` integer NOT NULL,
	`cleaning_fee_cents` integer NOT NULL,
	`taxes_cents` integer NOT NULL,
	`total_cents` integer NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`stay_id`) REFERENCES `stays`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "bookings_dates_ordered" CHECK(check_in < check_out),
	CONSTRAINT "bookings_guests_positive" CHECK(guests > 0),
	CONSTRAINT "bookings_status_valid" CHECK(status IN ('confirmed')),
	CONSTRAINT "bookings_total_adds_up" CHECK(total_cents = subtotal_cents + cleaning_fee_cents + taxes_cents)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bookings_confirmation_code_unique` ON `bookings` (`confirmation_code`);--> statement-breakpoint
CREATE INDEX `bookings_user_idx` ON `bookings` (`user_id`);--> statement-breakpoint
CREATE INDEX `bookings_stay_idx` ON `bookings` (`stay_id`);--> statement-breakpoint
CREATE TABLE `favorites` (
	`user_id` text NOT NULL,
	`stay_id` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `stay_id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`stay_id`) REFERENCES `stays`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `favorites_user_idx` ON `favorites` (`user_id`);--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`stay_id` text NOT NULL,
	`author_id` text NOT NULL,
	`rating` integer NOT NULL,
	`body` text NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`stay_id`) REFERENCES `stays`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "reviews_rating_whole_stars" CHECK(rating BETWEEN 1 AND 5),
	CONSTRAINT "reviews_status_valid" CHECK(status IN ('published', 'flagged'))
);
--> statement-breakpoint
CREATE INDEX `reviews_stay_idx` ON `reviews` (`stay_id`);--> statement-breakpoint
CREATE INDEX `reviews_status_idx` ON `reviews` (`status`);--> statement-breakpoint
CREATE TABLE `stay_summaries` (
	`stay_id` text PRIMARY KEY NOT NULL,
	`summary` text NOT NULL,
	`highlights` text NOT NULL,
	`vibe_tags` text NOT NULL,
	FOREIGN KEY (`stay_id`) REFERENCES `stays`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `stays` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`city` text NOT NULL,
	`country` text NOT NULL,
	`lat` real NOT NULL,
	`lng` real NOT NULL,
	`description` text NOT NULL,
	`amenities` text NOT NULL,
	`images` text NOT NULL,
	`nightly_price_cents` integer NOT NULL,
	`currency` text NOT NULL,
	`cleaning_fee_cents` integer NOT NULL,
	`max_guests` integer NOT NULL,
	`avg_rating` real DEFAULT 0 NOT NULL,
	`review_count` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "stays_type_valid" CHECK(type IN ('hotel', 'apartment', 'cabin', 'unique')),
	CONSTRAINT "stays_price_nonnegative" CHECK(nightly_price_cents >= 0 AND cleaning_fee_cents >= 0),
	CONSTRAINT "stays_avg_rating_range" CHECK(avg_rating >= 0 AND avg_rating <= 5)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `stays_slug_unique` ON `stays` (`slug`);--> statement-breakpoint
CREATE INDEX `stays_city_idx` ON `stays` (`city`);--> statement-breakpoint
CREATE INDEX `stays_type_idx` ON `stays` (`type`);--> statement-breakpoint
CREATE INDEX `stays_price_idx` ON `stays` (`nightly_price_cents`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`avatar_url` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);