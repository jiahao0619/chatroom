import express from 'express';
import {
  getRooms,
  getRoom,
  createRoom,
  joinRoom,
  leaveRoom,
  updateRoom,
  deleteRoom,
} from '../controllers/roomController.js';
import { authenticate } from '../middleware/auth.js';
import {
  validateCreateRoom,
  validateRoomId,
} from '../middleware/validation.js';

const router = express.Router();

router.use(authenticate);

router.get('/', getRooms);
router.get('/:roomId', validateRoomId, getRoom);
router.post('/', validateCreateRoom, createRoom);
router.post('/:roomId/join', validateRoomId, joinRoom);
router.post('/:roomId/leave', validateRoomId, leaveRoom);
router.put('/:roomId', validateRoomId, updateRoom);
router.delete('/:roomId', validateRoomId, deleteRoom);

export default router;