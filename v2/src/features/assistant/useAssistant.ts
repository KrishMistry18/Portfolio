import { useCallback, useRef, useState } from 'react';
import { generateCanonicalFallback } from './server/fallbackEngine.mjs';
import type { AssistantKnowledgeDataset, AssistantSourceRecord } from './server/knowledgeBuilder.mjs';
import { retrieveCanonicalContext } from './server/retrieval.mjs';

export type AssistantResponseSource = 'gemini' | 'fallback' | 'welcome' | 'error';

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  source?: AssistantResponseSource;
  sourceIds?: string[];
  model?: string;
  notice?: string;
  retryable?: boolean;
  retryText?: string;
}

export interface ChatApiSuccess {
  reply: string;
  source: 'gemini' | 'fallback';
  sourceIds?: string[];
  model?: string;
  notice?: string;
  requestId?: string;
}

export interface ChatApiClient {
  send(
    messages: Pick<AssistantMessage, 'role' | 'content'>[],
    signal: AbortSignal
  ): Promise<ChatApiSuccess>;
}

const CLIENT_TIMEOUT_MS = 15_000;
const WELCOME_MESSAGE: AssistantMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    "Hi! I'm **Ask Krish AI**. Ask me about Krish's engineering projects (**NIGHTWATCH**, **ImpactGlobe**, **HemiSphere**, or **Symphonix** in development), internships, technical stack, leadership roles, or credentials.",
  source: 'welcome',
  sourceIds: ['profile:overview'],
};

const defaultClient: ChatApiClient = {
  async send(messages, signal) {
    const response = await fetch('/api/v2-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
      signal,
    });
    const payload = (await response.json().catch(() => ({}))) as Partial<ChatApiSuccess> & {
      error?: string;
      code?: string;
      retryAfterSeconds?: number;
    };

    if (!response.ok) {
      const err = new Error(payload.error || `Request failed with HTTP ${response.status}`) as Error & {
        status?: number;
        code?: string;
        retryAfterSeconds?: number;
        securityOrClientError?: boolean;
      };
      err.status = response.status;
      err.code = payload.code;
      err.retryAfterSeconds = payload.retryAfterSeconds;
      err.securityOrClientError =
        response.status === 400 ||
        response.status === 403 ||
        response.status === 413 ||
        response.status === 415 ||
        response.status === 429;
      throw err;
    }

    if (typeof payload.reply !== 'string' || !payload.reply.trim()) {
      throw new Error('Assistant API returned an empty reply.');
    }

    return {
      reply: payload.reply,
      source: payload.source === 'gemini' ? 'gemini' : 'fallback',
      sourceIds: Array.isArray(payload.sourceIds) ? payload.sourceIds : [],
      model: payload.model,
      notice: payload.notice,
      requestId: payload.requestId,
    };
  },
};

export function useAssistant(
  knowledge: AssistantKnowledgeDataset,
  client: ChatApiClient = defaultClient
) {
  const [messages, setMessages] = useState<AssistantMessage[]>([WELCOME_MESSAGE]);
  const [pending, setPending] = useState(false);
  const [activeMode, setActiveMode] = useState<'ready' | 'gemini' | 'fallback' | 'error'>('ready');
  const [statusNotice, setStatusNotice] = useState<string>(
    'Answers come directly from Krish’s portfolio profile.'
  );
  const [lastSubmittedText, setLastSubmittedText] = useState<string | null>(null);
  const [retryCooldownUntil, setRetryCooldownUntil] = useState<number>(0);

  const abortRef = useRef<AbortController | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const generationRef = useRef(0);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const clearPendingTimers = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const stopRequest = useCallback(() => {
    generationRef.current += 1;
    clearPendingTimers();
    setPending(false);
    setStatusNotice('Request cancelled.');
  }, [clearPendingTimers]);

  const clearConversation = useCallback(() => {
    generationRef.current += 1;
    clearPendingTimers();
    setPending(false);
    setMessages([WELCOME_MESSAGE]);
    setActiveMode('ready');
    setLastSubmittedText(null);
    setRetryCooldownUntil(0);
    setStatusNotice('Conversation cleared.');
  }, [clearPendingTimers]);

  const resolveSources = useCallback(
    (sourceIds?: readonly string[]): AssistantSourceRecord[] => {
      if (!sourceIds || sourceIds.length === 0) return [];
      const seen = new Set<string>();
      const out: AssistantSourceRecord[] = [];
      for (const id of sourceIds) {
        if (seen.has(id)) continue;
        const rec = knowledge.sourceRegistry[id];
        if (rec) {
          seen.add(id);
          out.push(rec);
        }
      }
      return out;
    },
    [knowledge.sourceRegistry]
  );

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || pending) return;
      if (trimmed.length > 600) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content: 'Please keep each question within 600 characters.',
            source: 'error',
            retryable: false,
          },
        ]);
        return;
      }

      clearPendingTimers();
      const myGen = ++generationRef.current;
      const controller = new AbortController();
      abortRef.current = controller;
      timeoutRef.current = window.setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

      const userMessage: AssistantMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: trimmed,
      };
      const baseHistory = messagesRef.current.filter((m) => m.id !== 'welcome' && m.source !== 'error');
      const requestMessages = [...baseHistory, userMessage]
        .slice(-12)
        .map(({ role, content }) => ({ role, content }));

      setLastSubmittedText(trimmed);
      setMessages((prev) => [...prev, userMessage]);
      setPending(true);
      setStatusNotice('Searching portfolio profile…');

      try {
        const res = await client.send(requestMessages, controller.signal);
        if (myGen !== generationRef.current) return;

        const botMessage: AssistantMessage = {
          id: `bot-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          source: res.source,
          sourceIds: res.sourceIds,
          model: res.model,
          notice: res.notice,
        };
        setMessages((prev) => [...prev, botMessage]);
        setActiveMode(res.source === 'gemini' ? 'gemini' : 'fallback');
        setStatusNotice(
          res.source === 'gemini'
            ? `Live Gemini (${res.model ?? 'configured'}) grounded in portfolio data`
            : res.notice ?? 'Currently answering from portfolio knowledge.'
        );
      } catch (err) {
        if (myGen !== generationRef.current) return;
        const typedErr = err as {
          name?: string;
          message?: string;
          securityOrClientError?: boolean;
          status?: number;
          retryAfterSeconds?: number;
        };

        // Security/rate-limit/validation rejections MUST NOT bypass to a fallback response
        if (typedErr?.securityOrClientError) {
          const waitSec =
            typedErr.status === 429 && typeof typedErr.retryAfterSeconds === 'number'
              ? typedErr.retryAfterSeconds
              : 0;
          if (waitSec > 0) {
            setRetryCooldownUntil(Date.now() + waitSec * 1000);
          }
          setMessages((prev) => [
            ...prev,
            {
              id: `err-${Date.now()}`,
              role: 'assistant',
              content:
                waitSec > 0
                  ? `${typedErr.message || 'Rate limit exceeded.'} Wait about ${waitSec}s before retrying.`
                  : typedErr.message || 'Unable to process this request.',
              source: 'error',
              retryable: typedErr.status === 429,
              retryText: trimmed,
            },
          ]);
          setActiveMode('error');
          setStatusNotice(
            waitSec > 0 ? `Rate limited — wait ${waitSec}s before retrying.` : `Request notice (HTTP ${typedErr.status}).`
          );
          return;
        }

        if (typedErr?.name === 'AbortError') {
          setMessages((prev) => [
            ...prev,
            {
              id: `abort-${Date.now()}`,
              role: 'assistant',
              content: 'Request stopped or timed out before completion.',
              source: 'error',
              retryable: true,
              retryText: trimmed,
            },
          ]);
          setActiveMode('error');
          setStatusNotice('Request aborted or timed out.');
          return;
        }

        // Network or 5xx API failure -> deterministic local canonical fallback (labeled transparently!)
        const retrieval = retrieveCanonicalContext(knowledge, trimmed, requestMessages);
        const fb = generateCanonicalFallback(knowledge, trimmed, retrieval, requestMessages);
        setMessages((prev) => [
          ...prev,
          {
            id: `fb-${Date.now()}`,
            role: 'assistant',
            content: fb.reply,
            source: 'fallback',
            sourceIds: fb.sourceIds,
            notice: 'Live service unavailable; currently answering from portfolio knowledge.',
          },
        ]);
        setActiveMode('fallback');
        setStatusNotice('Currently answering from portfolio knowledge.');
      } finally {
        if (myGen === generationRef.current) {
          clearPendingTimers();
          setPending(false);
        }
      }
    },
    [clearPendingTimers, client, knowledge, pending]
  );

  const retryLast = useCallback(
    (overrideText?: string) => {
      const target = overrideText ?? lastSubmittedText;
      if (!target || pending) return;
      const remainingSec = Math.ceil((retryCooldownUntil - Date.now()) / 1000);
      if (remainingSec > 0) {
        setStatusNotice(`Please wait ${remainingSec}s before retrying.`);
        return;
      }
      void sendMessage(target);
    },
    [lastSubmittedText, pending, retryCooldownUntil, sendMessage]
  );

  return {
    messages,
    pending,
    activeMode,
    statusNotice,
    resolveSources,
    sendMessage,
    stopRequest,
    clearConversation,
    retryLast,
  };
}
