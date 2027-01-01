import { z } from 'zod';

export const sendMessageSchema = z.object({
  text: z
    .string('Write a message.')
    .trim()
    .min(1, 'Write a message.')
    .max(1000, 'Use at most 1000 characters.'),
});
