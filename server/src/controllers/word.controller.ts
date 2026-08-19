import { FastifyReply, FastifyRequest } from 'fastify';
import { readDb, writeDb } from '../db/jsonStore.js';
import { addWordSchema, AddWordInput } from '../validators/word.validator.js';

/**
 * Fetches all available words from the database
 */
export const getWords = async (_request: FastifyRequest, _reply: FastifyReply) => {
  const words = await readDb<string[]>('words.json', []);
  return { words };
};

/**
 * Adds a new word to the word bank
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

  const { word } = parseResult.data;
  const cleanWord = word.toLowerCase().trim();

  const words = await readDb<string[]>('words.json', []);

  // Prevent duplicate entries
  if (words.includes(cleanWord)) {
    return reply.status(409).send({
      error: 'Conflict',
      message: 'Word already exists in the dictionary',
    });
  }

  words.push(cleanWord);
  await writeDb('words.json', words);

  return reply.status(201).send({
    success: true,
    word: cleanWord,
  });
};

export default {
  getWords,
  addWord,
};
