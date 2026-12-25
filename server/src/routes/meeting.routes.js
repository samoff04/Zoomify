import express from 'express';
import {
  createMeeting,
  getMeeting,
  getUserMeetings,
  endMeeting,
  saveAiNotes,
  saveActionItems,
  toggleActionItem,
  getOpenActionItems,
  getMeetingDetails,
  getCalendarMeetings,
  updateMeeting,
  deleteMeeting,
} from '../controllers/meeting.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.get('/actions/open', protect, getOpenActionItems);
router.get('/calendar', protect, getCalendarMeetings);
router.get('/:roomId', getMeeting);

router.use(protect);

router.post('/', createMeeting);
router.get('/', getUserMeetings);
router.put('/:roomId/end', endMeeting);
router.patch('/:roomId', updateMeeting);
router.delete('/:roomId', deleteMeeting);
router.put('/:roomId/notes', saveAiNotes);
router.get('/:roomId/details', getMeetingDetails);
router.put('/:roomId/actions', saveActionItems);
router.patch('/:roomId/actions/:itemId', toggleActionItem);

export default router;