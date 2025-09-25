import { User, RoomMember } from '../models/index.js';
import { Op } from 'sequelize';

export const getUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { count, rows: users } = await User.findAndCountAll({
      attributes: ['id', 'username', 'avatar', 'status', 'lastSeen', 'createdAt'],
      order: [['username', 'ASC']],
      limit: parseInt(limit),
      offset: offset
    });

    const totalPages = Math.ceil(count / parseInt(limit));

    res.json({
      success: true,
      data: {
        users,
        totalPages,
        currentPage: parseInt(page),
        totalUsers: count
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
};

export const getUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findByPk(userId, {
      attributes: ['id', 'username', 'avatar', 'status', 'lastSeen', 'createdAt']
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user'
    });
  }
};

export const searchUsers = async (req, res) => {
  try {
    const { q: query } = req.query;
    const { limit = 10 } = req.query;

    if (!query || query.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Search query must be at least 2 characters long'
      });
    }

    const users = await User.findAll({
      where: {
        [Op.or]: [
          { username: { [Op.iLike]: `%${query.trim()}%` } },
          { email: { [Op.iLike]: `%${query.trim()}%` } }
        ],
        id: { [Op.ne]: req.user.id }
      },
      attributes: ['id', 'username', 'avatar', 'status', 'lastSeen'],
      order: [['username', 'ASC']],
      limit: parseInt(limit)
    });

    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search users'
    });
  }
};

export const getOnlineUsers = async (req, res) => {
  try {
    const onlineUsers = await User.findAll({
      where: {
        status: 'online',
        id: { [Op.ne]: req.user.id }
      },
      attributes: ['id', 'username', 'avatar', 'status', 'lastSeen'],
      order: [['username', 'ASC']]
    });

    res.json({
      success: true,
      data: onlineUsers
    });
  } catch (error) {
    console.error('Get online users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch online users'
    });
  }
};

export const getUserStats = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findByPk(userId, {
      attributes: ['id', 'username', 'avatar', 'createdAt']
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const roomCount = await RoomMember.count({
      where: { userId: userId, isActive: true }
    });

    const messageCount = await user.countMessages();

    res.json({
      success: true,
      data: {
        user,
        stats: {
          roomsJoined: roomCount,
          messagesSent: messageCount,
          memberSince: user.createdAt
        }
      }
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user stats'
    });
  }
};

export const createDirectMessage = async (req, res) => {
  try {
    const { userId } = req.params;

    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot create DM with yourself'
      });
    }

    const targetUser = await User.findByPk(userId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const existingRoom = await RoomMember.findAll({
      where: { userId: { [Op.in]: [req.user.id, userId] } },
      include: [{
        model: Room,
        as: 'room',
        where: { type: 'private' }
      }],
      group: ['roomId'],
      having: sequelize.fn('COUNT', sequelize.col('userId'), '=', 2)
    });

    if (existingRoom.length > 0) {
      return res.json({
        success: true,
        data: existingRoom[0].room,
        message: 'Direct message room already exists'
      });
    }

    const room = await Room.create({
      name: `${req.user.username}, ${targetUser.username}`,
      type: 'private',
      createdBy: req.user.id
    });

    await RoomMember.bulkCreate([
      { userId: req.user.id, roomId: room.id, role: 'admin' },
      { userId: userId, roomId: room.id, role: 'member' }
    ]);

    const roomWithMembers = await Room.findByPk(room.id, {
      include: [{
        model: User,
        as: 'members',
        attributes: ['id', 'username', 'avatar', 'status'],
        through: { where: { isActive: true } }
      }]
    });

    res.status(201).json({
      success: true,
      data: roomWithMembers,
      message: 'Direct message room created'
    });
  } catch (error) {
    console.error('Create DM error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create direct message'
    });
  }
};