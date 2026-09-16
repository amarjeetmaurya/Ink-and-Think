import fastify from './app.js';
import prisma from './lib/prisma.js';
import { env } from './config/env.js';

async function start() {
  try {
    // 1. Verify and establish database connection on startup
    await prisma.$connect();
    fastify.log.info('🐘 PostgreSQL connected successfully via Prisma!');

    // 2. Start HTTP & WebSocket server
    const address = await fastify.listen({ port: env.PORT, host: env.HOST });
    fastify.log.info(`🚀 Skribbl backend listening at ${address}`);
  } catch (err) {
    fastify.log.error(err, '❌ Failed to connect to database or start server');
    await prisma.$disconnect();
    process.exit(1);
  }
}

start();
