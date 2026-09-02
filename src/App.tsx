import React, { useState, useEffect } from 'react';
import { Message, Conversation } from './types';
import ChatWindow from './components/ChatWindow';
import InputBar from './components/InputBar';
import HistorySidebar from './components/HistorySidebar';
import { sendMessage } from './api/geminiClient';
import { Sun, Moon, Settings2, Menu } from 'lucide-react';
import { 
  loadConversations, 
  saveConversations, 
  loadCurrentConversationId, 
  saveCurrentConversationId,
  createNewConversation
} from './utils/storage';

export default function App() {
  /**
   * STATE MANAGEMENT:
   * 
   * @var conversations - Array of all saved conversations loaded from localStorage.
   * @var currentId - The ID of the currently selected conversation.
   * @var isLoading - Tracks whether we are currently waiting for the API to respond. Disables input.
   * @var isDark - Tracks the current visual theme (light vs. dark frosted glass).
   * @var systemPrompt - The "Persona" rules that guide the AI's behavior and tone.
   * @var showSettings - Toggles the visibility of the settings panel.
   * @var isSidebarOpen - Toggles the mobile history sidebar.
   */
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isDark, setIsDark] = useState(true);
  
  const [systemPrompt, setSystemPrompt] = useState("You are a helpful computer science tutor for an undergraduate student.");
  const [showSettings, setShowSettings] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Load conversations from localStorage on mount
  useEffect(() => {
    const loaded = loadConversations();
    const savedId = loadCurrentConversationId();
    
    if (loaded.length > 0) {
      // Sort by newest first
      loaded.sort((a, b) => b.createdAt - a.createdAt);
      setConversations(loaded);
      
      if (savedId && loaded.some(c => c.id === savedId)) {
        setCurrentId(savedId);
      } else {
        setCurrentId(loaded[0].id);
      }
    } else {
      // Initialize a new chat if nothing was saved
      const newChat = createNewConversation();
      setConversations([newChat]);
      setCurrentId(newChat.id);
    }
  }, []);

  // Derived state: Get the current conversation and its messages
  const currentConversation = conversations.find(c => c.id === currentId);
  const messages = currentConversation?.messages || [];

  // Helper to generate a friendly timestamp for messages (e.g., "10:42 PM")
  const getTimestamp = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  /**
   * FLOW: User Input -> API Call -> Response -> UI Update
   * 
   * 1. The user types a message and clicks Send.
   * 2. We immediately update the local state to show their message.
   * 3. We show a loading indicator.
   * 4. We send the *entire* conversation history + the system prompt to the backend.
   * 5. When the backend returns the Gemini response, we append it to our state.
   */
  const handleSendMessage = async (content: string) => {
    // 1. Create the user message object with timestamp
    const newUserMessage: Message = { 
      role: 'user', 
      content,
      timestamp: getTimestamp() 
    };
    
    // 2. Capture the updated history array
    const updatedMessages = [...messages, newUserMessage];
    
    // 3. Update the conversation state (and title if it's the first message)
    let activeConv = currentConversation || createNewConversation();
    const isFirstMessage = activeConv.title === 'New Chat';
    
    activeConv = {
      ...activeConv,
      messages: updatedMessages,
      title: isFirstMessage ? (content.length > 25 ? content.slice(0, 25) + '...' : content) : activeConv.title
    };

    // Replace the old conversation with the updated one
    const updatedConversations = conversations.some(c => c.id === activeConv.id)
      ? conversations.map(c => c.id === activeConv.id ? activeConv : c)
      : [activeConv, ...conversations];

    setConversations(updatedConversations);
    setCurrentId(activeConv.id);
    saveConversations(updatedConversations);
    saveCurrentConversationId(activeConv.id);
    
    // 4. Show the loading indicator
    setIsLoading(true);

    try {
      // 5. Call our backend securely with the FULL conversation history and the system prompt
      const replyText = await sendMessage(updatedMessages, systemPrompt);
      
      // 6. On success, add the model's response to the chat
      const finalMessages = [
        ...updatedMessages, 
        { role: 'model' as const, content: replyText, timestamp: getTimestamp() }
      ];
      
      const finalConv = { ...activeConv, messages: finalMessages };
      const finalConversations = updatedConversations.map(c => c.id === finalConv.id ? finalConv : c);
      
      setConversations(finalConversations);
      saveConversations(finalConversations);
    } catch (error: any) {
      console.error('Error communicating with Gemini:', error.message || error);
      // 7. On error, provide a friendly error message
      const errorMessages = [
        ...updatedMessages, 
        { role: 'model' as const, content: "Sorry, I couldn't get a response right now. Please try again.", timestamp: getTimestamp() }
      ];
      
      const errorConv = { ...activeConv, messages: errorMessages };
      const errorConversations = updatedConversations.map(c => c.id === errorConv.id ? errorConv : c);
      
      setConversations(errorConversations);
      saveConversations(errorConversations);
    } finally {
      // 8. Hide the loading indicator
      setIsLoading(false);
    }
  };

  // Start a new conversation
  const handleNewChat = () => {
    const newChat = createNewConversation();
    const updated = [newChat, ...conversations];
    setConversations(updated);
    setCurrentId(newChat.id);
    saveConversations(updated);
    saveCurrentConversationId(newChat.id);
    if (window.innerWidth < 768) setIsSidebarOpen(false);
  };

  // Select an existing conversation
  const handleSelectConversation = (id: string) => {
    setCurrentId(id);
    saveCurrentConversationId(id);
  };

  // Delete a conversation
  const handleDeleteConversation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent selecting the chat when clicking delete
    const updated = conversations.filter(c => c.id !== id);
    setConversations(updated);
    saveConversations(updated);
    
    // If we deleted the active chat, fall back to the most recent one or create a new one
    if (currentId === id) {
      if (updated.length > 0) {
        setCurrentId(updated[0].id);
        saveCurrentConversationId(updated[0].id);
      } else {
        handleNewChat();
      }
    }
  };

  // Import a conversation
  const handleImportConversation = (importedConv: Conversation) => {
    // Generate a new ID so multiple imports don't clash, or if it clashes with existing
    const newId = Date.now().toString();
    const newConv: Conversation = {
      id: newId,
      title: importedConv.title || 'Imported Chat',
      messages: importedConv.messages || [],
      createdAt: importedConv.createdAt || Date.now()
    };
    
    const updated = [newConv, ...conversations];
    setConversations(updated);
    setCurrentId(newId);
    saveConversations(updated);
    saveCurrentConversationId(newId);
    if (window.innerWidth < 768) setIsSidebarOpen(false);
  };

  // Theme-based layout classes
  const appContainerClass = isDark ? 'bg-[#0f172a] text-slate-200' : 'bg-slate-50 text-slate-800';
  const blobsOpacity = isDark ? 'opacity-100' : 'opacity-40';
  const headerClass = isDark ? 'border-white/10 bg-slate-900/40' : 'border-slate-200 bg-white/60';
  const mainContainerClass = isDark ? 'border-white/10 bg-slate-900/40' : 'border-slate-200 bg-white/40 shadow-xl';

  return (
    <div className={`h-screen w-screen font-sans relative flex overflow-hidden z-0 transition-colors duration-300 ${appContainerClass}`}>
      {/* Background blurred blobs (Preserving Frosted Glass Theme) */}
      <div className={`absolute inset-0 overflow-hidden pointer-events-none -z-10 transition-opacity duration-300 ${blobsOpacity}`}>
        <div className="absolute -top-[20%] -left-[10%] w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[120px]"></div>
        <div className="absolute top-[40%] -right-[10%] w-[400px] h-[400px] bg-purple-600/20 rounded-full blur-[100px]"></div>
        <div className="absolute -bottom-[10%] left-[20%] w-[600px] h-[300px] bg-emerald-600/10 rounded-full blur-[110px]"></div>
      </div>

      <HistorySidebar
        conversations={conversations}
        currentConversationId={currentId}
        isDark={isDark}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onSelect={handleSelectConversation}
        onNewChat={handleNewChat}
        onDelete={handleDeleteConversation}
        onImport={handleImportConversation}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative z-10">
        {/* Main App Layout */}
        <header className={`h-16 px-4 md:px-6 flex items-center justify-between border-b backdrop-blur-md shrink-0 transition-colors ${headerClass}`}>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden p-2 -ml-2 rounded-xl hover:bg-black/10 transition-colors"
            >
              <Menu size={20} />
            </button>
            <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center font-bold text-white shadow-lg shadow-blue-500/20">
              G
            </div>
            <h1 className="text-lg font-semibold tracking-tight">Intern Chatbot</h1>
          </div>
          
          {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setShowSettings(!showSettings)} 
            className={`p-2 rounded-xl transition-colors ${showSettings ? (isDark ? 'bg-blue-500/20 text-blue-300' : 'bg-blue-100 text-blue-600') : (isDark ? 'bg-white/5 hover:bg-white/10 text-slate-300' : 'bg-slate-200/50 hover:bg-slate-200 text-slate-600')}`}
            title="Configure Persona"
          >
            <Settings2 size={18} />
          </button>
          <button 
            onClick={() => setIsDark(!isDark)} 
            className={`p-2 rounded-xl transition-colors ${isDark ? 'bg-white/5 hover:bg-white/10 text-slate-300' : 'bg-slate-200/50 hover:bg-slate-200 text-slate-600'}`}
            title="Toggle theme"
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

        {/* Chat Interface Container */}
        <main className={`flex-1 overflow-hidden flex flex-col w-full mx-auto border-x backdrop-blur-md transition-colors ${mainContainerClass} md:max-w-4xl lg:max-w-5xl`}>
          
          {/* Settings Panel for Persona */}
          {showSettings && (
            <div className={`p-4 border-b shrink-0 transition-colors ${isDark ? 'border-white/10 bg-slate-800/50' : 'border-slate-200 bg-slate-100/50'}`}>
              <label className={`block text-xs font-semibold mb-2 uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                System Persona (Behavior Instructions)
              </label>
              <textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                rows={2}
                placeholder="e.g. You are a pirate..."
                className={`w-full text-sm rounded-xl p-3 border outline-none transition-colors shadow-inner resize-none ${
                  isDark 
                    ? 'bg-slate-900/50 border-white/10 text-slate-200 focus:border-blue-500/50 placeholder:text-slate-600' 
                    : 'bg-white border-slate-300 text-slate-800 focus:border-blue-500 placeholder:text-slate-400'
                }`}
              />
            </div>
          )}

          <ChatWindow messages={messages} isLoading={isLoading} isDark={isDark} />
          <InputBar 
            onSendMessage={handleSendMessage} 
            onClearChat={handleNewChat} 
            disabled={isLoading}
            isDark={isDark}
          />
        </main>
      </div>
    </div>
  );
}
