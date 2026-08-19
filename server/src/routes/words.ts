import { FastifyInstance } from 'fastify';
import wordController from '../controllers/word.controller.js';

export async function wordRoutes(fastify: FastifyInstance) {
  // GET /api/words - Fetch all words
  fastify.get('/words', wordController.getWords);

  // POST /api/words - Add a new word
  fastify.post('/words', wordController.addWord);
}
