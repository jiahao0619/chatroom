import { Server } from 'socket.io';
import { verifyToken } from '../utils/jwt.js';
import { User, Room, Message, RoomMember } from '../models/index.js';

class SocketHandler {
  constructor(server) {
    this.io = new Server(server, {
      cors: {
        origin: process.env.CLIENT_URL || "http://localhost:3000",
        methods: ["GET", "POST"],
        credentials: true,
      },
      transports: ['websocket', 'polling'],
    });

    this.connectedUsers = new Map();
    this.userRooms = new Map();
    this.typingUsers = new Map();

    this.setupMiddleware();
    this.setupEventHandlers();
  }

  setupMiddleware() {
    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token;

        if (!token) {
          return next(new Error('Authentication error: Token required'));
        }

        const decoded = verifyToken(token);
        const user = await User.findByPk(decoded.id);

        if (!user) {
          return next(new Error('Authentication error: User not found'));
        }

        socket.userId = user.id;
        socket.user = user;

        next();
      } catch (error) {
        console.error('Socket authentication error:', error);
        next(new Error('Authentication error'));
      }
    });
  }

  setupEventHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`User ${socket.user.username} connected:`, socket.id);
      this.handleConnection(socket);

      socket.on('room:join', (roomId) => this.handleJoinRoom(socket, roomId));
      socket.on('room:leave', (roomId) => this.handleLeaveRoom(socket, roomId));
      socket.on('room:create', (roomData) => this.handleCreateRoom(socket, roomData));

      socket.on('message:send', (messageData) => this.handleSendMessage(socket, messageData));
      socket.on('message:edit', (data) => this.handleEditMessage(socket, data));
      socket.on('message:delete', (messageId) => this.handleDeleteMessage(socket, messageId));

      socket.on('typing:start', (data) => this.handleTypingStart(socket, data));
      socket.on('typing:stop', (data) => this.handleTypingStop(socket, data));

      socket.on('user:status', (status) => this.handleUserStatus(socket, status));

      socket.on('disconnect', () => this.handleDisconnection(socket));

      socket.on('error', (error) => {
        console.error(`Socket error for user ${socket.user.username}:`, error);
      });
    });
  }

  async handleConnection(socket) {
    try {
      await socket.user.update({
        status: 'online',
        lastSeen: new Date(),
      });

      this.connectedUsers.set(socket.userId, {
        socketId: socket.id,
        user: socket.user,
        socket: socket,
      });

      const userRooms = await this.getUserRooms(socket.userId);
      this.userRooms.set(socket.userId, userRooms);

      for (const room of userRooms) {
        socket.join(room.id);
        socket.to(room.id).emit('user:online', socket.user);
      }

      socket.emit('connection:success', {
        user: socket.user,
        rooms: userRooms,
      });

      this.broadcastOnlineUsers();
    } catch (error) {
      console.error('Connection handling error:', error);
      socket.emit('error', { message: 'Connection setup failed' });
    }
  }

  async handleJoinRoom(socket, roomId) {
    try {
      const room = await Room.findByPk(roomId, {
        include: [
          { model: User, as: 'members' },
          { model: Message, as: 'messages', limit: 50, order: [['createdAt', 'DESC']] }
        ]
      });

      if (!room) {
        return socket.emit('error', { message: 'Room not found' });
      }

      const membership = await RoomMember.findOne({
        where: { userId: socket.userId, roomId: roomId }
      });

      if (!membership && room.type === 'private') {
        return socket.emit('error', { message: 'Access denied to private room' });
      }

      socket.join(roomId);

      const userRooms = this.userRooms.get(socket.userId) || [];
      if (!userRooms.find(r => r.id === roomId)) {
        userRooms.push(room);
        this.userRooms.set(socket.userId, userRooms);
      }

      if (!membership) {
        await RoomMember.create({
          userId: socket.userId,
          roomId: roomId,
          role: 'member'
        });
      } else {
        await membership.update({ lastReadAt: new Date() });
      }

      socket.to(roomId).emit('user:joined', {
        user: socket.user,
        room: room
      });

      socket.emit('room:joined', {
        room: room,
        messages: room.messages
      });
    } catch (error) {
      console.error('Join room error:', error);
      socket.emit('error', { message: 'Failed to join room' });
    }
  }

  async handleLeaveRoom(socket, roomId) {
    try {
      socket.leave(roomId);

      const userRooms = this.userRooms.get(socket.userId) || [];
      const updatedRooms = userRooms.filter(r => r.id !== roomId);
      this.userRooms.set(socket.userId, updatedRooms);

      const membership = await RoomMember.findOne({
        where: { userId: socket.userId, roomId: roomId }
      });

      if (membership) {
        await membership.update({
          isActive: false,
          leftAt: new Date()
        });
      }

      socket.to(roomId).emit('user:left', {
        user: socket.user,
        roomId: roomId
      });

      socket.emit('room:left', { roomId });
    } catch (error) {
      console.error('Leave room error:', error);
      socket.emit('error', { message: 'Failed to leave room' });
    }
  }

  async handleCreateRoom(socket, roomData) {
    try {
      const room = await Room.create({
        ...roomData,
        createdBy: socket.userId
      });

      await RoomMember.create({
        userId: socket.userId,
        roomId: room.id,
        role: 'admin'
      });

      if (roomData.members && roomData.members.length > 0) {
        const memberships = roomData.members.map(memberId => ({
          userId: memberId,
          roomId: room.id,
          role: 'member'
        }));

        await RoomMember.bulkCreate(memberships);
      }

      socket.join(room.id);

      const userRooms = this.userRooms.get(socket.userId) || [];
      userRooms.push(room);
      this.userRooms.set(socket.userId, userRooms);

      socket.emit('room:created', room);

      if (roomData.members) {
        roomData.members.forEach(memberId => {
          const memberSocket = this.connectedUsers.get(memberId);
          if (memberSocket) {
            memberSocket.socket.join(room.id);
            memberSocket.socket.emit('room:invitation', room);
          }
        });
      }
    } catch (error) {
      console.error('Create room error:', error);
      socket.emit('error', { message: 'Failed to create room' });
    }
  }

  async handleSendMessage(socket, messageData) {
    try {
      const { content, roomId, type = 'text', replyTo } = messageData;

      const membership = await RoomMember.findOne({
        where: { userId: socket.userId, roomId: roomId, isActive: true }
      });

      if (!membership) {
        return socket.emit('error', { message: 'Not a member of this room' });
      }

      const message = await Message.create({
        content,
        type,
        userId: socket.userId,
        roomId: roomId,
        replyTo
      });

      const messageWithUser = await Message.findByPk(message.id, {
        include: [
          { model: User, as: 'user', attributes: ['id', 'username', 'avatar'] },
          { model: Message, as: 'parentMessage', include: [{ model: User, as: 'user', attributes: ['username'] }] }
        ]
      });

      this.io.to(roomId).emit('message:receive', messageWithUser);

      await Room.update(
        { updatedAt: new Date() },
        { where: { id: roomId } }
      );

    } catch (error) {
      console.error('Send message error:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  }

  async handleEditMessage(socket, { messageId, content }) {
    try {
      const message = await Message.findOne({
        where: { id: messageId, userId: socket.userId }
      });

      if (!message) {
        return socket.emit('error', { message: 'Message not found or access denied' });
      }

      await message.update({
        content,
        edited: true,
        editedAt: new Date()
      });

      const updatedMessage = await Message.findByPk(messageId, {
        include: [{ model: User, as: 'user', attributes: ['id', 'username', 'avatar'] }]
      });

      this.io.to(message.roomId).emit('message:updated', updatedMessage);
    } catch (error) {
      console.error('Edit message error:', error);
      socket.emit('error', { message: 'Failed to edit message' });
    }
  }

  async handleDeleteMessage(socket, messageId) {
    try {
      const message = await Message.findOne({
        where: { id: messageId, userId: socket.userId }
      });

      if (!message) {
        return socket.emit('error', { message: 'Message not found or access denied' });
      }

      await message.destroy();
      this.io.to(message.roomId).emit('message:deleted', { messageId });
    } catch (error) {
      console.error('Delete message error:', error);
      socket.emit('error', { message: 'Failed to delete message' });
    }
  }

  handleTypingStart(socket, { roomId }) {
    const typingKey = `${roomId}:${socket.userId}`;

    if (!this.typingUsers.has(typingKey)) {
      this.typingUsers.set(typingKey, setTimeout(() => {
        this.typingUsers.delete(typingKey);
        socket.to(roomId).emit('typing:stop', { userId: socket.userId, roomId });
      }, 3000));

      socket.to(roomId).emit('typing:start', { userId: socket.userId, roomId });
    }
  }

  handleTypingStop(socket, { roomId }) {
    const typingKey = `${roomId}:${socket.userId}`;
    const timeout = this.typingUsers.get(typingKey);

    if (timeout) {
      clearTimeout(timeout);
      this.typingUsers.delete(typingKey);
      socket.to(roomId).emit('typing:stop', { userId: socket.userId, roomId });
    }
  }

  async handleUserStatus(socket, status) {
    try {
      await socket.user.update({ status });
      socket.user.status = status;

      const userRooms = this.userRooms.get(socket.userId) || [];
      userRooms.forEach(room => {
        socket.to(room.id).emit('user:status', {
          userId: socket.userId,
          status
        });
      });
    } catch (error) {
      console.error('Status update error:', error);
    }
  }

  async handleDisconnection(socket) {
    try {
      console.log(`User ${socket.user.username} disconnected:`, socket.id);

      await socket.user.update({
        status: 'offline',
        lastSeen: new Date(),
      });

      const userRooms = this.userRooms.get(socket.userId) || [];
      userRooms.forEach(room => {
        socket.to(room.id).emit('user:offline', socket.user);
      });

      this.connectedUsers.delete(socket.userId);
      this.userRooms.delete(socket.userId);

      this.typingUsers.forEach((timeout, key) => {
        if (key.endsWith(`:${socket.userId}`)) {
          clearTimeout(timeout);
          this.typingUsers.delete(key);
        }
      });

      this.broadcastOnlineUsers();
    } catch (error) {
      console.error('Disconnection handling error:', error);
    }
  }

  async getUserRooms(userId) {
    const memberships = await RoomMember.findAll({
      where: { userId, isActive: true },
      include: [{
        model: Room,
        as: 'room',
        include: [
          { model: User, as: 'members', attributes: ['id', 'username', 'avatar', 'status'] },
          { model: Message, as: 'messages', limit: 1, order: [['createdAt', 'DESC']] }
        ]
      }]
    });

    return memberships.map(m => m.room);
  }

  broadcastOnlineUsers() {
    const onlineUsers = Array.from(this.connectedUsers.values()).map(conn => conn.user);
    this.io.emit('users:online', onlineUsers);
  }

  getConnectedUsersCount() {
    return this.connectedUsers.size;
  }
}

export default SocketHandler;