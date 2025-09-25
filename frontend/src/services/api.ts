import axios, { AxiosResponse } from 'axios';
import { AuthUser, LoginRequest, RegisterRequest, ApiResponse, User, Room, Message } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const response = await api.post('/auth/refresh', {
            refreshToken,
          });
          const { token } = response.data.data;
          localStorage.setItem('token', token);
          error.config.headers.Authorization = `Bearer ${token}`;
          return api.request(error.config);
        } catch (refreshError) {
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          window.location.href = '/login';
        }
      } else {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (data: LoginRequest): Promise<AxiosResponse<ApiResponse<AuthUser>>> =>
    api.post('/auth/login', data),

  register: (data: RegisterRequest): Promise<AxiosResponse<ApiResponse<AuthUser>>> =>
    api.post('/auth/register', data),

  logout: (): Promise<AxiosResponse<ApiResponse>> =>
    api.post('/auth/logout'),

  refreshToken: (refreshToken: string): Promise<AxiosResponse<ApiResponse<{ token: string }>>> =>
    api.post('/auth/refresh', { refreshToken }),

  getCurrentUser: (): Promise<AxiosResponse<ApiResponse<User>>> =>
    api.get('/auth/me'),

  updateProfile: (data: Partial<User>): Promise<AxiosResponse<ApiResponse<User>>> =>
    api.put('/auth/profile', data),

  uploadAvatar: (file: FormData): Promise<AxiosResponse<ApiResponse<{ avatar: string }>>> =>
    api.post('/auth/avatar', file, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

export const roomAPI = {
  getRooms: (): Promise<AxiosResponse<ApiResponse<Room[]>>> =>
    api.get('/rooms'),

  getRoom: (roomId: string): Promise<AxiosResponse<ApiResponse<Room>>> =>
    api.get(`/rooms/${roomId}`),

  createRoom: (data: { name: string; type: 'private' | 'group'; members?: string[] }): Promise<AxiosResponse<ApiResponse<Room>>> =>
    api.post('/rooms', data),

  joinRoom: (roomId: string): Promise<AxiosResponse<ApiResponse>> =>
    api.post(`/rooms/${roomId}/join`),

  leaveRoom: (roomId: string): Promise<AxiosResponse<ApiResponse>> =>
    api.post(`/rooms/${roomId}/leave`),

  updateRoom: (roomId: string, data: Partial<Room>): Promise<AxiosResponse<ApiResponse<Room>>> =>
    api.put(`/rooms/${roomId}`, data),

  deleteRoom: (roomId: string): Promise<AxiosResponse<ApiResponse>> =>
    api.delete(`/rooms/${roomId}`),
};

export const messageAPI = {
  getMessages: (roomId: string, page = 1, limit = 50): Promise<AxiosResponse<ApiResponse<{ messages: Message[]; totalPages: number; currentPage: number }>>> =>
    api.get(`/messages/${roomId}?page=${page}&limit=${limit}`),

  sendMessage: (data: { content: string; roomId: string; type?: 'text' | 'image' | 'file' }): Promise<AxiosResponse<ApiResponse<Message>>> =>
    api.post('/messages', data),

  editMessage: (messageId: string, content: string): Promise<AxiosResponse<ApiResponse<Message>>> =>
    api.put(`/messages/${messageId}`, { content }),

  deleteMessage: (messageId: string): Promise<AxiosResponse<ApiResponse>> =>
    api.delete(`/messages/${messageId}`),

  uploadFile: (file: FormData): Promise<AxiosResponse<ApiResponse<{ url: string; filename: string }>>> =>
    api.post('/messages/upload', file, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

export const userAPI = {
  getUsers: (): Promise<AxiosResponse<ApiResponse<User[]>>> =>
    api.get('/users'),

  getUser: (userId: string): Promise<AxiosResponse<ApiResponse<User>>> =>
    api.get(`/users/${userId}`),

  searchUsers: (query: string): Promise<AxiosResponse<ApiResponse<User[]>>> =>
    api.get(`/users/search?q=${encodeURIComponent(query)}`),
};

export default api;