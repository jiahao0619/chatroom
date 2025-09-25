import express from 'express';
import multer from 'multer';
import { uploadToCloudinary } from '../config/cloudinary.js';
import {
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  uploadFile,
} from '../controllers/messageController.js';
import { authenticate } from '../middleware/auth.js';
import {
  validateSendMessage,
  validateMessageId,
  validateRoomId,
  validatePagination,
} from '../middleware/validation.js';

const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'application/pdf',
      'text/plain',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('File type not supported'), false);
    }
  },
});

const handleCloudinaryUpload = async (req, res, next) => {
  if (!req.file) return next();

  try {
    const result = await uploadToCloudinary(req.file.buffer, {
      resource_type: 'auto',
      folder: 'chatroom/files',
    });

    req.file.secure_url = result.secure_url;
    req.file.public_id = result.public_id;
    req.file.originalname = req.file.originalname;
    req.file.size = req.file.size;
    next();
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'File upload failed',
      error: error.message,
    });
  }
};

router.use(authenticate);

router.get('/:roomId', validateRoomId, validatePagination, getMessages);
router.post('/', validateSendMessage, sendMessage);
router.put('/:messageId', validateMessageId, editMessage);
router.delete('/:messageId', validateMessageId, deleteMessage);
router.post(
  '/upload',
  upload.single('file'),
  handleCloudinaryUpload,
  uploadFile
);

export default router;