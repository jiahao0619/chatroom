import { Message, User, RoomMember, Room } from '../models/index.js';

export const getMessages = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const membership = await RoomMember.findOne({
      where: { userId: req.user.id, roomId: roomId, isActive: true }
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to room messages'
      });
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { count, rows: messages } = await Message.findAndCountAll({
      where: { roomId: roomId },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'avatar']
        },
        {
          model: Message,
          as: 'parentMessage',
          include: [{
            model: User,
            as: 'user',
            attributes: ['id', 'username']
          }]
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: offset
    });

    const totalPages = Math.ceil(count / parseInt(limit));

    await membership.update({ lastReadAt: new Date() });

    res.json({
      success: true,
      data: {
        messages: messages.reverse(),
        totalPages,
        currentPage: parseInt(page),
        totalMessages: count
      }
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch messages'
    });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { content, roomId, type = 'text', replyTo } = req.body;

    const membership = await RoomMember.findOne({
      where: { userId: req.user.id, roomId: roomId, isActive: true }
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: 'Not a member of this room'
      });
    }

    const messageData = {
      content: content.trim(),
      type,
      userId: req.user.id,
      roomId: roomId
    };

    if (replyTo) {
      const parentMessage = await Message.findByPk(replyTo);
      if (parentMessage && parentMessage.roomId === roomId) {
        messageData.replyTo = replyTo;
      }
    }

    const message = await Message.create(messageData);

    const messageWithUser = await Message.findByPk(message.id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'avatar']
        },
        {
          model: Message,
          as: 'parentMessage',
          include: [{
            model: User,
            as: 'user',
            attributes: ['id', 'username']
          }]
        }
      ]
    });

    await Room.update(
      { updatedAt: new Date() },
      { where: { id: roomId } }
    );

    res.status(201).json({
      success: true,
      data: messageWithUser
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message'
    });
  }
};

export const editMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;

    const message = await Message.findOne({
      where: { id: messageId, userId: req.user.id },
      include: [{
        model: User,
        as: 'user',
        attributes: ['id', 'username', 'avatar']
      }]
    });

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found or access denied'
      });
    }

    const timeDiff = new Date() - new Date(message.createdAt);
    const maxEditTime = 15 * 60 * 1000;

    if (timeDiff > maxEditTime) {
      return res.status(400).json({
        success: false,
        message: 'Message can only be edited within 15 minutes'
      });
    }

    const updatedMessage = await message.update({
      content: content.trim(),
      edited: true,
      editedAt: new Date()
    });

    res.json({
      success: true,
      data: updatedMessage
    });
  } catch (error) {
    console.error('Edit message error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to edit message'
    });
  }
};

export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findOne({
      where: { id: messageId, userId: req.user.id }
    });

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found or access denied'
      });
    }

    await message.destroy();

    res.json({
      success: true,
      message: 'Message deleted successfully'
    });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete message'
    });
  }
};

export const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    res.json({
      success: true,
      data: {
        url: req.file.secure_url,
        filename: req.file.originalname,
        size: req.file.size,
        type: req.file.mimetype
      }
    });
  } catch (error) {
    console.error('File upload error:', error);
    res.status(500).json({
      success: false,
      message: 'File upload failed'
    });
  }
};