import { FastifyReply, FastifyRequest } from 'fastify';
import { roomManager } from '../game/roomManager.js';
import { prisma } from '../lib/prisma.js';
import { createRoomSchema, CreateRoomInput } from '../validators/room.validator.js';

interface RoomParams {
  id: string;
}

/**
 * Handles room creation with optional custom game settings
 */
export const createRoom = async (
  request: FastifyRequest<{ Body?: CreateRoomInput }>,
  reply: FastifyReply,
) => {
  const body = request.body || {};
  const parseResult = createRoomSchema.safeParse(body);

  if (!parseResult.success) {
    return reply.status(400).send({
      error: 'Bad Request',
      messages: parseResult.error.issues.map((issue) => issue.message),
    });
  }

  // Create the room with the validated settings
  const room = roomManager.createRoom(parseResult.data);
  return { success: true, room };
};

/**
 * Fetches top 10 leaderboard entries from PostgreSQL database
 */
export const getLeaderboard = async (_request: FastifyRequest, _reply: FastifyReply) => {
  const leaderboard = await prisma.leaderboard.findMany({
    orderBy: { score: 'desc' },
    take: 10,
  });
  return { leaderboard };
};

/**
 * Checks if a room exists and returns its current status / joinability
 */
export const getRoomStatus = async (
  request: FastifyRequest<{ Params: RoomParams }>,
  reply: FastifyReply,
) => {
  const { id } = request.params;
  const room = roomManager.getRoom(id);

  if (!room) {
    return reply.status(404).send({
      error: 'Not Found',
      message: 'Room not found',
    });
  }

  // Return current status of the room (used by the client to render join screen)
  return {
    id: room.id,
    state: room.state,
    playerCount: room.players.length,
    maxPlayers: room.settings.maxPlayers,
    isJoinable: room.state === 'LOBBY' && room.players.length < room.settings.maxPlayers,
  };
};

export default {
  createRoom,
  getLeaderboard,
  getRoomStatus,
};
