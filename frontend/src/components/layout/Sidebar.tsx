import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../store';
import { toggleSidebar, toggleTheme, toggleSettings } from '../../store/uiSlice';
import { useAuth } from '../../hooks/useAuth';
import { useChat } from '../../hooks/useChat';

import {
  ChatBubbleLeftIcon,
  UsersIcon,
  Cog6ToothIcon,
  PlusIcon,
  SunIcon,
  MoonIcon,
  ArrowRightOnRectangleIcon,
  XMarkIcon,
  Bars3Icon,
} from '@heroicons/react/24/outline';

import RoomList from '../chat/RoomList';
import CreateRoomModal from '../chat/CreateRoomModal';
import UserProfile from '../ui/UserProfile';

const Sidebar: React.FC = () => {
  const dispatch = useDispatch();
  const { user, logout } = useAuth();
  const { rooms } = useChat();
  const { theme, sidebarOpen, isMobile } = useSelector((state: RootState) => state.ui);

  const [showCreateModal, setShowCreateModal] = useState(false);

  const handleLogout = () => {
    logout();
  };

  const toggleSidebarHandler = () => {
    dispatch(toggleSidebar());
  };

  const handleThemeToggle = () => {
    dispatch(toggleTheme());
  };

  if (isMobile && !sidebarOpen) {
    return (
      <button
        onClick={toggleSidebarHandler}
        className="fixed top-4 left-4 z-50 p-2 bg-white dark:bg-dark-800 rounded-lg shadow-lg border border-gray-200 dark:border-dark-600"
      >
        <Bars3Icon className="w-6 h-6 text-gray-600 dark:text-gray-400" />
      </button>
    );
  }

  return (
    <>
      <div className={`
        ${isMobile ? 'fixed inset-y-0 left-0 z-40' : 'relative'}
        w-80 bg-white dark:bg-dark-800 border-r border-gray-200 dark:border-dark-700 flex flex-col
        ${isMobile && !sidebarOpen ? 'transform -translate-x-full' : ''}
        transition-transform duration-300 ease-in-out
      `}>
        <div className="p-4 border-b border-gray-200 dark:border-dark-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <ChatBubbleLeftIcon className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                聊天室
              </h1>
            </div>
            {isMobile && (
              <button
                onClick={toggleSidebarHandler}
                className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                房间列表 ({rooms.length})
              </h2>
              <button
                onClick={() => setShowCreateModal(true)}
                className="p-1 text-primary-600 hover:text-primary-700 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded"
                title="创建新房间"
              >
                <PlusIcon className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto scrollbar-hide px-2">
            <RoomList />
          </div>
        </div>

        <div className="p-4 border-t border-gray-200 dark:border-dark-700 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              主题模式
            </span>
            <button
              onClick={handleThemeToggle}
              className="p-2 rounded-lg bg-gray-100 dark:bg-dark-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-dark-600 transition-colors"
            >
              {theme === 'light' ? (
                <MoonIcon className="w-4 h-4" />
              ) : (
                <SunIcon className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <UserProfile user={user} />
            <div className="flex space-x-1">
              <button
                onClick={() => dispatch(toggleSettings())}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-dark-700 rounded"
                title="设置"
              >
                <Cog6ToothIcon className="w-4 h-4" />
              </button>
              <button
                onClick={handleLogout}
                className="p-2 text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 hover:bg-gray-100 dark:hover:bg-dark-700 rounded"
                title="退出登录"
              >
                <ArrowRightOnRectangleIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30"
          onClick={toggleSidebarHandler}
        />
      )}

      <CreateRoomModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />
    </>
  );
};

export default Sidebar;