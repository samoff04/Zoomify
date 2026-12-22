import express from 'express';
import {
  createMeeting,
  getMeeting,
  getUserMeetings,
  endMeeting,
  saveAiNotes,
  saveChatMessage,
} from '../controllers/meeting.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.get('/:roomId', getMeeting);

router.use(protect);

router.post('/', createMeeting);
router.get('/', getUserMeetings);
router.put('/:roomId/end', endMeeting);
router.put('/:roomId/notes', saveAiNotes);
router.post('/:roomId/chat', saveChatMessage);

export default router;