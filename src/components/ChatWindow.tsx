import { useEffect, useRef } from 'react';
import { Message } from '../types';
import MessageBubble from './MessageBubble';

interface Props {
  messages: Message[];
  isLoading?: boolean;
  isDark: boolean;
}

export default function ChatWindow({ messages, isLoading = false, isDark }: Props) {
  // We use this ref to automatically scroll to the newest message
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  // Whenever the messages array changes or loading state changes, scroll to the bottom smoothly
  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-2">
      {messages.length === 0 ? (
        // Empty state when there are no messages
        <div className={`h-full flex items-center justify-center text-sm italic ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
          No messages yet. Start a conversation!
        </div>
      ) : (
        // Map over our messages and render a MessageBubble for each one
        messages.map((msg, index) => (
          <MessageBubble key={index} message={msg} isDark={isDark} />
        ))
      )}

      {/* Show an animated typing indicator if we are waiting for the API */}
      {isLoading && (
        <div className="flex w-full justify-start mb-4">
          <div className={`max-w-[80%] p-4 rounded-2xl shadow-xl backdrop-blur-md border rounded-tl-none flex items-center gap-2 ${isDark ? 'bg-white/5 border-white/10 text-slate-400' : 'bg-white/80 border-slate-200 text-slate-500'}`}>
            <span className="text-sm italic">Bot is typing</span>
            <div className="flex gap-1 items-center mt-1">
              <div className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        </div>
      )}
      
      {/* Invisible element at the end of the list to scroll to */}
      <div ref={endOfMessagesRef} />
    </div>
  );
}
