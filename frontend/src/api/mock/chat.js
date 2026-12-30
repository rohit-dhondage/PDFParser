import { createApiError } from '../client.js';
import { SEED_CHAT_HISTORY, delay, randomLatency } from './data.js';

const histories = Object.fromEntries(
  Object.entries(SEED_CHAT_HISTORY).map(([k, v]) => [k, v.map((m) => ({ ...m }))])
);

function buildMockReply(question) {
  const q = question.toLowerCase();

  if (q.includes('simulate error') || q.includes('trigger error')) {
    return { type: 'error' };
  }

  if (
    q.includes('weather') ||
    q.includes('stock price') ||
    q.includes('salary') ||
    q.includes('not in') ||
    q.includes('europe')
  ) {
    return {
      type: 'unanswered',
      text:
        "I couldn't find this in the document. Try rephrasing your question or asking about topics directly covered in the uploaded PDF.",
      sources: [],
    };
  }

  if (q.includes('summary') || q.includes('summarize') || q.includes('overview')) {
    return {
      type: 'answered',
      text:
        'This document outlines the core goals, architecture decisions, and measurable targets for the upcoming release cycle. Key themes include improving retrieval accuracy with hybrid search, tightening security posture with envelope encryption, and streamlining onboarding so users reach their first cited insight in seconds.\n\nOverall, the roadmap prioritizes reliability and verifiable citations over ungrounded generation.',
      sources: [
        {
          page: 2,
          snippet:
            'Executive overview summarizing key objectives, milestones, and measurable KPIs for the quarter.',
        },
        {
          page: 9,
          snippet:
            'Reliability and citation transparency remain the primary evaluation criteria for every AI feature.',
        },
      ],
    };
  }

  if (q.includes('risk') || q.includes('challenge') || q.includes('limit')) {
    return {
      type: 'answered',
      text:
        'The document highlights three main risks:\n\n1. **Latency spikes** during peak PDF ingestion when large scanned reports enter the queue.\n2. **False-positive citations** when short tables or footnotes span across page boundaries.\n3. **Enterprise compliance delays** if automated audit log exports slip behind schedule.',
      sources: [
        {
          page: 16,
          snippet:
            'Large multi-column PDFs and scanned tables introduce ingestion latency and chunk-boundary drift.',
        },
        {
          page: 23,
          snippet:
            'Automated audit export readiness is a gating dependency for enterprise contract renewals.',
        },
      ],
    };
  }

  return {
    type: 'answered',
    text:
      'According to the relevant sections of this PDF, the team recommends approaching this incrementally with measurable checkpoints. Specifically, the report emphasizes grounding every output in verifiable source passages, maintaining predictable response latency, and continuously monitoring evaluation metrics after rollout.',
    sources: [
      {
        page: 6,
        snippet:
          'Incremental rollouts paired with automated evaluation gates minimize regression risk.',
      },
      {
        page: 14,
        snippet:
          'Every generated response should reference page-level passages users can verify directly.',
      },
    ],
  };
}

export async function getHistory(docId) {
  await delay(randomLatency(280, 560));
  return (histories[docId] ?? []).map((msg) => ({ ...msg }));
}

export async function streamAnswer(
  docId,
  question,
  { onToken, onSources, onDone, onError, signal } = {}
) {
  const userMsg = {
    id: `msg_${Date.now()}_u`,
    role: 'user',
    content: question,
    answered: true,
    sources: [],
    createdAt: new Date().toISOString(),
  };
  histories[docId] = [...(histories[docId] ?? []), userMsg];

  const reply = buildMockReply(question);

  try {
    // Brief pause before first token to showcase the typing indicator.
    await delay(randomLatency(420, 760), signal);

    if (reply.type === 'error') {
      onError?.(
        createApiError(
          500,
          'LLM_FAILED',
          'The AI model timed out while processing your question. Please retry.'
        )
      );
      return;
    }

    const words = reply.text.split(/(\s+)/);
    let accumulated = '';
    for (let i = 0; i < words.length; i += 2) {
      if (signal?.aborted) return;
      const chunk = words.slice(i, i + 2).join('');
      accumulated += chunk;
      onToken?.(chunk);
      await delay(28 + Math.random() * 24, signal);
    }

    if (reply.sources.length > 0) {
      onSources?.(reply.sources);
    }

    histories[docId] = [
      ...(histories[docId] ?? []),
      {
        id: `msg_${Date.now()}_a`,
        role: 'assistant',
        content: accumulated,
        answered: reply.type !== 'unanswered',
        sources: reply.sources,
        createdAt: new Date().toISOString(),
      },
    ];

    onDone?.();
  } catch (err) {
    if (err?.name === 'AbortError') return;
    onError?.(
      createApiError(
        500,
        'STREAM_INTERRUPTED',
        'Mock stream interrupted unexpectedly.'
      )
    );
  }
}
