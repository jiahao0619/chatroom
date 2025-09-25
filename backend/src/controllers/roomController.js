import { Room, User, RoomMember, Message } from '../models/index.js';

export const getRooms = async (req, res) => {
  try {
    const rooms = await Room.findAll({
      include: [
        {
          model: RoomMember,
          as: 'roomMemberships',
          where: { userId: req.user.id, isActive: true },
          include: [{ model: User, as: 'user', attributes: ['id', 'username', 'avatar'] }]
        },
        {
          model: User,
          as: 'members',
          attributes: ['id', 'username', 'avatar', 'status'],
          through: { where: { isActive: true } }
        },
        {
          model: Message,
          as: 'messages',
          limit: 1,
          order: [['createdAt', 'DESC']],
          include: [{ model: User, as: 'user', attributes: ['username'] }]
        }
      ],
      order: [['updatedAt', 'DESC']]
    });

    res.json({
      success: true,
      data: rooms
    });
  } catch (error) {
    console.error('Get rooms error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch rooms'
    });
  }
};

export const getRoom = async (req, res) => {
  try {
    const { roomId } = req.params;

    const room = await Room.findByPk(roomId, {
      include: [
        {
          model: User,
          as: 'members',
          attributes: ['id', 'username', 'avatar', 'status'],
          through: { where: { isActive: true } }
        },
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'username', 'avatar']
        }
      ]
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    const membership = await RoomMember.findOne({
      where: { userId: req.user.id, roomId: roomId, isActive: true }
    });

    if (!membership && room.type === 'private') {
      return res.status(403).json({
        success: false,
        message: 'Access denied to private room'
      });
    }

    res.json({
      success: true,
      data: room
    });
  } catch (error) {
    console.error('Get room error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch room'
    });
  }
};

export const createRoom = async (req, res) => {
  try {
    const { name, type, description, members = [] } = req.body;

    const room = await Room.create({
      name,
      type,
      description,
      createdBy: req.user.id
    });

    await RoomMember.create({
      userId: req.user.id,
      roomId: room.id,
      role: 'admin'
    });

    if (members.length > 0) {
      const memberships = members
        .filter(memberId => memberId !== req.user.id)
        .map(memberId => ({
          userId: memberId,
          roomId: room.id,
          role: 'member'
        }));

      if (memberships.length > 0) {
        await RoomMember.bulkCreate(memberships);
      }
    }

    const roomWithMembers = await Room.findByPk(room.id, {
      include: [
        {
          model: User,
          as: 'members',
          attributes: ['id', 'username', 'avatar', 'status'],
          through: { where: { isActive: true } }
        },
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'username', 'avatar']
        }
      ]
    });

    res.status(201).json({
      success: true,
      data: roomWithMembers
    });
  } catch (error) {
    console.error('Create room error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create room'
    });
  }
};

export const joinRoom = async (req, res) => {
  try {
    const { roomId } = req.params;

    const room = await Room.findByPk(roomId);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    const existingMembership = await RoomMember.findOne({
      where: { userId: req.user.id, roomId: roomId }
    });

    if (existingMembership) {
      if (existingMembership.isActive) {
        return res.status(400).json({
          success: false,
          message: 'Already a member of this room'
        });
      } else {
        await existingMembership.update({
          isActive: true,
          joinedAt: new Date(),
          leftAt: null
        });
      }
    } else {
      await RoomMember.create({
        userId: req.user.id,
        roomId: roomId,
        role: 'member'
      });
    }

    res.json({
      success: true,
      message: 'Successfully joined room'
    });
  } catch (error) {
    console.error('Join room error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to join room'
    });
  }
};

export const leaveRoom = async (req, res) => {
  try {
    const { roomId } = req.params;

    const membership = await RoomMember.findOne({
      where: { userId: req.user.id, roomId: roomId, isActive: true }
    });

    if (!membership) {
      return res.status(404).json({
        success: false,
        message: 'Not a member of this room'
      });
    }

    await membership.update({
      isActive: false,
      leftAt: new Date()
    });

    res.json({
      success: true,
      message: 'Successfully left room'
    });
  } catch (error) {
    console.error('Leave room error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to leave room'
    });
  }
};

export const updateRoom = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { name, description } = req.body;

    const room = await Room.findByPk(roomId);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    const membership = await RoomMember.findOne({
      where: { userId: req.user.id, roomId: roomId, isActive: true }
    });

    if (!membership || !['admin', 'moderator'].includes(membership.role)) {
      return res.status(403).json({
        success: false,
        message: 'Permission denied'
      });
    }

    const updates = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;

    const updatedRoom = await room.update(updates);

    res.json({
      success: true,
      data: updatedRoom
    });
  } catch (error) {
    console.error('Update room error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update room'
    });
  }
};

export const deleteRoom = async (req, res) => {
  try {
    const { roomId } = req.params;

    const room = await Room.findByPk(roomId);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    if (room.createdBy !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only room creator can delete the room'
      });
    }

    await room.destroy();

    res.json({
      success: true,
      message: 'Room deleted successfully'
    });
  } catch (error) {
    console.error('Delete room error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete room'
    });
  }
};