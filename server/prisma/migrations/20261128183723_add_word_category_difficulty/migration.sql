-- CreateEnum
CREATE TYPE "Category" AS ENUM ('animals', 'objects', 'food', 'places', 'actions', 'nature', 'sports', 'technology');

-- CreateEnum
CREATE TYPE "Difficulty" AS ENUM ('easy', 'medium', 'hard');

-- AlterTable
ALTER TABLE "Word" ADD COLUMN     "category" "Category" NOT NULL DEFAULT 'objects',
ADD COLUMN     "difficulty" "Difficulty" NOT NULL DEFAULT 'medium';
