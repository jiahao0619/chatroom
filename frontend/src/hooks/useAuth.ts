import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { RootState } from '../store';
import { loginStart, loginSuccess, loginFailure, logout } from '../store/authSlice';
import { clearChat } from '../store/chatSlice';
import { authAPI } from '../services/api';
import socketService from '../services/socket';
import { LoginRequest, RegisterRequest } from '../types';
import toast from 'react-hot-toast';

export const useAuth = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, isLoading, error, isAuthenticated } = useSelector(
    (state: RootState) => state.auth
  );

  const login = async (credentials: LoginRequest) => {
    try {
      dispatch(loginStart());
      const response = await authAPI.login(credentials);

      if (response.data.success && response.data.data) {
        const userData = response.data.data;

        localStorage.setItem('token', userData.token);
        localStorage.setItem('refreshToken', userData.refreshToken);

        dispatch(loginSuccess(userData));

        socketService.connect(userData.token);

        toast.success('Login successful!');
        navigate('/chat');
      } else {
        throw new Error(response.data.message || 'Login failed');
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Login failed';
      dispatch(loginFailure(errorMessage));
      toast.error(errorMessage);
    }
  };

  const register = async (userData: RegisterRequest) => {
    try {
      dispatch(loginStart());
      const response = await authAPI.register(userData);

      if (response.data.success && response.data.data) {
        const userResponse = response.data.data;

        localStorage.setItem('token', userResponse.token);
        localStorage.setItem('refreshToken', userResponse.refreshToken);

        dispatch(loginSuccess(userResponse));

        socketService.connect(userResponse.token);

        toast.success('Registration successful!');
        navigate('/chat');
      } else {
        throw new Error(response.data.message || 'Registration failed');
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Registration failed';
      dispatch(loginFailure(errorMessage));
      toast.error(errorMessage);
    }
  };

  const logoutUser = async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      console.error('Logout API error:', error);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');

      socketService.disconnect();

      dispatch(logout());
      dispatch(clearChat());

      toast.success('Logged out successfully');
      navigate('/login');
    }
  };

  const initializeAuth = async () => {
    const token = localStorage.getItem('token');
    const refreshToken = localStorage.getItem('refreshToken');

    if (token && refreshToken) {
      try {
        const response = await authAPI.getCurrentUser();
        if (response.data.success && response.data.data) {
          dispatch(loginSuccess({
            ...response.data.data,
            token,
            refreshToken,
          }));

          socketService.connect(token);
        } else {
          throw new Error('Invalid user data');
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        dispatch(logout());
      }
    }
  };

  return {
    user,
    isLoading,
    error,
    isAuthenticated,
    login,
    register,
    logout: logoutUser,
    initializeAuth,
  };
};