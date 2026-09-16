import { FastifyReply, FastifyRequest } from 'fastify';
import { prisma } from '../lib/prisma.js';
import { addWordSchema, AddWordInput } from '../validators/word.validator.js';

/**
 * Fetches all available words from the PostgreSQL database
 */
export const getWords = async (_request: FastifyRequest, _reply: FastifyReply) => {
  const words = await prisma.word.findMany({
    select: { word: true },
    orderBy: { word: 'asc' },
  });
  return { words: words.map((w) => w.word) };
};

/**
 * Adds a new word to the word bank in PostgreSQL
 */
export const addWord = async (
  request: FastifyRequest<{ Body?: AddWordInput }>,
  reply: FastifyReply,
) => {
  const parseResult = addWordSchema.safeParse(request.body);

  // Fail-fast if input is invalid
  if (!parseResult.success) {
    return reply.status(400).send({
      error: 'Bad Request',
      messages: parseResult.error.issues.map((err) => err.message),
    });
  }

  const { word, category, difficulty } = parseResult.data;
  const cleanWord = word.toLowerCase().trim();

  try {
    const created = await prisma.word.create({
      data: {
        word: cleanWord,
        ...(category ? { category } : {}),
        ...(difficulty ? { difficulty } : {}),
      },
    });

    return reply.status(201).send({
      success: true,
      word: created.word,
      category: created.category,
      difficulty: created.difficulty,
    });
  } catch (err: unknown) {
    // Check if error is unique constraint violation (P2002 in Prisma)
    if (typeof err === 'object' && err !== null && 'code' in err && err.code === 'P2002') {
      return reply.status(409).send({
        error: 'Conflict',
        message: 'Word already exists in the dictionary',
      });
    }

    throw err;
  }
};

export default {
  getWords,
  addWord,
};
