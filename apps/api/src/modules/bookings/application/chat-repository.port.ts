import type { ChatMessage } from '../domain/chat.js';

export abstract class ChatRepository {
  /** In the order they were sent; only those after `after`, when given. */
  abstract list(bookingId: string, after?: string): Promise<ChatMessage[]>;
  /**
   * Null when the sender has written `perMinute` in the last minute. `first` says that the
   * reader had nothing else waiting.
   */
  abstract add(
    message: Omit<ChatMessage, 'sentAt'>,
    perMinute: number,
  ): Promise<{ message: ChatMessage; first: boolean } | null>;
  /** The reader has seen everything up to this message. */
  abstract markRead(bookingId: string, readerId: string, upTo: string): Promise<void>;
}
