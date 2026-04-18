import React, { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, orderBy, Timestamp, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { Users, UserPlus, Loader2, MessageSquare } from 'lucide-react';

interface Chat {
  id: string;
  participants: string[];
  participantDetails: Record<string, { displayName: string, photoURL: string }>;
  type: 'direct' | 'group';
  name?: string;
  avatar?: string;
  lastMessage?: {
    text: string;
    senderId: string;
    timestamp: any;
  };
}

interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  isOnline: boolean;
}

interface ChatListProps {
  onSelectChat: (chatId: string) => void;
  selectedChatId?: string;
}

export const ChatList: React.FC<ChatListProps> = ({ onSelectChat, selectedChatId }) => {
  const { user } = useAuth();
  const [chats, setChats] = useState<Chat[]>([]);
  const [discoverUsers, setDiscoverUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', user.uid),
      orderBy('lastMessage.timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Chat[];
      setChats(chatData);
      setLoading(false);
    }, (error) => {
      console.error("Chat list error:", error);
      setLoading(false);
    });

    // Fetch potential people to chat with
    const fetchUsers = async () => {
      const usersSnap = await getDocs(query(collection(db, 'users'), where('uid', '!=', user.uid)));
      setDiscoverUsers(usersSnap.docs.map(d => d.data() as UserProfile));
    };
    fetchUsers();

    return () => unsubscribe();
  }, [user]);

  const startDirectChat = async (targetUser: UserProfile) => {
    if (!user) return;
    
    // Check if chat already exists
    const existing = chats.find(c => c.type === 'direct' && c.participants.includes(targetUser.uid));
    if (existing) {
      onSelectChat(existing.id);
      return;
    }

    setIsCreating(true);
    try {
      const chatRef = await addDoc(collection(db, 'chats'), {
        participants: [user.uid, targetUser.uid],
        participantDetails: {
          [user.uid]: { displayName: user.displayName, photoURL: user.photoURL },
          [targetUser.uid]: { displayName: targetUser.displayName, photoURL: targetUser.photoURL }
        },
        type: 'direct',
        createdAt: serverTimestamp(),
        lastMessage: {
          text: 'Conversation started',
          senderId: 'system',
          timestamp: serverTimestamp()
        }
      });
      onSelectChat(chatRef.id);
    } catch (error) {
      console.error("Error creating chat:", error);
    } finally {
      setIsCreating(false);
    }
  };

  if (loading) return (
    <div className="p-6 space-y-4">
      {[1, 2, 3, 4].map(i => (
        <div key={i} className="flex gap-4 animate-pulse">
          <div className="w-12 h-12 bg-gray-200 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-gray-200 rounded w-1/3" />
            <div className="h-3 bg-gray-100 rounded w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="flex flex-col pb-10">
      {chats.length > 0 ? (
        <div className="space-y-1">
          {chats.map((chat) => {
            const otherParticipantId = chat.participants.find(p => p !== user?.uid);
            const details = otherParticipantId ? chat.participantDetails?.[otherParticipantId] : null;
            const chatName = chat.type === 'group' ? chat.name : details?.displayName || 'Unknown';
            const chatAvatar = chat.type === 'group' ? chat.avatar : details?.photoURL;
            
            const timestamp = chat.lastMessage?.timestamp instanceof Timestamp 
              ? chat.lastMessage.timestamp.toDate() 
              : chat.lastMessage?.timestamp;

            return (
              <button
                key={chat.id}
                onClick={() => onSelectChat(chat.id)}
                className={cn(
                  "flex items-center gap-4 p-4 transition-all duration-200 group text-left border-l-4",
                  selectedChatId === chat.id 
                    ? "bg-[#eff6ff] border-accent-primary" 
                    : "hover:bg-slate-50 bg-transparent border-transparent"
                )}
              >
                <div className="relative">
                  <img 
                    src={chatAvatar || `https://ui-avatars.com/api/?name=${chatName}`} 
                    alt={chatName}
                    className="w-10 h-10 rounded-lg object-cover bg-slate-100"
                    referrerPolicy="no-referrer"
                  />
                  {chat.type === 'direct' && (
                     <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-online border-2 border-white rounded-full" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-0.5">
                    <h3 className={cn(
                      "text-sm font-semibold truncate",
                      selectedChatId === chat.id ? "text-accent-primary" : "text-text-main"
                    )}>
                      {chatName}
                    </h3>
                    {timestamp && (
                      <span className="text-[10px] text-text-muted whitespace-nowrap">
                        {formatDistanceToNow(timestamp, { addSuffix: false }).replace('about ', '')}
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-text-muted truncate leading-tight">
                    {chat.lastMessage?.senderId === user?.uid && 'You: '}
                    {chat.lastMessage?.text || 'No messages yet'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="p-8 text-center bg-gray-50/50 rounded-2xl mx-4 my-2 border border-dashed border-gray-200">
           <MessageSquare className="w-8 h-8 text-gray-300 mx-auto mb-3" />
           <p className="text-xs text-gray-500 font-medium tracking-tight">NO ACTIVE HUB SYNC</p>
        </div>
      )}

      {discoverUsers.length > 0 && (
        <div className="mt-8 px-6">
          <div className="flex items-center gap-2 mb-4 text-[11px] font-bold text-gray-400 uppercase tracking-[0.2em]">
            <Users className="w-3.5 h-3.5" />
            Network nodes
          </div>
          <div className="space-y-3">
            {discoverUsers.map(u => (
              <div key={u.uid} className="flex items-center justify-between group">
                <div className="flex items-center gap-3">
                  <img src={u.photoURL} className="w-8 h-8 rounded-lg bg-gray-100" referrerPolicy="no-referrer" />
                  <span className="text-sm font-semibold text-[#1D1D1F]">{u.displayName}</span>
                </div>
                <button 
                  onClick={() => startDirectChat(u)}
                  className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg transition-all"
                >
                  <UserPlus className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {isCreating && (
        <div className="fixed inset-0 bg-white/60 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-100 flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
            <p className="text-sm font-bold text-gray-500 uppercase tracking-widest">Opening Secure Stream</p>
          </div>
        </div>
      )}
    </div>
  );
};
