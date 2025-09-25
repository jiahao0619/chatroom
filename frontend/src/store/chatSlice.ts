import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Message, Room, User } from '../types';

interface ChatState {
  currentRoom: Room | null;
  rooms: Room[];
  messages: Message[];
  onlineUsers: User[];
  isConnected: boolean;
  isTyping: { [userId: string]: boolean };
  unreadCount: { [roomId: string]: number };
}

const initialState: ChatState = {
  currentRoom: null,
  rooms: [],
  messages: [],
  onlineUsers: [],
  isConnected: false,
  isTyping: {},
  unreadCount: {},
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setConnected: (state, action: PayloadAction<boolean>) => {
      state.isConnected = action.payload;
    },
    setCurrentRoom: (state, action: PayloadAction<Room | null>) => {
      state.currentRoom = action.payload;
      if (action.payload) {
        state.unreadCount[action.payload.id] = 0;
      }
    },
    setRooms: (state, action: PayloadAction<Room[]>) => {
      state.rooms = action.payload;
    },
    addRoom: (state, action: PayloadAction<Room>) => {
      const existingRoom = state.rooms.find(r => r.id === action.payload.id);
      if (!existingRoom) {
        state.rooms.push(action.payload);
      }
    },
    updateRoom: (state, action: PayloadAction<Partial<Room> & { id: string }>) => {
      const roomIndex = state.rooms.findIndex(r => r.id === action.payload.id);
      if (roomIndex !== -1) {
        state.rooms[roomIndex] = { ...state.rooms[roomIndex], ...action.payload };
      }
      if (state.currentRoom?.id === action.payload.id) {
        state.currentRoom = { ...state.currentRoom, ...action.payload };
      }
    },
    setMessages: (state, action: PayloadAction<Message[]>) => {
      state.messages = action.payload;
    },
    addMessage: (state, action: PayloadAction<Message>) => {
      const existingMessage = state.messages.find(m => m.id === action.payload.id);
      if (!existingMessage) {
        state.messages.push(action.payload);

        if (state.currentRoom?.id !== action.payload.roomId) {
          state.unreadCount[action.payload.roomId] =
            (state.unreadCount[action.payload.roomId] || 0) + 1;
        }

        const roomIndex = state.rooms.findIndex(r => r.id === action.payload.roomId);
        if (roomIndex !== -1) {
          state.rooms[roomIndex].lastMessage = action.payload;
        }
      }
    },
    updateMessage: (state, action: PayloadAction<Partial<Message> & { id: string }>) => {
      const messageIndex = state.messages.findIndex(m => m.id === action.payload.id);
      if (messageIndex !== -1) {
        state.messages[messageIndex] = { ...state.messages[messageIndex], ...action.payload };
      }
    },
    setOnlineUsers: (state, action: PayloadAction<User[]>) => {
      state.onlineUsers = action.payload;
    },
    addOnlineUser: (state, action: PayloadAction<User>) => {
      const existingUser = state.onlineUsers.find(u => u.id === action.payload.id);
      if (!existingUser) {
        state.onlineUsers.push(action.payload);
      }
    },
    removeOnlineUser: (state, action: PayloadAction<string>) => {
      state.onlineUsers = state.onlineUsers.filter(u => u.id !== action.payload);
    },
    setTyping: (state, action: PayloadAction<{ userId: string; isTyping: boolean }>) => {
      const { userId, isTyping } = action.payload;
      if (isTyping) {
        state.isTyping[userId] = true;
      } else {
        delete state.isTyping[userId];
      }
    },
    clearMessages: (state) => {
      state.messages = [];
    },
    clearChat: (state) => {
      return initialState;
    },
  },
});

export const {
  setConnected,
  setCurrentRoom,
  setRooms,
  addRoom,
  updateRoom,
  setMessages,
  addMessage,
  updateMessage,
  setOnlineUsers,
  addOnlineUser,
  removeOnlineUser,
  setTyping,
  clearMessages,
  clearChat,
} = chatSlice.actions;

export default chatSlice.reducer;