import React, { useEffect, useState, useRef } from 'react';
import { 
  collection, query, orderBy, onSnapshot, addDoc, 
  serverTimestamp, doc, updateDoc, Timestamp, limit 
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { geminiService } from '../../services/gemini';
import { 
  Send, Paperclip, MoreVertical, Sparkles, 
  Search, Smile, Image as ImageIcon, FileText, CheckCheck, Loader2, Plus, MessageSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../../lib/utils';
import { format } from 'date-fns';

interface Message {
  id: string;
  text: string;
  senderId: string;
  senderName: string;
  timestamp: any;
  type: 'text' | 'image' | 'file';
  fileUrl?: string;
  fileName?: string;
}

interface ChatWindowProps {
  chatId: string;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ chatId }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!chatId) return;

    const q = query(
      collection(db, 'chats', chatId, 'messages'),
      orderBy('timestamp', 'asc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Message[];
      setMessages(msgData);
      setLoading(false);
      
      // Auto-fetch suggestions when new message arrives (if not from us)
      const lastMsg = msgData[msgData.length - 1];
      if (lastMsg && lastMsg.senderId !== user?.uid) {
        getSuggestions(msgData);
      }
    });

    return () => unsubscribe();
  }, [chatId, user?.uid]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, summary]);

  const getSuggestions = async (msgs: Message[]) => {
    const context = msgs.map(m => ({ sender: m.senderName, text: m.text }));
    const suggestions = await geminiService.suggestReplies(context);
    setSuggestions(suggestions);
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || !user) return;

    const text = inputText;
    setInputText('');
    setSuggestions([]);

    try {
      const msgRef = await addDoc(collection(db, 'chats', chatId, 'messages'), {
        text,
        senderId: user.uid,
        senderName: user.displayName,
        timestamp: serverTimestamp(),
        type: 'text'
      });

      // Update last message in chat
      await updateDoc(doc(db, 'chats', chatId), {
        lastMessage: {
          text,
          senderId: user.uid,
          timestamp: serverTimestamp()
        }
      });
    } catch (error) {
      console.error("Send error:", error);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setUploading(true);
    const fileName = `${Date.now()}_${file.name}`;
    const storageRef = ref(storage, `chats/${chatId}/${fileName}`);

    try {
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      
      const fileType = file.type.startsWith('image/') ? 'image' : 'file';

      await addDoc(collection(db, 'chats', chatId, 'messages'), {
        text: fileType === 'image' ? 'Image shared' : `File: ${file.name}`,
        senderId: user.uid,
        senderName: user.displayName,
        timestamp: serverTimestamp(),
        type: fileType,
        fileUrl: url,
        fileName: file.name
      });
    } catch (error) {
      console.error("Upload error:", error);
    } finally {
      setUploading(false);
    }
  };

  const handleSummarize = async () => {
    setIsSummarizing(true);
    const context = messages.map(m => ({ sender: m.senderName, text: m.text }));
    const res = await geminiService.summarizeChat(context);
    setSummary(res);
    setIsSummarizing(false);
  };

  if (loading) return (
    <div className="flex-1 flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-chat-bg">
      {/* Header */}
      <header className="h-[72px] px-6 border-b border-border-color flex items-center justify-between bg-white/80 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-accent-primary/5 flex items-center justify-center border border-accent-primary/10">
             <MessageSquare className="text-accent-primary w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-sm text-text-main leading-tight">Current Hub Sync</h2>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 bg-online rounded-full animate-pulse" />
              <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Active Stream</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button 
            onClick={handleSummarize}
            disabled={isSummarizing || messages.length < 2}
            className="flex items-center gap-2 px-3 py-2 text-accent-primary hover:bg-accent-primary/5 rounded-lg text-xs font-extrabold uppercase tracking-tight transition-all disabled:opacity-50"
          >
            {isSummarizing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            AI Summarize
          </button>
          <div className="w-px h-6 bg-border-color mx-2" />
          <button className="p-2 text-text-muted hover:text-text-main transition-colors">
            <Search className="w-4 h-4" />
          </button>
          <button className="p-2 text-text-muted hover:text-text-main transition-colors">
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#f8fafc]/50 custom-scrollbar"
      >
        {messages.map((msg, idx) => {
          const isOwn = msg.senderId === user?.uid;
          const showAvatar = idx === 0 || messages[idx-1].senderId !== msg.senderId;
          const timestamp = msg.timestamp instanceof Timestamp ? msg.timestamp.toDate() : new Date();

          return (
            <div key={msg.id} className={cn(
              "flex flex-col",
              isOwn ? "items-end" : "items-start"
            )}>
              <div className={cn(
                "flex items-end gap-3 max-w-[85%]",
                isOwn ? "flex-row-reverse" : "flex-row"
              )}>
                {!isOwn && (
                  <div className={cn("w-8 h-8 rounded-lg bg-slate-200 shrink-0 border border-border-color", !showAvatar && "opacity-0 invisible")}>
                    <img src={`https://ui-avatars.com/api/?name=${msg.senderName}`} className="w-full h-full rounded-lg" />
                  </div>
                )}
                
                <div className="flex flex-col">
                  {showAvatar && !isOwn && <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider ml-1 mb-1.5">{msg.senderName}</span>}
                  <motion.div 
                    initial={{ y: 5, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className={cn(
                      "px-4 py-3 rounded-xl shadow-sm",
                      isOwn 
                        ? "bg-accent-primary text-white shadow-accent-primary/10" 
                        : "bg-white border border-border-color text-text-main"
                    )}
                  >
                    {msg.type === 'text' && <p className="text-[14px] leading-relaxed break-words">{msg.text}</p>}
                    {msg.type === 'image' && (
                      <img 
                        src={msg.fileUrl} 
                        alt="Shared" 
                        className="max-w-full rounded-lg border border-border-color/10"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    {msg.type === 'file' && (
                      <a 
                        href={msg.fileUrl} 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center gap-2 text-xs font-semibold underline underline-offset-4"
                      >
                        <FileText className="w-4 h-4" />
                        {msg.fileName}
                      </a>
                    )}
                  </motion.div>
                  <div className={cn("flex items-center gap-1.5 mt-1.5", isOwn ? "justify-end" : "justify-start")}>
                    <span className="text-[9px] font-bold text-text-muted/60 uppercase tracking-widest">
                      {format(timestamp, 'HH:mm')}
                    </span>
                    {isOwn && <CheckCheck className="w-3 h-3 text-accent-primary" />}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {summary && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-5 bg-white border border-border-color rounded-2xl mx-auto max-w-lg my-12 shadow-lg shadow-black/[0.02]"
          >
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-4 h-4 text-accent-primary" />
              <span className="text-[10px] font-bold text-accent-primary uppercase tracking-[0.2em]">Nexus Smart Summary</span>
            </div>
            <p className="text-text-main text-[13px] leading-relaxed whitespace-pre-wrap opacity-90">{summary}</p>
            <button 
              onClick={() => setSummary(null)}
              className="mt-5 text-[10px] font-bold text-text-muted hover:text-accent-primary transition-colors uppercase tracking-widest"
            >
              Close Summary
            </button>
          </motion.div>
        )}
      </div>

      {/* Input */}
      <footer className="p-5 bg-white border-t border-border-color">
        {suggestions.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide px-1">
            {suggestions.map((text, i) => (
              <button
                key={i}
                onClick={() => { setInputText(text); handleSendMessage(); }}
                className="whitespace-nowrap px-4 py-2 bg-[#f8fafc] border border-border-color hover:border-accent-primary/30 text-text-main rounded-full text-[11px] font-semibold transition-all hover:shadow-sm"
              >
                {text}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSendMessage} className="flex items-center gap-3">
          <button 
            type="button" 
            onClick={() => fileInputRef.current?.click()}
            className="p-3 text-text-muted hover:text-accent-primary transition-colors bg-[#f8fafc] rounded-xl border border-border-color"
          >
            <AnimatePresence mode="wait">
              {uploading ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <Loader2 className="w-5 h-5 animate-spin" />
                </motion.div>
              ) : (
                <Plus className="w-5 h-5" />
              )}
            </AnimatePresence>
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            onChange={handleFileUpload}
            accept="image/*,.pdf,.doc,.docx,.txt"
          />
          
          <div className="flex-1 flex items-center bg-[#f8fafc] border border-border-color rounded-xl px-4 group focus-within:border-accent-primary/50 transition-colors">
            <input 
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 bg-transparent border-none focus:ring-0 py-3 text-sm placeholder:text-text-muted/50"
            />
             <button type="button" className="p-2 text-text-muted hover:text-orange-500 transition-colors">
              <Smile className="w-4 h-4" />
            </button>
          </div>
          
          <button 
            type="submit" 
            disabled={!inputText.trim()}
            className="bg-accent-primary text-white p-3.5 rounded-xl hover:shadow-lg hover:shadow-accent-primary/20 transition-all active:scale-95 disabled:opacity-50 disabled:shadow-none"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </footer>
    </div>
  );
};
