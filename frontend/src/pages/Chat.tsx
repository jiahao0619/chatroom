import React, { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { useChat } from '../hooks/useChat';

import Sidebar from '../components/layout/Sidebar';
import ChatArea from '../components/chat/ChatArea';
import UserList from '../components/chat/UserList';

const Chat: React.FC = () => {
  const { isMobile, sidebarOpen, showUserList } = useSelector((state: RootState) => state.ui);
  const { currentRoom, isConnected } = useChat();

  const { loadRooms } = useChat();

  useEffect(() => {
    loadRooms();
  }, []);

  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">正在连接聊天服务器...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-gray-50 dark:bg-dark-900">
      <Sidebar />

      <div className="flex-1 flex">
        {currentRoom ? (
          <>
            <ChatArea />
            {(!isMobile || showUserList) && <UserList />}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center max-w-md">
              <div className="w-24 h-24 mx-auto mb-6 bg-primary-100 dark:bg-primary-900/20 rounded-full flex items-center justify-center">
                <svg className="w-12 h-12 text-primary-600 dark:text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                欢迎来到聊天室
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                选择一个房间开始聊天，或者创建一个新的房间邀请朋友加入
              </p>
              <div className="space-y-3">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  💬 加入群组聊天
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  👥 创建私人对话
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  🌟 享受实时通讯体验
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;