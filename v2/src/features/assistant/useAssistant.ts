import { useCallback, useState } from 'react';
import { profileData } from '../../data/profile';
import { generateCanonicalFallbackReply } from './knowledgeAdapter';

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatApiClient {
  send(messages: Pick<AssistantMessage, 'role' | 'content'>[]): Promise<string>;
}

const defaultClient: ChatApiClient = {
  async send(messages) {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
    });
    if (!response.ok) {
      throw new Error(`Chat API returned HTTP ${response.status}`);
    }
    const payload = (await response.json()) as { reply?: string };
    if (!payload.reply) {
      throw new Error('Chat API response missing reply field');
    }
    return payload.reply;
  },
};

export function useAssistant(client: ChatApiClient = defaultClient) {
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hi! I use ${profileData.profile.name}'s canonical verified profile data.`,
    },
  ]);
  const [pending, setPending] = useState(false);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || pending) return;

      const userMessage: AssistantMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: trimmed,
      };
      const nextHistory = [...messages, userMessage];
      setMessages(nextHistory);
      setPending(true);

      try {
        const reply = await client.send(
          nextHistory.map(({ role, content }) => ({ role, content }))
        );
        setMessages((prev) => [
          ...prev,
          { id: `bot-${Date.now()}`, role: 'assistant', content: reply },
        ]);
      } catch {
        const fallback = generateCanonicalFallbackReply(trimmed, profileData);
        setMessages((prev) => [
          ...prev,
          { id: `bot-${Date.now()}`, role: 'assistant', content: fallback },
        ]);
      } finally {
        setPending(false);
      }
    },
    [client, messages, pending]
  );

  return { messages, pending, sendMessage };
}
