import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import dotenv from 'dotenv';
import { logger } from '../utils/logger.js';

dotenv.config();

const connectionString = process.env.DATABASE_URL;
const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);

// 1. Create base client with PostgreSQL connection pool
const basePrisma = new PrismaClient({ adapter });

// 2. Extend client with query hooks and query timing via Pino
export const prisma = basePrisma
  .$extends({
    query: {
      word: {
        async create({ args, query }) {
          if (typeof args.data.word === 'string') {
            args.data.word = args.data.word.toLowerCase().trim();
          }
          return query(args);
        },
        async upsert({ args, query }) {
          if (typeof args.create.word === 'string') {
            args.create.word = args.create.word.toLowerCase().trim();
          }
          return query(args);
        },
      },
    },
  })
  .$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const start = performance.now();
          const result = await query(args);
          const duration = Number((performance.now() - start).toFixed(1));

          logger.debug({ model, operation, durationMs: duration }, 'Prisma query executed');

          return result;
        },
      },
    },
  });

export type ExtendedPrismaClient = typeof prisma;

export default prisma;
