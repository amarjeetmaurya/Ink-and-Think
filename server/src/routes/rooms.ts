import { FastifyInstance } from 'fastify';
import roomController from '../controllers/room.controller.js';

export async function roomRoutes(fastify: FastifyInstance) {
  // POST /api/rooms - Create a new room
  fastify.post('/rooms', roomController.createRoom);

  // GET /api/leaderboard - Fetch top player rankings
  fastify.get('/leaderboard', roomController.getLeaderboard);

  // GET /api/rooms/:id - Check if a room exists and is joinable
  fastify.get('/rooms/:id', roomController.getRoomStatus);
}
