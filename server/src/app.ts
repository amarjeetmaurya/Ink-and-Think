import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server } from 'socket.io';
import { env } from './config/env.js';
import { prisma, type ExtendedPrismaClient } from './lib/prisma.js';
import { wordRoutes } from './routes/words.js';
import { roomRoutes } from './routes/rooms.js';
import { registerGameHandlers } from './sockets/gameHandler.js';
import { getHealthStatus } from './service/healthService.js';
import errorHandler from './errors/errorHandler.js';

// Fastify type declaration merging for server.prisma and request.server.prisma
declare module 'fastify' {
  interface FastifyInstance {
    prisma: ExtendedPrismaClient;
  }
}

const isDev = env.NODE_ENV !== 'production';

const fastify = Fastify({
  logger: isDev
    ? {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'HH:MM:ss',
            ignore: 'pid,hostname',
          },
        },
      }
    : true,
});

// Decorate fastify instance with prisma client
fastify.decorate('prisma', prisma);

await fastify.register(cors, {
  origin: env.CLIENT_URL,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
});

// Register routes
await fastify.register(wordRoutes, { prefix: '/api' });
await fastify.register(roomRoutes, { prefix: '/api' });

// Health check with DB connection verification
fastify.get('/health', getHealthStatus);

const io = new Server(fastify.server, {
  cors: {
    origin: env.CLIENT_URL,
    methods: ['GET', 'POST'],
  },
});

io.on('connection', (socket) => {
  fastify.log.info({ socketId: socket.id }, '👤 Player connected');

  registerGameHandlers(io, socket);

  socket.on('disconnect', () => {
    fastify.log.info({ socketId: socket.id }, '👤 Player disconnected');
  });
});

// Graceful shutdown
fastify.addHook('onClose', async (server) => {
  await server.prisma.$disconnect();
  server.log.info('🔌 Prisma disconnected gracefully');
});

fastify.setErrorHandler(errorHandler);

export default fastify;
