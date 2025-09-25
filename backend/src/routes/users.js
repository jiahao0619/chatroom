import express from 'express';
import {
  getUsers,
  getUser,
  searchUsers,
  getOnlineUsers,
  getUserStats,
  createDirectMessage,
} from '../controllers/userController.js';
import { authenticate } from '../middleware/auth.js';
import {
  validateUserId,
  validatePagination,
  validateSearchQuery,
} from '../middleware/validation.js';

const router = express.Router();

router.use(authenticate);

router.get('/', validatePagination, getUsers);
router.get('/search', validateSearchQuery, searchUsers);
router.get('/online', getOnlineUsers);
router.get('/:userId', validateUserId, getUser);
router.get('/:userId/stats', validateUserId, getUserStats);
router.post('/:userId/dm', validateUserId, createDirectMessage);

export default router;