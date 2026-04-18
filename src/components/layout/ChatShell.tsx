import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut, MessageSquare, Users, Settings, Search, Plus, Sparkles, Pin } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../../lib/utils';

interface ChatShellProps {
  children: React.ReactNode;
  sidebar: React.ReactNode;
}

export const ChatShell: React.FC<ChatShellProps> = ({ children, sidebar }) => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'chats' | 'groups'>('chats');

  return (
    <div className="flex h-screen bg-bg-app overflow-hidden theme-transition font-sans">
      {/* Sidebar */}
      <aside className="w-[280px] bg-sidebar-bg border-r border-border-color flex flex-col shrink-0">
        <div className="p-6 border-b border-border-color">
          <div className="app-logo flex items-center gap-2 text-accent-primary font-extrabold text-xl tracking-tighter mb-6">
            <div className="bg-accent-primary w-8 h-8 rounded-lg flex items-center justify-center">
              <MessageSquare className="text-white w-5 h-5" />
            </div>
            NEXUS
          </div>
          
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search conversations..."
              className="w-full bg-[#f8fafc] border border-border-color rounded-lg py-2 px-10 text-sm focus:ring-2 focus:ring-accent-primary/20 focus:border-accent-primary outline-none transition-all placeholder:text-text-muted/50"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {sidebar}
        </div>

        {/* Sidebar Footer User Info */}
        <div className="p-4 border-t border-border-color flex items-center justify-between bg-sidebar-bg/50">
          <div className="flex items-center gap-3">
            <img 
              src={user?.photoURL || `https://ui-avatars.com/api/?name=${user?.displayName}`} 
              alt="Profile" 
              className="w-9 h-9 rounded-lg border border-border-color bg-slate-100"
              referrerPolicy="no-referrer"
            />
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-text-main truncate">{user?.displayName}</span>
              <span className="text-[10px] text-text-muted truncate">Active Hub Node</span>
            </div>
          </div>
          <button 
            onClick={logout}
            className="p-2 text-text-muted hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 min-w-0 bg-chat-bg flex flex-col relative border-r border-border-color">
        <AnimatePresence mode="wait">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col h-full"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Right Panel - Professional Polish Specific */}
      <aside className="w-[280px] bg-[#f8fafc] hidden lg:flex flex-col shrink-0">
        <div className="p-6 flex flex-col gap-8">
          <section className="panel-section">
            <h3 className="text-[10px] font-bold text-text-muted uppercase tracking-[0.15em] mb-4">Smart AI Assistant</h3>
            <div className="bg-white border border-border-color rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-accent-primary shrink-0" />
                <span className="text-[11px] font-bold text-accent-primary uppercase tracking-tight">Status Summary</span>
              </div>
              <p className="text-[12px] leading-relaxed text-text-main/80 mb-3">
                Select a conversation to generate real-time sync summaries and action items.
              </p>
              <button className="text-[11px] font-bold text-accent-primary hover:underline flex items-center gap-1">
                Generate action items →
              </button>
            </div>
          </section>

          <section className="panel-section">
            <h3 className="text-[10px] font-bold text-text-muted uppercase tracking-[0.15em] mb-4">Pinned Logs</h3>
            <div className="flex items-center gap-3 p-3 bg-white border-l-4 border-accent-primary rounded-r-lg shadow-sm">
              <Pin className="w-4 h-4 text-accent-primary shrink-0" />
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold text-text-main truncate">Nexus Protocols v2.0</span>
                <span className="text-[10px] text-text-muted">Pinned by System</span>
              </div>
            </div>
          </section>

          <section className="panel-section">
            <h3 className="text-[10px] font-bold text-text-muted uppercase tracking-[0.15em] mb-4">Shared Storage</h3>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="aspect-square bg-slate-200 rounded-md border border-border-color/50 transition-colors hover:bg-slate-300" />
              ))}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
};
