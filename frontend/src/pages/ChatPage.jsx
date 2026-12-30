import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileSearch,
  FileText,
  Network,
  PanelLeftOpen,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import {
  generateMindMap,
  getDocument,
  getHistory,
  streamAnswer,
} from '../api/index.js';
import { StatusBadge } from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import IconButton from '../components/IconButton.jsx';
import Layout from '../components/Layout.jsx';
import MindMapViewer from '../components/MindMapViewer.jsx';
import Skeleton from '../components/Skeleton.jsx';
import Spinner from '../components/Spinner.jsx';
import Tabs from '../components/Tabs.jsx';
import { useToast } from '../components/Toast.jsx';
import './ChatPage.css';

const SUGGESTED_QUESTIONS = [
  'Give me a concise summary of this PDF',
  'What are the key risks or limitations mentioned?',
  'List the top strategic priorities or takeaways',
  'What is the budget for the European sales team?',
];

function formatTime(isoString) {
  if (!isoString) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

/**
 * Safely render minimal **bold** segments and paragraphs without HTML injection.
 */
function FormattedText({ text }) {
  const paragraphs = String(text || '').split(/\n{2,}/);
  return (
    <>
      {paragraphs.map((para, pIdx) => {
        const lines = para.split('\n');
        return (
          <p key={pIdx} className="ipdf-msg__paragraph">
            {lines.map((line, lIdx) => {
              const parts = line.split(/(\*\*[^*]+\*\*)/g);
              return (
                <span key={lIdx}>
                  {parts.map((part, idx) =>
                    part.startsWith('**') && part.endsWith('**') ? (
                      <strong key={idx}>{part.slice(2, -2)}</strong>
                    ) : (
                      part
                    )
                  )}
                  {lIdx < lines.length - 1 && <br />}
                </span>
              );
            })}
          </p>
        );
      })}
    </>
  );
}

export function ChatPage() {
  const { docId } = useParams();
  const toast = useToast();

  // Document & history state
  const [doc, setDoc] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingPage, setLoadingPage] = useState(true);
  const [pageError, setPageError] = useState(null);

  // Left panel state
  const [leftTab, setLeftTab] = useState('document');
  const [activePage, setActivePage] = useState(1);
  const [activeCitation, setActiveCitation] = useState(null);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  // Mind map state
  const [mindMap, setMindMap] = useState(null);
  const [mindMapLoading, setMindMapLoading] = useState(false);
  const [mindMapError, setMindMapError] = useState(null);

  // Chat streaming state
  const [question, setQuestion] = useState('');
  const [answering, setAnswering] = useState(false);
  const [streamError, setStreamError] = useState(null);
  const [lastFailedQuestion, setLastFailedQuestion] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const abortRef = useRef(null);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Load document metadata and chat history
  const loadInitial = useCallback(async () => {
    setLoadingPage(true);
    setPageError(null);
    try {
      const [docData, historyData] = await Promise.all([
        getDocument(docId),
        getHistory(docId),
      ]);
      setDoc(docData);
      setMessages(Array.isArray(historyData) ? historyData : []);
      setActivePage(1);
      setActiveCitation(null);
    } catch (err) {
      setPageError(err);
    } finally {
      setLoadingPage(false);
    }
  }, [docId]);

  useEffect(() => {
    let active = true;
    Promise.all([getDocument(docId), getHistory(docId)])
      .then(([docData, historyData]) => {
        if (!active) return;
        setDoc(docData);
        setMessages(Array.isArray(historyData) ? historyData : []);
        setActivePage(1);
        setActiveCitation(null);
        setMindMap(null);
        setMindMapError(null);
        setPageError(null);
      })
      .catch((err) => {
        if (!active) return;
        setPageError(err);
      })
      .finally(() => {
        if (active) setLoadingPage(false);
      });

    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, [docId]);

  // Auto-scroll chat to bottom as messages arrive / stream
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, answering]);

  // Auto-grow composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(150, el.scrollHeight)}px`;
  }, [question]);

  const handleLoadMindMap = useCallback(async () => {
    setMindMapLoading(true);
    setMindMapError(null);
    try {
      const result = await generateMindMap(docId);
      setMindMap(result?.root ?? null);
    } catch (err) {
      setMindMapError(err);
      toast.error(
        err?.message || 'Unable to generate mind map.',
        'Mind map error'
      );
    } finally {
      setMindMapLoading(false);
    }
  }, [docId, toast]);

  const handleTabChange = (nextTab) => {
    setLeftTab(nextTab);
    if (nextTab === 'mindmap' && !mindMap && !mindMapLoading && !mindMapError) {
      handleLoadMindMap();
    }
  };

  const handleCitationClick = (source) => {
    setLeftTab('document');
    setActivePage(source.page);
    setActiveCitation(source);
    if (window.innerWidth <= 900) {
      setMobilePanelOpen(true);
    }
  };

  const handleCopy = async (msg) => {
    try {
      await navigator.clipboard.writeText(msg.content || '');
      setCopiedId(msg.id);
      setTimeout(() => {
        setCopiedId((current) => (current === msg.id ? null : current));
      }, 1800);
    } catch {
      toast.error('Could not copy message to clipboard.', 'Copy failed');
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setAnswering(false);
    setMessages((prev) =>
      prev.map((m) =>
        m.streaming
          ? {
              ...m,
              streaming: false,
              content: m.content || 'Response generation stopped.',
            }
          : m
      )
    );
  };

  const sendQuestion = async (rawText) => {
    const trimmed = String(rawText || '').trim();
    if (!trimmed || answering) return;

    setStreamError(null);
    setLastFailedQuestion('');
    setQuestion('');

    const userMsg = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: trimmed,
      answered: true,
      sources: [],
      createdAt: new Date().toISOString(),
    };

    const assistantId = `asst_${Date.now()}`;
    const placeholderMsg = {
      id: assistantId,
      role: 'assistant',
      content: '',
      answered: true,
      sources: [],
      createdAt: new Date().toISOString(),
      streaming: true,
    };

    setMessages((prev) => [...prev, userMsg, placeholderMsg]);
    setAnswering(true);

    const controller = new AbortController();
    abortRef.current = controller;

    await streamAnswer(docId, trimmed, {
      signal: controller.signal,
      onToken: (chunk) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: m.content + chunk } : m
          )
        );
      },
      onSources: (sources) => {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, sources } : m))
        );
      },
      onDone: () => {
        setMessages((prev) =>
          prev.map((m) => {
            if (m.id !== assistantId) return m;
            const notFound = m.content
              .toLowerCase()
              .includes("couldn't find this in the document");
            return {
              ...m,
              answered: !notFound,
              streaming: false,
            };
          })
        );
        setAnswering(false);
        abortRef.current = null;
      },
      onError: (err) => {
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        setStreamError(err);
        setLastFailedQuestion(trimmed);
        setAnswering(false);
        abortRef.current = null;
        toast.error(
          err?.message || 'Could not stream an answer.',
          'Chat error'
        );
      },
    });

    // If aborted via Stop button before onDone/onError fired
    if (controller.signal.aborted) {
      setAnswering(false);
      abortRef.current = null;
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendQuestion(question);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendQuestion(question);
    }
  };

  const totalPages = doc?.pages || 1;

  if (pageError) {
    return (
      <Layout>
        <div
          style={{
            maxWidth: 480,
            margin: 'var(--space-16) auto',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 'var(--space-4)',
          }}
        >
          <AlertCircle size={32} color="var(--color-danger)" />
          <h2>Unable to open document</h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)' }}>
            {pageError.message || 'The requested document could not be loaded.'}
          </p>
          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <Link to="/documents">
              <Button variant="secondary" iconLeft={<ArrowLeft size={15} />}>
                Back to documents
              </Button>
            </Link>
            <Button onClick={loadInitial} iconLeft={<RefreshCw size={15} />}>
              Retry
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout fluid>
      <div className="ipdf-chat-layout">
        {/* Left Panel: Document & Mind Map */}
        <aside
          className={`ipdf-doc-panel ${mobilePanelOpen ? 'ipdf-doc-panel--open' : ''}`.trim()}
          aria-label="Document workspace"
        >
          <div className="ipdf-doc-panel__header">
            <div className="ipdf-doc-panel__top">
              <Link to="/documents" className="ipdf-back-link">
                <ArrowLeft size={14} aria-hidden="true" />
                <span>All documents</span>
              </Link>
              <IconButton
                label="Close document panel"
                size="sm"
                className="ipdf-mobile-close-doc"
                onClick={() => setMobilePanelOpen(false)}
              >
                <X size={16} />
              </IconButton>
            </div>

            {loadingPage ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Skeleton width="72%" height={20} />
                <Skeleton width="40%" height={14} />
              </div>
            ) : (
              <div className="ipdf-doc-panel__title-wrap">
                <div style={{ minWidth: 0 }}>
                  <h1 className="ipdf-doc-panel__title" title={doc?.filename}>
                    {doc?.filename}
                  </h1>
                  <p className="ipdf-doc-panel__meta">
                    {doc?.pages ? `${doc.pages} pages` : 'PDF document'}
                  </p>
                </div>
                {doc?.status && <StatusBadge status={doc.status} />}
              </div>
            )}

            <Tabs
              ariaLabel="Document view"
              fullWidth
              activeId={leftTab}
              onChange={handleTabChange}
              tabs={[
                {
                  id: 'document',
                  label: 'Document',
                  icon: <FileText size={14} aria-hidden="true" />,
                },
                {
                  id: 'mindmap',
                  label: 'Mind map',
                  icon: <Network size={14} aria-hidden="true" />,
                },
              ]}
            />
          </div>

          <div className="ipdf-doc-panel__body">
            {leftTab === 'document' ? (
              <div className="ipdf-pdf-viewer">
                <div className="ipdf-pdf-toolbar">
                  <span>PDF Viewer</span>
                  <div className="ipdf-pdf-pager">
                    <IconButton
                      label="Previous page"
                      size="sm"
                      disabled={activePage <= 1}
                      onClick={() => setActivePage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft size={14} />
                    </IconButton>
                    <span>
                      Page <strong>{activePage}</strong> of {totalPages}
                    </span>
                    <IconButton
                      label="Next page"
                      size="sm"
                      disabled={activePage >= totalPages}
                      onClick={() =>
                        setActivePage((p) => Math.min(totalPages, p + 1))
                      }
                    >
                      <ChevronRight size={14} />
                    </IconButton>
                  </div>
                </div>

                <div className="ipdf-pdf-sheet">
                  <div className="ipdf-pdf-sheet__head">
                    <span>{doc?.filename || 'Document.pdf'}</span>
                    <span>p. {activePage}</span>
                  </div>

                  {activeCitation && activeCitation.page === activePage ? (
                    <div className="ipdf-citation-spotlight">
                      <div className="ipdf-citation-spotlight__label">
                        <BookOpen size={12} aria-hidden="true" />
                        <span>Highlighted citation — Page {activeCitation.page}</span>
                      </div>
                      <p className="ipdf-citation-spotlight__text">
                        &ldquo;{activeCitation.snippet}&rdquo;
                      </p>
                    </div>
                  ) : null}

                  <div className="ipdf-pdf-lines" aria-hidden="true">
                    <div className="ipdf-pdf-line" style={{ width: '92%' }} />
                    <div className="ipdf-pdf-line" style={{ width: '86%' }} />
                    <div className="ipdf-pdf-line" style={{ width: '95%' }} />
                    <div className="ipdf-pdf-line" style={{ width: '74%' }} />
                    <div className="ipdf-pdf-line" style={{ width: '88%', marginTop: 12 }} />
                    <div className="ipdf-pdf-line" style={{ width: '94%' }} />
                    <div className="ipdf-pdf-line" style={{ width: '68%' }} />
                  </div>

                  <p className="ipdf-pdf-placeholder-note">
                    <FileSearch size={15} aria-hidden="true" />
                    <span>
                      Embedded PDF renderer connects here once wired to the
                      Spring Boot file endpoint. Click any citation chip in chat
                      to jump directly to that page.
                    </span>
                  </p>
                </div>
              </div>
            ) : (
              <div className="ipdf-mm-panel">
                {mindMapLoading ? (
                  <div className="ipdf-mm-center">
                    <Spinner size="md" label="Generating mind map" />
                    <p>Generating document mind map…</p>
                  </div>
                ) : mindMapError ? (
                  <div className="ipdf-mm-center">
                    <AlertCircle size={24} color="var(--color-danger)" />
                    <p>{mindMapError.message || 'Failed to load mind map.'}</p>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={handleLoadMindMap}
                      iconLeft={<RefreshCw size={14} />}
                    >
                      Try again
                    </Button>
                  </div>
                ) : mindMap ? (
                  <>
                    <div className="ipdf-mm-toolbar">
                      <span>Interactive concept outline</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={handleLoadMindMap}
                        iconLeft={<RefreshCw size={13} />}
                      >
                        Regenerate
                      </Button>
                    </div>
                    <MindMapViewer root={mindMap} />
                  </>
                ) : (
                  <div className="ipdf-mm-center">
                    <Network size={28} />
                    <p>Visualize the structure and key concepts of this PDF.</p>
                    <Button size="sm" onClick={handleLoadMindMap}>
                      Generate mind map
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* Right Panel: AI Chat */}
        <section className="ipdf-chat-panel" aria-label="Chat with document">
          <div className="ipdf-chat-topbar">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setMobilePanelOpen(true)}
              iconLeft={<PanelLeftOpen size={14} aria-hidden="true" />}
            >
              Document
            </Button>
            <span className="ipdf-chat-topbar__title">
              {doc?.filename || 'Chat'}
            </span>
          </div>

          <div
            className="ipdf-chat-messages"
            role="log"
            aria-live="polite"
            aria-label="Conversation messages"
          >
            {loadingPage ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <Skeleton width="52%" height={46} variant="rect" style={{ alignSelf: 'flex-end' }} />
                <Skeleton width="74%" height={112} variant="rect" />
                <Skeleton width="44%" height={42} variant="rect" style={{ alignSelf: 'flex-end' }} />
              </div>
            ) : messages.length === 0 ? (
              <div className="ipdf-chat-welcome">
                <div className="ipdf-chat-welcome__icon" aria-hidden="true">
                  <Sparkles size={24} />
                </div>
                <h2 className="ipdf-chat-welcome__title">
                  Ask anything about this PDF
                </h2>
                <p className="ipdf-chat-welcome__desc">
                  Get grounded answers with clickable page citations, or pick a
                  starter prompt below.
                </p>
                <div className="ipdf-suggestions">
                  {SUGGESTED_QUESTIONS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="ipdf-suggestion-chip"
                      onClick={() => sendQuestion(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                const isUnanswered = !isUser && msg.answered === false && !msg.streaming;
                const isThinking = !isUser && msg.streaming && !msg.content;

                return (
                  <article
                    key={msg.id}
                    className={[
                      'ipdf-msg',
                      isUser ? 'ipdf-msg--user' : 'ipdf-msg--assistant',
                      isUnanswered ? 'ipdf-msg--unanswered' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <div className="ipdf-msg__bubble">
                      {isUnanswered && (
                        <div className="ipdf-msg__unanswered-tag">
                          <FileSearch size={13} aria-hidden="true" />
                          <span>Not found in document</span>
                        </div>
                      )}

                      {isThinking ? (
                        <div
                          className="ipdf-typing-dots"
                          role="status"
                          aria-label="Assistant is typing"
                        >
                          <span />
                          <span />
                          <span />
                        </div>
                      ) : (
                        <>
                          <FormattedText text={msg.content} />
                          {msg.streaming && (
                            <span
                              className="ipdf-stream-caret"
                              aria-hidden="true"
                            />
                          )}
                        </>
                      )}

                      {!isUser && Array.isArray(msg.sources) && msg.sources.length > 0 && (
                        <div className="ipdf-sources">
                          <span className="ipdf-sources__label">Sources</span>
                          {msg.sources.map((src, idx) => {
                            const isActive =
                              activeCitation?.page === src.page &&
                              activeCitation?.snippet === src.snippet &&
                              leftTab === 'document';
                            return (
                              <button
                                key={`${src.page}-${idx}`}
                                type="button"
                                className={`ipdf-source-chip ${isActive ? 'ipdf-source-chip--active' : ''}`.trim()}
                                title={src.snippet}
                                onClick={() => handleCitationClick(src)}
                              >
                                p. {src.page}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="ipdf-msg__meta">
                      <span>{formatTime(msg.createdAt)}</span>
                      {!isUser && !msg.streaming && msg.content && (
                        <button
                          type="button"
                          className="ipdf-copy-btn"
                          onClick={() => handleCopy(msg)}
                          aria-label="Copy assistant response"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check size={12} />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy size={12} />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}

            {streamError && (
              <div className="ipdf-chat-error" role="alert">
                <span className="ipdf-chat-error__msg">
                  <AlertCircle size={15} aria-hidden="true" />
                  <span>
                    {streamError.message || 'Failed to generate a response.'}
                  </span>
                </span>
                {lastFailedQuestion && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => sendQuestion(lastFailedQuestion)}
                    iconLeft={<RefreshCw size={13} />}
                  >
                    Retry
                  </Button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <form className="ipdf-composer" onSubmit={handleSubmit}>
            <div className="ipdf-composer__box">
              <textarea
                ref={textareaRef}
                rows={1}
                className="ipdf-composer__input"
                placeholder={
                  answering
                    ? 'Waiting for answer…'
                    : 'Ask a question about this PDF…'
                }
                aria-label="Ask a question"
                value={question}
                disabled={answering || loadingPage}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={handleKeyDown}
              />

              {answering ? (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleStop}
                  iconLeft={<Square size={12} fill="currentColor" />}
                  aria-label="Stop generating"
                >
                  Stop
                </Button>
              ) : (
                <Button
                  type="submit"
                  size="sm"
                  disabled={!question.trim() || loadingPage}
                  iconRight={<Send size={14} aria-hidden="true" />}
                  aria-label="Send message"
                >
                  Send
                </Button>
              )}
            </div>
            <p className="ipdf-composer__hint">
              Press Enter to send, Shift+Enter for a new line.
            </p>
          </form>
        </section>
      </div>
    </Layout>
  );
}

export default ChatPage;
