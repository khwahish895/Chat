import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ChatShell } from './components/layout/ChatShell';
import { ChatList } from './components/chat/ChatList';
import { ChatWindow } from './components/chat/ChatWindow';
import { Login } from './components/auth/Login';
import { MessageSquare, Loader2, Search } from 'lucide-react';
import { motion } from 'motion/react';

const ChatApp = () => {
  const { user, loading } = useAuth();
  const [selectedChatId, setSelectedChatId] = useState<string | undefined>();

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#F5F5F7]">
        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-6"
        >
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-2xl shadow-blue-500/30 animate-pulse">
            <MessageSquare className="text-white w-8 h-8" />
          </div>
          <div className="flex items-center gap-3 text-[#8E8E93] font-bold text-xs uppercase tracking-[0.2em]">
            <Loader2 className="w-4 h-4 animate-spin" />
            Initializing Nexus
          </div>
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <ChatShell 
      sidebar={
        <ChatList 
          onSelectChat={setSelectedChatId} 
          selectedChatId={selectedChatId} 
        />
      }
    >
      {selectedChatId ? (
        <ChatWindow chatId={selectedChatId} />
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-12 bg-[#F5F5F7]/30">
          <div className="w-24 h-24 bg-white rounded-[2rem] flex items-center justify-center shadow-xl mb-8">
            <Search className="w-10 h-10 text-gray-300" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight mb-2">Select a Conversation</h2>
          <p className="text-[#8E8E93] max-w-xs mx-auto">
            Choose a contact from the sidebar to start a secure, real-time sync with Nexus nodes.
          </p>
          <button className="mt-8 px-6 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all active:scale-95 shadow-lg shadow-blue-500/20">
            Start New Conversation
          </button>
        </div>
      )}
    </ChatShell>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <ChatApp />
    </AuthProvider>
  );
}
