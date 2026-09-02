import React, { useState } from 'react';

interface Props {
  onSendMessage: (content: string) => void;
  onClearChat: () => void;
  disabled?: boolean;
  isDark: boolean;
}

export default function InputBar({ onSendMessage, onClearChat, disabled = false, isDark }: Props) {
  // Local state to keep track of what the user is typing
  const [input, setInput] = useState('');

  // Handle the form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !disabled) {
      // Pass the message back up to the parent component
      onSendMessage(input.trim());
      // Clear the input field after sending
      setInput('');
    }
  };

  // Dynamic classes for light/dark themes
  const containerClasses = isDark 
    ? 'border-white/10 bg-slate-900/40' 
    : 'border-slate-200 bg-white/40';

  const inputClasses = isDark
    ? 'bg-white/5 border-white/10 text-slate-200 placeholder:text-slate-500 focus:border-blue-500/50'
    : 'bg-white border-slate-300 text-slate-800 placeholder:text-slate-400 focus:border-blue-500';

  const clearBtnClasses = isDark
    ? 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300'
    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600';

  return (
    <div className={`p-4 border-t shrink-0 backdrop-blur-xl ${containerClasses}`}>
      <form onSubmit={handleSubmit} className="max-w-4xl mx-auto flex gap-3">
        
        {/* Button to clear the conversation history */}
        <button
          type="button"
          onClick={onClearChat}
          disabled={disabled}
          className={`px-4 py-2 border rounded-xl text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${clearBtnClasses}`}
          title="Start a new chat"
        >
          New Chat
        </button>
        
        {/* The main text input field */}
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={disabled}
          placeholder="Type your message..."
          className={`flex-1 border rounded-xl px-4 py-2 text-sm outline-none transition-colors shadow-inner disabled:opacity-50 disabled:cursor-not-allowed ${inputClasses}`}
        />
        
        {/* Send button, disabled if the input is empty or the app is loading */}
        <button
          type="submit"
          disabled={!input.trim() || disabled}
          className="px-6 py-2 bg-blue-500 text-white rounded-xl text-sm font-bold hover:bg-blue-400 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20 transition-all border border-blue-400/20"
        >
          Send
        </button>

      </form>
    </div>
  );
}
