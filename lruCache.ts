
import { ChatNode, LRUNode } from './types';

export class LRUCache {
  private capacity: number;
  private cache: Map<string, LRUNode>;
  private head: LRUNode | null = null;
  private tail: LRUNode | null = null;

  constructor(capacity: number) {
    this.capacity = capacity;
    this.cache = new Map();
  }

  private removeNode(node: LRUNode) {
    if (node.prev) node.prev.next = node.next;
    else this.head = node.next;

    if (node.next) node.next.prev = node.prev;
    else this.tail = node.prev;
  }

  private addToFront(node: LRUNode) {
    node.next = this.head;
    node.prev = null;

    if (this.head) this.head.prev = node;
    this.head = node;

    if (!this.tail) this.tail = node;
  }

  get(key: string): ChatNode | undefined {
    const node = this.cache.get(key);
    if (!node) return undefined;

    this.removeNode(node);
    this.addToFront(node);
    return node.value;
  }

  put(key: string, value: ChatNode) {
    const existingNode = this.cache.get(key);
    if (existingNode) {
      this.removeNode(existingNode);
      existingNode.value = value;
      this.addToFront(existingNode);
    } else {
      if (this.cache.size >= this.capacity) {
        if (this.tail) {
          this.cache.delete(this.tail.key);
          this.removeNode(this.tail);
        }
      }
      const newNode: LRUNode = { key, value, prev: null, next: null };
      this.cache.set(key, newNode);
      this.addToFront(newNode);
    }
  }

  // Helper to get all items in order for rendering
  toArray(): ChatNode[] {
    const result: ChatNode[] = [];
    let current = this.head;
    while (current) {
      result.push(current.value);
      current = current.next;
    }
    return result;
  }

  // Specifically for React state updates
  updateValue(key: string, updatedValue: ChatNode) {
    const node = this.cache.get(key);
    if (node) {
      node.value = updatedValue;
      this.removeNode(node);
      this.addToFront(node);
    }
  }
}
