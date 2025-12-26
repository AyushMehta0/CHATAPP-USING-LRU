
export interface Message {
  id: string;
  sender: 'user' | 'cat';
  text: string;
  timestamp: string;
}

export interface ChatNode {
  id: string;
  name: string;
  avatar: string;
  lastMessage: string;
  lastTime: string;
  messages: Message[];
}

export interface LRUNode {
  key: string;
  value: ChatNode;
  prev: LRUNode | null;
  next: LRUNode | null;
}
