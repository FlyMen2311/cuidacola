import {
  type ListMessagesResponse,
  listMessages,
  markRead,
  sendMessage,
} from '@cuidacola/api-client';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';

// Configures the client before any call goes out.
import '../profile/api';
import { bookingsChanged } from './api';

export type Message = ListMessagesResponse['messages'][number];

const EVERY_MS = 4000;

/** Adds what is new, once each: a poll and a send may bring the same message. */
export function merge(had: Message[], more: Message[]) {
  const known = new Set(had.map((message) => message.id));
  const fresh = more.filter((message) => !known.has(message.id));
  if (fresh.length === 0) return had;
  return [...had, ...fresh].sort((a, b) => a.sentAt.localeCompare(b.sentAt));
}

/** Whether the server knows up to where it was read. Failing at this is not failing to show the conversation. */
async function told(id: string, upTo: string) {
  try {
    const { response } = await markRead({ path: { id }, body: { upTo } });
    // Refused for good, asking again every few seconds would change nothing.
    return response !== undefined && response.status < 500 && response.status !== 429;
  } catch {
    return false;
  }
}

/** The conversation of a booking, kept up to date while the screen is in front. */
export function useChat(id: string) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [open, setOpen] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);
  // The newest one read from the server; polls ask only for what came after.
  const last = useRef<string | undefined>(undefined);
  // Read here and not told to the server yet: it is tried again with the next poll.
  const seen = useRef<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let left = false;
      let timer: ReturnType<typeof setTimeout>;

      const poll = async () => {
        // Nobody is looking at a phone in a pocket or at a hidden tab.
        if (AppState.currentState !== 'background') {
          try {
            const { data, response } = await listMessages({
              path: { id },
              query: last.current ? { after: last.current } : {},
            });
            if (left) return;
            if (data) {
              setFailure(null);
              setOpen(data.open);
              setMessages((had) => merge(had ?? [], data.messages));
              const newest = data.messages.at(-1);
              if (newest) {
                last.current = newest.id;
                if (data.messages.some((message) => !message.mine)) seen.current = newest.id;
              }
              if (seen.current && (await told(id, seen.current))) {
                seen.current = null;
                bookingsChanged();
              }
            } else {
              setFailure(response ? 'unknown' : 'offline');
            }
          } catch {
            if (!left) setFailure('offline');
          }
        }
        // One request at a time: the next waits for this one to finish.
        if (!left) timer = setTimeout(poll, EVERY_MS);
      };

      poll();
      return () => {
        left = true;
        clearTimeout(timer);
      };
    }, [id]),
  );

  /** True when it was sent, so that the field can be emptied. */
  const send = async (body: string) => {
    try {
      const { data, response } = await sendMessage({ path: { id }, body: { body } });
      if (data) {
        setFailure(null);
        setMessages((had) => merge(had ?? [], [data]));
        return true;
      }
      if (response?.status === 409) setOpen(false);
      else setFailure(response?.status === 429 ? 'tooMany' : response ? 'unknown' : 'offline');
    } catch {
      setFailure('offline');
    }
    return false;
  };

  return { messages, open, failure, send };
}
