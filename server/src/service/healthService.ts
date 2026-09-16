import { prisma } from '../lib/prisma.js';

export async function getHealthStatus() {
  try {
    // DB connectivity check lives here
    await prisma.$queryRaw`SELECT 1`;

    return {
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    };
  } catch (err) {
    return {
      status: 'degraded',
      database: 'disconnected',
      error: String(err),
      timestamp: new Date().toISOString(),
    };
  }
}
