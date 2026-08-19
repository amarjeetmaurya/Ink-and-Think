import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server } from 'socket.io';
import { env } from './config/env.js';
import { wordRoutes } from './routes/words.js';
import { roomRoutes } from './routes/rooms.js'; // 1. Import our room routes
import { registerGameHandlers } from './sockets/gameHandler.js';

const fastify = Fastify({
  logger: true,
});

await fastify.register(cors, {
  origin: env.CLIENT_URL,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
});

// Register routes
await fastify.register(wordRoutes, { prefix: '/api' });
await fastify.register(roomRoutes, { prefix: '/api' }); // 2. Register here under '/api' prefix

fastify.get('/health', async () => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

const io = new Server(fastify.server, {
  cors: {
    origin: env.CLIENT_URL,
    methods: ['GET', 'POST'],
  },
});

io.on('connection', (socket) => {
  fastify.log.info(`👤 Player connected: ${socket.id}`);
  fastify.log.info(`🔌 Socket connected: ${socket.id}`);
  // Register all game handlers for this player socket
  registerGameHandlers(io, socket);

  socket.on('disconnect', () => {
    fastify.log.info(`👤 Player disconnected: ${socket.id}`);
  });
});

async function start() {
  try {
    const address = await fastify.listen({ port: env.PORT, host: env.HOST });
    fastify.log.info(`🚀 Skribbl backend listening at ${address}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

start();
