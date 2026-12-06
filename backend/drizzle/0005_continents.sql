CREATE TYPE "public"."continent" AS ENUM('europe', 'north_america', 'south_america');--> statement-breakpoint
DROP INDEX "game_results_leaderboard_idx";--> statement-breakpoint
ALTER TABLE "class_assignments" ADD COLUMN "continent" "continent" DEFAULT 'europe' NOT NULL;--> statement-breakpoint
ALTER TABLE "country_guess_games" ADD COLUMN "continent" "continent" DEFAULT 'europe' NOT NULL;--> statement-breakpoint
ALTER TABLE "game_results" ADD COLUMN "continent" "continent" DEFAULT 'europe' NOT NULL;--> statement-breakpoint
ALTER TABLE "guess_countries" ADD COLUMN "continent" "continent" DEFAULT 'europe' NOT NULL;--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "continent" "continent" DEFAULT 'europe' NOT NULL;--> statement-breakpoint
ALTER TABLE "quiz_games" ADD COLUMN "continent" "continent" DEFAULT 'europe' NOT NULL;--> statement-breakpoint
CREATE INDEX "game_results_leaderboard_idx" ON "game_results" USING btree ("continent","mode","difficulty","created_at");