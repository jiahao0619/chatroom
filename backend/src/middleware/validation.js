import { body, validationResult, param, query } from 'express-validator';

export const validateRequest = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(error => ({
      field: error.path,
      message: error.msg,
      value: error.value,
    }));

    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: formattedErrors,
    });
  }

  next();
};

export const validateRegister = [
  body('username')
    .isLength({ min: 3, max: 50 })
    .withMessage('Username must be between 3 and 50 characters')
    .matches(/^[a-zA-Z0-9_-]+$/)
    .withMessage('Username can only contain letters, numbers, underscores, and hyphens'),

  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number'),

  validateRequest,
];

export const validateLogin = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required'),

  validateRequest,
];

export const validateUpdateProfile = [
  body('username')
    .optional()
    .isLength({ min: 3, max: 50 })
    .withMessage('Username must be between 3 and 50 characters')
    .matches(/^[a-zA-Z0-9_-]+$/)
    .withMessage('Username can only contain letters, numbers, underscores, and hyphens'),

  body('email')
    .optional()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  validateRequest,
];

export const validateCreateRoom = [
  body('name')
    .isLength({ min: 1, max: 100 })
    .withMessage('Room name must be between 1 and 100 characters')
    .trim(),

  body('type')
    .isIn(['private', 'group'])
    .withMessage('Room type must be either private or group'),

  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters')
    .trim(),

  body('members')
    .optional()
    .isArray()
    .withMessage('Members must be an array'),

  body('members.*')
    .optional()
    .isUUID()
    .withMessage('Each member ID must be a valid UUID'),

  validateRequest,
];

export const validateSendMessage = [
  body('content')
    .isLength({ min: 1, max: 10000 })
    .withMessage('Message content must be between 1 and 10000 characters')
    .trim(),

  body('roomId')
    .isUUID()
    .withMessage('Room ID must be a valid UUID'),

  body('type')
    .optional()
    .isIn(['text', 'image', 'file'])
    .withMessage('Message type must be text, image, or file'),

  body('replyTo')
    .optional()
    .isUUID()
    .withMessage('Reply to message ID must be a valid UUID'),

  validateRequest,
];

export const validateRoomId = [
  param('roomId')
    .isUUID()
    .withMessage('Room ID must be a valid UUID'),

  validateRequest,
];

export const validateMessageId = [
  param('messageId')
    .isUUID()
    .withMessage('Message ID must be a valid UUID'),

  validateRequest,
];

export const validateUserId = [
  param('userId')
    .isUUID()
    .withMessage('User ID must be a valid UUID'),

  validateRequest,
];

export const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),

  validateRequest,
];

export const validateSearchQuery = [
  query('q')
    .isLength({ min: 1, max: 100 })
    .withMessage('Search query must be between 1 and 100 characters')
    .trim(),

  validateRequest,
];