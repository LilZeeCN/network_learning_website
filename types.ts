export interface Chapter {
  id: string;
  title: string;
  description: string;
  content: string; // Markdown-like content
  keywords: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface MindMapNode {
  name: string;
  children?: MindMapNode[];
}

export enum LoadingState {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}

export interface ComicState {
  status: LoadingState;
  imageUrl?: string;
  error?: string;
}

export interface MindMapState {
  status: LoadingState;
  data?: MindMapNode;
}
