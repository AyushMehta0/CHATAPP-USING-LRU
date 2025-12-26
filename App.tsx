
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { LRUCache } from './lruCache';
import { ChatNode, Message } from './types';
import { getCatResponse } from './services/geminiService';

const CAT_NAMES = ["Whiskers", "Luna", "Oliver", "Simba", "Chloe", "Bella", "Leo", "Misty", "Shadow", "Ginger"];
const INITIAL_MESSAGE = "Meow! How can I help you today?";

const App: React.FC = () => {
  const [cache] = useState(() => new LRUCache(10));
  const [chatList, setChatList] = useState<ChatNode[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Initialize with some cats
  useEffect(() => {
    CAT_NAMES.slice(0, 7).forEach((name, index) => {
      const id = `cat-${index}`;
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      cache.put(id, {
        id,
        name,
        avatar: `https://picsum.photos/seed/cat${index}/200`,
        lastMessage: INITIAL_MESSAGE,
        lastTime: now,
        messages: [{
          id: `msg-init-${id}`,
          sender: 'cat',
          text: INITIAL_MESSAGE,
          timestamp: now
        }]
      });
    });
    const items = cache.toArray();
    setChatList(items);
    if (items.length > 0) setActiveChatId(items[0].id);
  }, [cache]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeChatId, chatList]);

  const activeChat = chatList.find(c => c.id === activeChatId);

  const handleSelectChat = (id: string) => {
    cache.get(id); // Touch to move to top
    setChatList(cache.toArray());
    setActiveChatId(id);
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || !activeChatId || !activeChat) return;

    const userText = inputText;
    setInputText('');
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    const newUserMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: userText,
      timestamp: now
    };

    const updatedChat: ChatNode = {
      ...activeChat,
      lastMessage: userText,
      lastTime: now,
      messages: [...activeChat.messages, newUserMsg]
    };

    cache.updateValue(activeChatId, updatedChat);
    setChatList(cache.toArray());

    // AI Response
    setIsTyping(true);
    const catReplyText = await getCatResponse(activeChat.name, userText, updatedChat.messages.slice(-5));
    setIsTyping(false);

    const catReplyMsg: Message = {
      id: (Date.now() + 1).toString(),
      sender: 'cat',
      text: catReplyText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const finalUpdatedChat: ChatNode = {
      ...updatedChat,
      lastMessage: catReplyText,
      lastTime: catReplyMsg.timestamp,
      messages: [...updatedChat.messages, catReplyMsg]
    };

    cache.updateValue(activeChatId, finalUpdatedChat);
    setChatList(cache.toArray());
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      {/* Sidebar */}
      <div className="w-80 flex-shrink-0 border-r border-slate-800 flex flex-col bg-slate-900/50 backdrop-blur-xl">
        <div className="p-6 border-b border-slate-800 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-indigo-400">CatLRU Chat</h1>
            <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">By Ayush Mehta</p>
          </div>
          <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></div>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {chatList.map((chat) => (
            <div
              key={chat.id}
              onClick={() => handleSelectChat(chat.id)}
              className={`p-4 cursor-pointer transition-all duration-200 hover:bg-slate-800 border-l-4 ${
                activeChatId === chat.id ? 'bg-slate-800/80 border-indigo-500' : 'border-transparent'
              }`}
            >
              <div className="flex gap-3 items-center">
                <img src={chat.avatar} alt={chat.name} className="w-12 h-12 rounded-full object-cover border-2 border-slate-700" />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-semibold text-slate-200 truncate">{chat.name}</span>
                    <span className="text-[10px] text-slate-500">{chat.lastTime}</span>
                  </div>
                  <p className="text-xs text-slate-400 truncate leading-tight">{chat.lastMessage}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        <div className="p-4 bg-slate-900 border-t border-slate-800">
           <button 
             onClick={() => {
               const newName = CAT_NAMES[Math.floor(Math.random() * CAT_NAMES.length)];
               const id = `cat-${Date.now()}`;
               const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
               cache.put(id, {
                 id,
                 name: newName,
                 avatar: `https://picsum.photos/seed/${id}/200`,
                 lastMessage: "Mew! I'm new here.",
                 lastTime: now,
                 messages: [{
                   id: `msg-${id}`,
                   sender: 'cat',
                   text: "Mew! I'm new here.",
                   timestamp: now
                 }]
               });
               setChatList(cache.toArray());
               setActiveChatId(id);
             }}
             className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-colors"
           >
             Find New Cat Friend
           </button>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative bg-slate-950">
        {activeChat ? (
          <>
            {/* Header */}
            <div className="h-16 flex items-center px-6 border-b border-slate-800 bg-slate-900/30 backdrop-blur-md z-10">
              <div className="flex items-center gap-3">
                <img src={activeChat.avatar} alt={activeChat.name} className="w-10 h-10 rounded-full object-cover" />
                <div>
                  <h2 className="font-bold text-slate-100">{activeChat.name}</h2>
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                    <span className="text-[10px] text-slate-500 font-medium uppercase tracking-tighter">Online & Pouncing</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-6 space-y-4 scroll-smooth"
            >
              {activeChat.messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] rounded-2xl px-4 py-2 shadow-lg ${
                    msg.sender === 'user' 
                      ? 'bg-indigo-600 text-white rounded-tr-none' 
                      : 'bg-slate-800 text-slate-200 rounded-tl-none'
                  }`}>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                    <p className={`text-[9px] mt-1 ${msg.sender === 'user' ? 'text-indigo-200' : 'text-slate-500'}`}>{msg.timestamp}</p>
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-slate-800 text-slate-400 rounded-2xl rounded-tl-none px-4 py-2 flex gap-1">
                    <span className="w-1 h-1 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-1 h-1 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-1 h-1 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="p-6 bg-slate-900/20 backdrop-blur-sm">
              <form 
                onSubmit={handleSendMessage}
                className="relative flex items-center gap-2 max-w-4xl mx-auto"
              >
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type a message to your feline friend..."
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  className="p-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all shadow-lg"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 space-y-4">
            <svg className="w-16 h-16 opacity-20" fill="currentColor" viewBox="0 0 24 24">
               <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z" />
            </svg>
            <p className="text-sm font-medium">Select a cat to start meowing</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
