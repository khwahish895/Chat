import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { motion } from 'motion/react';
import { MessageSquare, Shield, Sparkles, Activity } from 'lucide-react';

export const Login: React.FC = () => {
  const { loginWithGoogle } = useAuth();

  return (
    <div className="min-h-screen bg-bg-app flex flex-col items-center justify-center p-6 font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-slate-200/50 p-12 flex flex-col items-center text-center space-y-10 border border-border-color"
      >
        <div className="w-16 h-16 bg-accent-primary rounded-2xl flex items-center justify-center shadow-lg shadow-accent-primary/20">
          <MessageSquare className="text-white w-8 h-8" />
        </div>

        <div className="space-y-3">
          <h1 className="text-3xl font-black tracking-tight text-text-main">NEXUS PRO</h1>
          <p className="text-text-muted font-medium text-sm leading-relaxed px-4">
            Encrypted real-time synchronization for professional engineering teams.
          </p>
        </div>

        <div className="flex gap-3 w-full">
          <div className="flex-1 p-4 bg-slate-50 rounded-xl border border-border-color flex flex-col items-center gap-2">
            <Activity className="w-4 h-4 text-accent-primary" />
            <span className="text-[9px] font-bold text-text-muted uppercase tracking-widest">Low Latency</span>
          </div>
          <div className="flex-1 p-4 bg-slate-50 rounded-xl border border-border-color flex flex-col items-center gap-2">
            <Sparkles className="w-4 h-4 text-online" />
            <span className="text-[9px] font-bold text-text-muted uppercase tracking-widest">AI Enabled</span>
          </div>
        </div>

        <button 
          onClick={loginWithGoogle}
          className="w-full bg-accent-primary text-white py-4 rounded-xl font-bold flex items-center justify-center gap-3 hover:bg-blue-700 transition-all active:scale-95 shadow-lg shadow-accent-primary/10"
        >
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5 bg-white rounded-full p-1" />
          Continue with Google
        </button>

        <div className="flex items-center gap-2 text-[10px] font-bold text-text-muted uppercase tracking-[0.2em]">
          <Shield className="w-3.5 h-3.5" />
          Protocol v2.4 Security
        </div>
      </motion.div>

      <footer className="mt-12 text-text-muted text-xs font-bold uppercase tracking-widest opacity-50">
        &copy; 2026 Nexus Systems &bull; Tokyo Node
      </footer>
    </div>
  );
};
