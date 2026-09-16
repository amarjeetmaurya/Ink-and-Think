import { z } from 'zod';

export const createRoomSchema = z.object({
  maxRounds: z
    .number()
    .int()
    .min(1, 'At least 1 round is required')
    .max(10, 'Max 10 rounds')
    .optional(),
  drawTime: z
    .number()
    .int()
    .min(15, 'Min draw time is 15 seconds')
    .max(180, 'Max draw time is 180 seconds')
    .optional(),
  maxPlayers: z.number().int().min(2, 'Min players is 2').max(20, 'Max players is 20').optional(),
  customWords: z.array(z.string().min(1).max(30)).optional(),
  customWordsOnly: z.boolean().optional(),
});

export type CreateRoomInput = z.infer<typeof createRoomSchema>;

export const updateRoomSettingsSchema = createRoomSchema;
export type UpdateRoomSettingsInput = z.infer<typeof updateRoomSettingsSchema>;
