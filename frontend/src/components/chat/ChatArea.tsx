import React from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import { useChat } from '../../hooks/useChat';

import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import TypingIndicator from './TypingIndicator';

const ChatArea: React.FC = () => {
  const { currentRoom } = useSelector((state: RootState) => state.chat);
  const { typingUsers } = useChat();

  if (!currentRoom) {
    return null;
  }

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-dark-800 border-r border-gray-200 dark:border-dark-700">
      <ChatHeader room={currentRoom} />

      <div className="flex-1 overflow-hidden flex flex-col">
        <MessageList />

        {typingUsers.length > 0 && (
          <div className="px-4 py-2 border-t border-gray-200 dark:border-dark-700">
            <TypingIndicator users={typingUsers} />
          </div>
        )}

        <MessageInput />
      </div>
    </div>
  );
};

export default ChatArea;