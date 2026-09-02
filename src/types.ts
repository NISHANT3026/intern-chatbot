export interface Message {
  role: 'user' | 'model';
  content: string;
  timestamp?: string;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
}
