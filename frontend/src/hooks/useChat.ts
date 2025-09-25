import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../store';
import {
  setCurrentRoom,
  setRooms,
  setMessages,
  addMessage,
  addRoom,
  setOnlineUsers,
} from '../store/chatSlice';
import { roomAPI, messageAPI } from '../services/api';
import socketService from '../services/socket';
import { Room, Message } from '../types';
import toast from 'react-hot-toast';

export const useChat = () => {
  const dispatch = useDispatch();
  const {
    currentRoom,
    rooms,
    messages,
    onlineUsers,
    isConnected,
    isTyping,
    unreadCount,
  } = useSelector((state: RootState) => state.chat);

  const { user } = useSelector((state: RootState) => state.auth);

  const loadRooms = async () => {
    try {
      const response = await roomAPI.getRooms();
      if (response.data.success && response.data.data) {
        dispatch(setRooms(response.data.data));
      }
    } catch (error: any) {
      console.error('Failed to load rooms:', error);
      toast.error('Failed to load rooms');
    }
  };

  const loadMessages = async (roomId: string, page = 1) => {
    try {
      const response = await messageAPI.getMessages(roomId, page);
      if (response.data.success && response.data.data) {
        if (page === 1) {
          dispatch(setMessages(response.data.data.messages));
        } else {
          response.data.data.messages.forEach(message => {
            dispatch(addMessage(message));
          });
        }
      }
    } catch (error: any) {
      console.error('Failed to load messages:', error);
      toast.error('Failed to load messages');
    }
  };

  const joinRoom = async (room: Room) => {
    try {
      if (currentRoom?.id !== room.id) {
        if (currentRoom) {
          socketService.leaveRoom(currentRoom.id);
        }

        dispatch(setCurrentRoom(room));
        socketService.joinRoom(room.id);

        await loadMessages(room.id);
      }
    } catch (error: any) {
      console.error('Failed to join room:', error);
      toast.error('Failed to join room');
    }
  };

  const createRoom = async (roomData: {
    name: string;
    type: 'private' | 'group';
    members?: string[];
  }) => {
    try {
      const response = await roomAPI.createRoom(roomData);
      if (response.data.success && response.data.data) {
        dispatch(addRoom(response.data.data));
        socketService.createRoom(roomData);
        return response.data.data;
      }
    } catch (error: any) {
      console.error('Failed to create room:', error);
      toast.error('Failed to create room');
      throw error;
    }
  };

  const sendMessage = async (content: string, type: 'text' | 'image' | 'file' = 'text') => {
    if (!currentRoom || !user) return;

    try {
      const messageData = {
        content: content.trim(),
        roomId: currentRoom.id,
        type,
      };

      socketService.sendMessage(messageData);

      const response = await messageAPI.sendMessage(messageData);
      if (response.data.success && response.data.data) {
        dispatch(addMessage(response.data.data));
      }
    } catch (error: any) {
      console.error('Failed to send message:', error);
      toast.error('Failed to send message');
    }
  };

  const startTyping = () => {
    if (currentRoom) {
      socketService.startTyping(currentRoom.id);
    }
  };

  const stopTyping = () => {
    if (currentRoom) {
      socketService.stopTyping(currentRoom.id);
    }
  };

  const leaveRoom = async (roomId: string) => {
    try {
      await roomAPI.leaveRoom(roomId);
      socketService.leaveRoom(roomId);

      if (currentRoom?.id === roomId) {
        dispatch(setCurrentRoom(null));
      }

      dispatch(setRooms(rooms.filter(room => room.id !== roomId)));
      toast.success('Left room successfully');
    } catch (error: any) {
      console.error('Failed to leave room:', error);
      toast.error('Failed to leave room');
    }
  };

  const getCurrentRoomMessages = () => {
    return messages.filter(message => message.roomId === currentRoom?.id);
  };

  const getTypingUsers = () => {
    return Object.keys(isTyping).filter(userId => {
      const isTypingInCurrentRoom = isTyping[userId];
      const isNotCurrentUser = userId !== user?.id;
      return isTypingInCurrentRoom && isNotCurrentUser;
    }).map(userId => {
      const typingUser = onlineUsers.find(u => u.id === userId);
      return typingUser?.username || 'Someone';
    });
  };

  return {
    currentRoom,
    rooms,
    messages: getCurrentRoomMessages(),
    onlineUsers,
    isConnected,
    unreadCount,
    typingUsers: getTypingUsers(),
    loadRooms,
    loadMessages,
    joinRoom,
    createRoom,
    sendMessage,
    startTyping,
    stopTyping,
    leaveRoom,
  };
};