import React, { useRef } from 'react';
import { MessageSquare, Plus, Trash2, X, Download, Upload } from 'lucide-react';
import { Conversation } from '../types';

interface Props {
  conversations: Conversation[];
  currentConversationId: string | null;
  isDark: boolean;
  isOpen: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
  onImport: (conv: Conversation) => void;
}

export default function HistorySidebar({
  conversations,
  currentConversationId,
  isDark,
  isOpen,
  onClose,
  onSelect,
  onNewChat,
  onDelete,
  onImport
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Styling for light/dark modes
  const sidebarContainerClass = isDark 
    ? 'bg-slate-900/90 border-white/10 text-slate-200' 
    : 'bg-white/90 border-slate-200 text-slate-800';

  const itemBaseClass = `w-full text-left flex items-center justify-between p-3 rounded-xl mb-2 transition-colors border shadow-sm group`;
  
  const getUnselectedItemClass = () => isDark
    ? 'bg-white/5 border-transparent hover:bg-white/10 hover:border-white/10 text-slate-300'
    : 'bg-slate-50 border-transparent hover:bg-white hover:border-slate-200 text-slate-600';

  const getSelectedItemClass = () => isDark
    ? 'bg-blue-600/20 border-blue-500/30 text-blue-100'
    : 'bg-blue-50 border-blue-200 text-blue-900';

  // Export a conversation to a JSON file
  const handleExport = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    const blob = new Blob([JSON.stringify(conv, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeTitle = conv.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    a.download = `chat-${safeTitle || conv.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Trigger file selection for import
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  // Handle the selected file for import
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        // Basic validation that it looks like a Conversation object
        if (json && typeof json.title === 'string' && Array.isArray(json.messages)) {
          onImport(json as Conversation);
        } else {
          alert("Invalid conversation file format.");
        }
      } catch (error) {
        alert("Failed to parse JSON file. Ensure it's a valid chat export.");
      }
      // Reset input so the same file can be imported again if needed
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 md:hidden backdrop-blur-sm"
          onClick={onClose}
        />
      )}

      {/* Sidebar Panel */}
      <aside className={`
        fixed md:relative z-30 h-full w-72 flex flex-col backdrop-blur-xl border-r transition-transform duration-300
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        ${sidebarContainerClass}
      `}>
        {/* Header & New Chat Button */}
        <div className="p-4 border-b border-inherit flex items-center justify-between shrink-0 gap-2">
          <button
            onClick={onNewChat}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl border font-medium text-sm transition-colors shadow-sm
              ${isDark 
                ? 'bg-blue-600/20 hover:bg-blue-600/30 border-blue-500/30 text-blue-300' 
                : 'bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700'
              }
            `}
          >
            <Plus size={16} />
            New Chat
          </button>
          
          {/* Import Button */}
          <button
            onClick={handleImportClick}
            title="Import Chat"
            className={`p-2.5 rounded-xl border transition-colors shadow-sm
              ${isDark 
                ? 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300' 
                : 'bg-slate-50 hover:bg-white border-slate-200 text-slate-600'
              }
            `}
          >
            <Upload size={16} />
          </button>
          <input 
            type="file" 
            accept=".json" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            className="hidden" 
          />

          {/* Mobile Close Button */}
          <button 
            onClick={onClose}
            className="md:hidden ml-1 p-2 rounded-lg hover:bg-black/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          {conversations.length === 0 ? (
            <div className={`text-center text-sm mt-10 italic ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
              No saved conversations.
            </div>
          ) : (
            conversations.map((conv) => {
              const isSelected = conv.id === currentConversationId;
              const dateStr = new Date(conv.createdAt).toLocaleDateString(undefined, { 
                month: 'short', 
                day: 'numeric' 
              });

              return (
                <button
                  key={conv.id}
                  onClick={() => {
                    onSelect(conv.id);
                    // On mobile, auto-close the sidebar when selecting a chat
                    if (window.innerWidth < 768) {
                      onClose();
                    }
                  }}
                  className={`${itemBaseClass} ${isSelected ? getSelectedItemClass() : getUnselectedItemClass()}`}
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <MessageSquare size={16} className={`shrink-0 ${isSelected ? 'text-blue-500' : 'opacity-60'}`} />
                    <div className="flex flex-col items-start overflow-hidden text-left">
                      <span className="text-sm font-medium truncate w-32">{conv.title}</span>
                      <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{dateStr}</span>
                    </div>
                  </div>
                  
                  {/* Action Buttons (visible on hover or if selected) */}
                  <div className={`flex items-center opacity-0 group-hover:opacity-100 transition-all ${isSelected ? 'opacity-100' : ''}`}>
                    <div 
                      onClick={(e) => handleExport(conv, e)}
                      className={`p-1.5 rounded-lg hover:bg-blue-500/20 hover:text-blue-500 ${isSelected ? 'text-inherit' : 'text-slate-400'}`}
                      title="Export chat"
                    >
                      <Download size={14} />
                    </div>
                    <div 
                      onClick={(e) => onDelete(conv.id, e)}
                      className={`p-1.5 rounded-lg hover:bg-red-500/20 hover:text-red-500 ${isSelected ? 'text-inherit' : 'text-slate-400'}`}
                      title="Delete chat"
                    >
                      <Trash2 size={14} />
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
