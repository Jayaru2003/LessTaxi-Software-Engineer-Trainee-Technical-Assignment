import { z } from 'zod';
import { HOLIDAY_KINDS } from '../models/Holiday.js';

const DATE_MESSAGE = 'Enter the date.';
const NAME_MESSAGE = 'Enter the name.';

export const addHolidaySchema = z.object({
  date: z.iso.date(DATE_MESSAGE).startsWith('20', DATE_MESSAGE),
  name: z
    .string(NAME_MESSAGE)
    .trim()
    .min(1, NAME_MESSAGE)
    .max(100, 'Use at most 100 characters.'),
  kind: z.enum(Object.values(HOLIDAY_KINDS), 'Choose a holiday or a festival.'),
});
