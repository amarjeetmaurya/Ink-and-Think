import { prisma } from '../src/lib/prisma.js';
import { Category, Difficulty } from '@prisma/client';
import fs from 'node:fs/promises';
import path from 'node:path';

// Helper to map numeric difficulty (1, 2, 3) from words.json to Prisma Difficulty enum
const difficultyMap: Record<number, Difficulty> = {
  1: Difficulty.easy,
  2: Difficulty.medium,
  3: Difficulty.hard,
};

async function main() {
  console.log('🌱 Starting database seed...');

  // 1. Seed Words
  const wordsPath = path.join(process.cwd(), 'data', 'words.json');
  try {
    const wordsRaw = await fs.readFile(wordsPath, 'utf-8');
    const words: Array<{ word: string; category: string; difficulty: number }> =
      JSON.parse(wordsRaw);

    for (const entry of words) {
      const difficultyEnum = difficultyMap[entry.difficulty] ?? Difficulty.easy;
      const categoryEnum = entry.category as Category;

      await prisma.word.upsert({
        where: { word: entry.word.toLowerCase().trim() },
        update: {
          category: categoryEnum,
          difficulty: difficultyEnum,
        },
        create: {
          word: entry.word.toLowerCase().trim(),
          category: categoryEnum,
          difficulty: difficultyEnum,
        },
      });
    }

    console.log(`✅ Seeded ${words.length} words into PostgreSQL.`);
  } catch (err) {
    console.warn('⚠️ Could not seed words from words.json:', err);
  }

  // 2. Seed Leaderboard
  const leaderboardPath = path.join(process.cwd(), 'data', 'leaderboard.json');
  try {
    const leaderboardRaw = await fs.readFile(leaderboardPath, 'utf-8');
    const leaderboard: Array<{ username: string; score: number; date: string }> =
      JSON.parse(leaderboardRaw);

    for (const entry of leaderboard) {
      await prisma.leaderboard.create({
        data: {
          username: entry.username,
          score: entry.score,
          date: new Date(entry.date),
        },
      });
    }
    console.log(`✅ Seeded ${leaderboard.length} leaderboard entries into PostgreSQL.`);
  } catch (err) {
    console.warn('⚠️ Could not seed leaderboard from leaderboard.json:', err);
  }

  console.log('🎉 Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
