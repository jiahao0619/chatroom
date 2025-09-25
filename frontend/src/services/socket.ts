import { io, Socket } from 'socket.io-client';
import { store } from '../store';
import {
  setConnected,
  addMessage,
  addOnlineUser,
  removeOnlineUser,
  setTyping,
  addRoom,
  updateRoom
} from '../store/chatSlice';
import { Message, User, Room } from '../types';
import toast from 'react-hot-toast';

class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  connect(token: string) {
    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

    this.socket = io(SOCKET_URL, {
      auth: {
        token,
      },
      transports: ['websocket', 'polling'],
    });

    this.setupEventListeners();
  }

  private setupEventListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket?.id);
      store.dispatch(setConnected(true));
      this.reconnectAttempts = 0;
      toast.success('Connected to chat server');
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      store.dispatch(setConnected(false));
      toast.error('Disconnected from chat server');
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      store.dispatch(setConnected(false));

      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        toast.error(`Connection failed. Retrying... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      } else {
        toast.error('Failed to connect to chat server');
      }
    });

    this.socket.on('message:receive', (message: Message) => {
      store.dispatch(addMessage(message));

      const state = store.getState();
      const currentUserId = state.auth.user?.id;

      if (message.userId !== currentUserId) {
        const audio = new Audio('/notification.mp3');
        audio.play().catch(console.error);

        if (state.chat.currentRoom?.id !== message.roomId) {
          toast(`${message.user?.username || 'Someone'}: ${message.content}`, {
            icon: '💬',
            duration: 3000,
          });
        }
      }
    });

    this.socket.on('user:online', (user: User) => {
      store.dispatch(addOnlineUser(user));
      toast(`${user.username} joined the chat`, {
        icon: '👋',
        duration: 2000,
      });
    });

    this.socket.on('user:offline', (userId: string) => {
      store.dispatch(removeOnlineUser(userId));
    });

    this.socket.on('typing:start', ({ userId, roomId }: { userId: string; roomId: string }) => {
      const state = store.getState();
      if (state.chat.currentRoom?.id === roomId && userId !== state.auth.user?.id) {
        store.dispatch(setTyping({ userId, isTyping: true }));
      }
    });

    this.socket.on('typing:stop', ({ userId }: { userId: string }) => {
      store.dispatch(setTyping({ userId, isTyping: false }));
    });

    this.socket.on('room:created', (room: Room) => {
      store.dispatch(addRoom(room));
      toast.success(`Room "${room.name}" created`);
    });

    this.socket.on('room:updated', (room: Room) => {
      store.dispatch(updateRoom(room));
    });

    this.socket.on('error', (error: { message: string }) => {
      console.error('Socket error:', error);
      toast.error(error.message || 'An error occurred');
    });
  }

  joinRoom(roomId: string) {
    if (this.socket) {
      this.socket.emit('room:join', roomId);
    }
  }

  leaveRoom(roomId: string) {
    if (this.socket) {
      this.socket.emit('room:leave', roomId);
    }
  }

  sendMessage(message: { content: string; roomId: string; type?: string }) {
    if (this.socket) {
      this.socket.emit('message:send', message);
    }
  }

  startTyping(roomId: string) {
    if (this.socket) {
      this.socket.emit('typing:start', { roomId });
    }
  }

  stopTyping(roomId: string) {
    if (this.socket) {
      this.socket.emit('typing:stop', { roomId });
    }
  }

  createRoom(room: { name: string; type: 'private' | 'group'; members?: string[] }) {
    if (this.socket) {
      this.socket.emit('room:create', room);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      store.dispatch(setConnected(false));
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  getSocket(): Socket | null {
    return this.socket;
  }
}

export const socketService = new SocketService();
export default socketService;