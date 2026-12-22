import './AssistantPanel.css';
import { useEffect, useId, useRef, useState } from 'react';
import { SUGGESTED_RECRUITER_PROMPTS } from './prompts';
import { renderSafeAssistantMarkdown } from './responseRenderer';
import type { AssistantKnowledgeDataset } from './server/knowledgeBuilder.mjs';
import { useAssistant, type ChatApiClient } from './useAssistant';

interface AssistantPanelProps {
  open: boolean;
  isMobileSheet: boolean;
  onClose: () => void;
  knowledge: AssistantKnowledgeDataset;
  apiClient?: ChatApiClient;
}

export function AssistantPanel({
  open,
  isMobileSheet,
  onClose,
  knowledge,
  apiClient,
}: AssistantPanelProps) {
  const {
    messages,
    pending,
    activeMode,
    statusNotice,
    privacyNotice,
    resolveSources,
    sendMessage,
    stopRequest,
    clearConversation,
    retryLast,
  } = useAssistant(knowledge, apiClient);

  const [draft, setDraft] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [suggestionsExpanded, setSuggestionsExpanded] = useState(false);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);
  const titleId = useId();
  const suggestionsRegionId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const logEndRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(open);

  const hasConversation = messages.some((m) => m.role === 'user');
  const isCompactViewport = viewportHeight !== null && viewportHeight <= 560;
  const showSuggestionGrid = isCompactViewport
    ? suggestionsExpanded
    : !hasConversation || suggestionsExpanded;

  // Cancel any in-flight generation cleanly when the drawer closes while keeping completed messages
  useEffect(() => {
    if (wasOpenRef.current && !open && pending) {
      stopRequest();
    }
    if (!open) {
      setSuggestionsExpanded(false);
    }
    wasOpenRef.current = open;
  }, [open, pending, stopRequest]);

  // Adapt mobile sheet height cleanly when the software keyboard resizes visualViewport
  useEffect(() => {
    if (!open || !isMobileSheet || typeof window === 'undefined' || !window.visualViewport) {
      setViewportHeight(null);
      return;
    }
    const vv = window.visualViewport;
    const syncHeight = () => {
      setViewportHeight(Math.round(vv.height));
    };
    syncHeight();
    vv.addEventListener('resize', syncHeight);
    vv.addEventListener('scroll', syncHeight);
    return () => {
      vv.removeEventListener('resize', syncHeight);
      vv.removeEventListener('scroll', syncHeight);
    };
  }, [isMobileSheet, open]);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    logEndRef.current?.scrollIntoView({ block: 'end', behavior: 'auto' });
  }, [messages.length, pending, open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (isMobileSheet && event.key === 'Tab' && panelRef.current) {
        const focusable = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileSheet, onClose, open]);

  if (!open) return null;

  const submitDraft = () => {
    if (!draft.trim() || pending) return;
    const text = draft;
    setDraft('');
    setSuggestionsExpanded(false);
    void sendMessage(text);
  };

  const handleSelectPrompt = (query: string) => {
    if (pending) return;
    setSuggestionsExpanded(false);
    void sendMessage(query);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      // Clipboard API unavailable in restricted headless contexts
    }
  };

  const handleSourceNavigate = (href: string) => {
    if (isMobileSheet && href.startsWith('#')) {
      onClose();
    }
  };

  const modeBadgeLabel =
    activeMode === 'gemini'
      ? 'Live Gemini'
      : activeMode === 'error'
        ? 'Notice'
        : 'Portfolio Knowledge';

  return (
    <div
      className={`v2-assistant-shell ${isMobileSheet ? 'is-mobile-sheet' : 'is-desktop-drawer'}`}
      data-testid="assistant-panel-shell"
      style={
        isMobileSheet && viewportHeight
          ? { height: `${viewportHeight}px` }
          : undefined
      }
    >
      <div
        ref={panelRef}
        id="v2-assistant-dialog"
        role="dialog"
        aria-modal={isMobileSheet ? 'true' : undefined}
        aria-labelledby={titleId}
        className="v2-assistant-panel"
        data-testid="assistant-panel"
      >
        <div className="v2-assistant-head">
          <div className="v2-assistant-head-left">
            <span className="v2-assistant-avatar" aria-hidden="true">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" />
                <path d="M5 17l.9 2.1L8 20l-2.1.9L5 23l-.9-2.1L2 20l2.1-.9L5 17z" />
              </svg>
            </span>
            <div className="v2-assistant-title-wrap">
              <h2 id={titleId} className="v2-assistant-title">
                Ask Krish AI
              </h2>
              <span
                className={`v2-assistant-mode-pill is-${activeMode}`}
                data-testid="assistant-mode-pill"
              >
                {modeBadgeLabel}
              </span>
            </div>
          </div>

          <div className="v2-assistant-head-actions">
            <button
              type="button"
              className="v2-assistant-icon-btn"
              aria-label="Clear conversation"
              title="Clear conversation"
              data-testid="assistant-clear-btn"
              onClick={() => {
                setSuggestionsExpanded(false);
                clearConversation();
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6M14 11v6" />
              </svg>
            </button>
            <button
              type="button"
              className="v2-assistant-icon-btn"
              aria-label="Close Ask Krish AI assistant"
              title="Close assistant"
              data-testid="assistant-close-btn"
              onClick={onClose}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        <p className="v2-assistant-privacy" data-testid="assistant-privacy-notice">
          {privacyNotice}
        </p>

        <div
          className="v2-assistant-log"
          tabIndex={0}
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-label={`${statusNotice} Conversation history`}
          data-testid="assistant-log"
        >
          {messages.map((msg) => {
            const sources = msg.role === 'assistant' ? resolveSources(msg.sourceIds) : [];
            return (
              <article
                key={msg.id}
                className={`v2-assistant-msg is-${msg.role} ${msg.source === 'error' ? 'is-error' : ''}`}
                data-testid={`assistant-msg-${msg.role}`}
              >
                <span className="v2-sr-only">
                  {msg.role === 'user' ? 'You asked:' : 'Assistant replied:'}
                </span>

                <div className="v2-assistant-msg-body">
                  {msg.role === 'assistant' ? (
                    renderSafeAssistantMarkdown(msg.content, handleSourceNavigate)
                  ) : (
                    <p className="v2-assistant-para">{msg.content}</p>
                  )}
                </div>

                {msg.role === 'assistant' && msg.id !== 'welcome' ? (
                  <div className="v2-assistant-msg-meta">
                    <div className="v2-assistant-msg-tools">
                      <span className="v2-assistant-source-tag">
                        {msg.source === 'gemini'
                          ? `Live Gemini (${msg.model ?? 'configured'})`
                          : msg.source === 'error'
                            ? 'Notice'
                            : 'Portfolio Knowledge'}
                      </span>
                      <button
                        type="button"
                        className="v2-assistant-tool-btn"
                        data-testid={`assistant-copy-${msg.id}`}
                        onClick={() => void handleCopy(msg.id, msg.content)}
                      >
                        {copiedId === msg.id ? 'Copied' : 'Copy'}
                      </button>
                      {msg.retryable ? (
                        <button
                          type="button"
                          className="v2-assistant-tool-btn"
                          data-testid="assistant-retry-btn"
                          onClick={() => retryLast(msg.retryText)}
                        >
                          Retry
                        </button>
                      ) : null}
                    </div>

                    {sources.length > 0 ? (
                      <div
                        className="v2-assistant-citations"
                        role="group"
                        aria-label="Portfolio references"
                      >
                        {sources.map((src) => (
                          <a
                            key={src.id}
                            href={src.href}
                            className="v2-assistant-citation-pill"
                            data-testid={`assistant-source-${src.id}`}
                            onClick={() => handleSourceNavigate(src.href)}
                          >
                            {src.title}
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </article>
            );
          })}

          {pending ? (
            <div className="v2-assistant-loading" role="status" data-testid="assistant-loading">
              <span>Searching portfolio records…</span>
              <button
                type="button"
                className="v2-btn v2-btn-secondary v2-assistant-stop-btn"
                data-testid="assistant-stop-btn"
                onClick={stopRequest}
              >
                Stop
              </button>
            </div>
          ) : null}

          <div ref={logEndRef} />
        </div>

        <div className="v2-assistant-prompts-wrap">
          {hasConversation || isCompactViewport ? (
            <div className="v2-assistant-prompts-bar">
              <button
                type="button"
                className="v2-assistant-prompts-toggle"
                aria-expanded={suggestionsExpanded}
                aria-controls={suggestionsRegionId}
                data-testid="assistant-toggle-prompts-btn"
                onClick={() => setSuggestionsExpanded((prev) => !prev)}
              >
                <span>
                  {suggestionsExpanded
                    ? 'Hide suggested questions'
                    : `Suggested questions (${SUGGESTED_RECRUITER_PROMPTS.length})`}
                </span>
                <span aria-hidden="true">{suggestionsExpanded ? '▾' : '▸'}</span>
              </button>
            </div>
          ) : null}

          {showSuggestionGrid ? (
            <div
              id={suggestionsRegionId}
              className="v2-assistant-prompts-grid"
              role="group"
              aria-label="Suggested recruiter questions"
              data-testid="assistant-prompts-grid"
            >
              {SUGGESTED_RECRUITER_PROMPTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={pending}
                  className="v2-assistant-prompt-chip"
                  data-testid={item.id}
                  onClick={() => handleSelectPrompt(item.query)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <form
          className="v2-assistant-composer"
          onSubmit={(e) => {
            e.preventDefault();
            submitDraft();
          }}
        >
          <label htmlFor="v2-assistant-input" className="v2-sr-only">
            Ask a question about Krish Mistry
          </label>
          <div className="v2-assistant-composer-box">
            <textarea
              ref={inputRef}
              id="v2-assistant-input"
              rows={2}
              maxLength={600}
              value={draft}
              placeholder="Ask about NIGHTWATCH, Symphonix, internships, or skills..."
              className="v2-assistant-textarea"
              data-testid="assistant-input"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  submitDraft();
                }
              }}
            />
            <div className="v2-assistant-composer-bar">
              <span className="v2-assistant-char-count" aria-live="off">
                {draft.length}/600
              </span>
              {pending ? (
                <button
                  type="button"
                  className="v2-btn v2-btn-secondary v2-assistant-send-btn"
                  data-testid="assistant-composer-stop-btn"
                  onClick={stopRequest}
                >
                  Stop
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="v2-btn v2-btn-primary v2-assistant-send-btn"
                  data-testid="assistant-send-btn"
                >
                  Send
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AssistantPanel;
