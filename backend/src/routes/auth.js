import express from 'express';
import multer from 'multer';
import { uploadToCloudinary } from '../config/cloudinary.js';
import {
  register,
  login,
  refreshToken,
  logout,
  getCurrentUser,
  updateProfile,
  uploadAvatar,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import {
  validateRegister,
  validateLogin,
  validateUpdateProfile,
} from '../middleware/validation.js';

const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  },
});

const handleCloudinaryUpload = async (req, res, next) => {
  if (!req.file) return next();

  try {
    const result = await uploadToCloudinary(req.file.buffer, {
      resource_type: 'image',
      transformation: [
        { width: 200, height: 200, crop: 'fill', gravity: 'face' },
        { quality: 'auto', format: 'auto' },
      ],
    });

    req.file.secure_url = result.secure_url;
    req.file.public_id = result.public_id;
    next();
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Image upload failed',
      error: error.message,
    });
  }
};

router.post('/register', validateRegister, register);
router.post('/login', validateLogin, login);
router.post('/refresh', refreshToken);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getCurrentUser);
router.put('/profile', authenticate, validateUpdateProfile, updateProfile);
router.post(
  '/avatar',
  authenticate,
  upload.single('avatar'),
  handleCloudinaryUpload,
  uploadAvatar
);

export default router;