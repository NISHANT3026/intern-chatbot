import { Conversation } from '../types';

const STORAGE_KEY = 'chatConversations';
const CURRENT_ID_KEY = 'currentConversationId';

/**
 * Loads all saved conversations from localStorage.
 */
export function loadConversations(): Conversation[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Failed to load conversations from localStorage:', error);
    return [];
  }
}

/**
 * Saves all conversations to localStorage.
 */
export function saveConversations(conversations: Conversation[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
  } catch (error) {
    console.error('Failed to save conversations to localStorage:', error);
  }
}

/**
 * Loads the currently selected conversation ID.
 */
export function loadCurrentConversationId(): string | null {
  return localStorage.getItem(CURRENT_ID_KEY);
}

/**
 * Saves the currently selected conversation ID.
 */
export function saveCurrentConversationId(id: string): void {
  localStorage.setItem(CURRENT_ID_KEY, id);
}

/**
 * Creates a fresh, empty conversation object.
 */
export function createNewConversation(): Conversation {
  return {
    id: Date.now().toString(),
    title: 'New Chat',
    messages: [],
    createdAt: Date.now(),
  };
}
