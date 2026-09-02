import React, { useState } from 'react';
import { Message } from '../types';
import { Copy, Check } from 'lucide-react';
import Markdown from 'react-markdown';

interface Props {
  message: Message;
  isDark: boolean;
}

const MessageBubble: React.FC<Props> = ({ message, isDark }) => {
  // Determine if this message is from the user or the AI model
  const isUser = message.role === 'user';
  
  // Local state to track if the copy button was just clicked
  const [copied, setCopied] = useState(false);

  // Helper to copy text to clipboard
  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    // Reset the checkmark icon back to copy icon after 2 seconds
    setTimeout(() => setCopied(false), 2000);
  };

  // Styling based on role and active theme
  const bubbleStyles = isUser 
    ? (isDark ? 'bg-blue-600/20 border-blue-500/30 text-blue-50' : 'bg-blue-500 border-blue-400 text-white')
    : (isDark ? 'bg-white/10 border-white/10 text-slate-200' : 'bg-white/80 border-slate-200 text-slate-800');

  const tagStyles = isUser
    ? (isDark ? 'bg-blue-500/20 text-blue-200' : 'bg-blue-100 text-blue-800')
    : (isDark ? 'bg-slate-700/50 text-slate-300' : 'bg-slate-200 text-slate-600');

  return (
    // Align user messages to the right, model messages to the left
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div 
        className={`max-w-[85%] p-4 rounded-2xl shadow-xl backdrop-blur-md border ${bubbleStyles} ${isUser ? 'rounded-tr-none' : 'rounded-tl-none'} relative group`}
      >
        <div className="flex items-center justify-between gap-4 mb-2">
          {/* Small tag to explicitly show the role */}
          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${tagStyles}`}>
            {isUser ? 'User' : 'Gemini'}
          </span>
          
          <div className="flex items-center gap-2">
            {/* Display message timestamp if available */}
            {message.timestamp && (
              <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {message.timestamp}
              </span>
            )}
            
            {/* Copy Button (only shown for bot messages on hover) */}
            {!isUser && (
              <button 
                onClick={handleCopy}
                className={`opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:${isDark ? 'bg-white/10' : 'bg-slate-200'}`}
                title="Copy response"
              >
                {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} className={isDark ? 'text-slate-400' : 'text-slate-500'} />}
              </button>
            )}
          </div>
        </div>
        
        {/* Render the actual message content. We use Markdown for the bot's response */}
        <div className="markdown-body text-sm leading-relaxed whitespace-pre-wrap break-words">
          {isUser ? (
            message.content
          ) : (
            <Markdown>{message.content}</Markdown>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
