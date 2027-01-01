import { z } from 'zod';
import { REQUEST_KINDS, REQUEST_STATUS } from '../models/LeaveRequest.js';

function date(message) {
  return z.iso.date(message).startsWith('20', message);
}

const shared = {
  startDate: date('Enter the date.'),
  reason: z
    .string('Enter a reason.')
    .trim()
    .min(1, 'Enter a reason.')
    .max(500, 'Use at most 500 characters.'),
};

export const createRequestSchema = z.discriminatedUnion(
  'kind',
  [
    z.object({
      kind: z.literal(REQUEST_KINDS.LEAVE),
      ...shared,
      endDate: date('Enter the last day.'),
    }),
    z.object({ kind: z.literal(REQUEST_KINDS.OFF), ...shared }),
  ],
  'Choose leave or a day off.',
);

export const decideRequestSchema = z.object({
  status: z.enum(
    [REQUEST_STATUS.APPROVED, REQUEST_STATUS.DECLINED],
    'Choose whether to approve or decline.',
  ),
  note: z.string().trim().max(200, 'Use at most 200 characters.').default(''),
});
