export interface User {
  id: string;
  username: string;
  email: string;
  avatar?: string;
  status: 'online' | 'offline' | 'away';
  lastSeen: Date;
  createdAt: Date;
}

export interface Message {
  id: string;
  content: string;
  userId: string;
  user?: User;
  roomId: string;
  type: 'text' | 'image' | 'file';
  timestamp: Date;
  edited?: boolean;
  editedAt?: Date;
}

export interface Room {
  id: string;
  name: string;
  type: 'private' | 'group';
  description?: string;
  avatar?: string;
  members: User[];
  createdBy: string;
  createdAt: Date;
  lastMessage?: Message;
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  avatar?: string;
  token: string;
  refreshToken: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface ChatState {
  user: AuthUser | null;
  currentRoom: Room | null;
  rooms: Room[];
  messages: Message[];
  onlineUsers: User[];
  isConnected: boolean;
  theme: 'light' | 'dark';
}

export interface SocketEvents {
  'user:connect': (user: User) => void;
  'user:disconnect': (userId: string) => void;
  'message:send': (message: Omit<Message, 'id' | 'timestamp'>) => void;
  'message:receive': (message: Message) => void;
  'room:join': (roomId: string) => void;
  'room:leave': (roomId: string) => void;
  'room:create': (room: Omit<Room, 'id' | 'createdAt'>) => void;
  'typing:start': (data: { userId: string; roomId: string }) => void;
  'typing:stop': (data: { userId: string; roomId: string }) => void;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}