import { Router } from 'express';
import * as conversations from '../controllers/conversation.controller.js';
import { requireAnyRole, requireAuth, requireRole, requireSelfOrAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../models/User.js';
import { sendMessageSchema } from '../validation/message.schemas.js';

const router = Router();

// Applies to every route below. The :id is the employee the conversation belongs to.
router.use(requireAuth);

router.get('/', requireRole(ROLES.ADMIN), conversations.listConversations);
// Before '/:id', which would take "unread" for an ID.
router.get('/unread', requireAnyRole, conversations.getUnread);
router.get('/:id', requireSelfOrAdmin, conversations.getConversation);
router.post(
  '/:id/messages',
  requireSelfOrAdmin,
  validateBody(sendMessageSchema),
  conversations.sendMessage,
);
router.post('/:id/read', requireSelfOrAdmin, conversations.markRead);

export default router;
