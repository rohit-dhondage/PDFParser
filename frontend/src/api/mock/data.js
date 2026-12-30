/**
 * Seed data for the mock API layer.
 * Never import this file from pages or components — always go through src/api/index.js.
 */

export const SEED_USER = {
  id: 'usr_demo_01',
  name: 'Alex Morgan',
  email: 'alex@insightpdf.io',
};

/** @type {import('../types.js').Document[]} */
export const SEED_DOCUMENTS = [
  {
    id: 'doc_101',
    filename: 'Q4_2026_Product_Strategy.pdf',
    pages: 28,
    status: 'READY',
    errorMessage: null,
    createdAt: '2026-12-16T09:15:00.000Z',
  },
  {
    id: 'doc_102',
    filename: 'Enterprise_Security_Architecture.pdf',
    pages: 42,
    status: 'READY',
    errorMessage: null,
    createdAt: '2026-12-14T14:40:00.000Z',
  },
  {
    id: 'doc_103',
    filename: 'Research_RAG_Evaluation_Benchmarks.pdf',
    pages: 16,
    status: 'READY',
    errorMessage: null,
    createdAt: '2026-12-11T11:05:00.000Z',
  },
  {
    id: 'doc_104',
    filename: 'Annual_Financial_Summary_Draft.pdf',
    pages: 19,
    status: 'PROCESSING',
    errorMessage: null,
    createdAt: '2026-12-19T04:10:00.000Z',
  },
  {
    id: 'doc_105',
    filename: 'Scanned_Legacy_Contract_1998.pdf',
    pages: 0,
    status: 'FAILED',
    errorMessage:
      'No extractable text layer found. Please upload a searchable PDF or run OCR first.',
    createdAt: '2026-12-08T16:22:00.000Z',
  },
];

/** @type {Record<string, import('../types.js').Message[]>} */
export const SEED_CHAT_HISTORY = {
  doc_101: [
    {
      id: 'msg_101_1',
      role: 'user',
      content: 'What are the top three strategic priorities for Q4 2026?',
      answered: true,
      sources: [],
      createdAt: '2026-12-17T10:00:00.000Z',
    },
    {
      id: 'msg_101_2',
      role: 'assistant',
      content:
        'Based on the executive summary, the top three strategic priorities for Q4 2026 are:\n\n1. **Enterprise readiness** — shipping SSO/SAML, audit logs, and SOC 2 Type II controls to unlock mid-market renewals.\n2. **Citation accuracy** — reducing hallucinated page references by 40% through hybrid dense + BM25 retrieval.\n3. **Activation speed** — cutting average time-to-first-insight after PDF upload from 90 seconds to under 20 seconds.',
      answered: true,
      sources: [
        {
          page: 4,
          snippet:
            'Three pillars anchor Q4 execution: enterprise security readiness, grounded citation precision, and instant onboarding.',
        },
        {
          page: 12,
          snippet:
            'Hybrid retrieval combining BM25 lexical scoring with semantic embeddings targets a 40% drop in unsupported claims.',
        },
        {
          page: 19,
          snippet:
            'Streaming ingestion pipeline aims to reduce time-to-first-insight from 90s to under 20s.',
        },
      ],
      createdAt: '2026-12-17T10:00:08.000Z',
    },
    {
      id: 'msg_101_3',
      role: 'user',
      content: 'What is the approved hiring budget for the European sales team?',
      answered: true,
      sources: [],
      createdAt: '2026-12-17T10:03:00.000Z',
    },
    {
      id: 'msg_101_4',
      role: 'assistant',
      content:
        "I couldn't find this in the document. The strategy report covers product initiatives, engineering headcount targets, and North America enterprise GTM metrics, but it does not specify a European sales hiring budget.",
      answered: false,
      sources: [],
      createdAt: '2026-12-17T10:03:06.000Z',
    },
  ],
  doc_102: [
    {
      id: 'msg_102_1',
      role: 'user',
      content: 'How are uploaded PDFs encrypted at rest and in transit?',
      answered: true,
      sources: [],
      createdAt: '2026-12-15T15:10:00.000Z',
    },
    {
      id: 'msg_102_2',
      role: 'assistant',
      content:
        'All uploaded PDFs are protected with **TLS 1.3** in transit between client, API gateway, and object storage. At rest, files and vector embeddings are encrypted using **AES-256-GCM** with tenant-scoped envelope keys rotated every 90 days.',
      answered: true,
      sources: [
        {
          page: 7,
          snippet:
            'External and internal service traffic enforces TLS 1.3 with strict cipher suites.',
        },
        {
          page: 14,
          snippet:
            'Stored PDFs and chunk embeddings use AES-256-GCM envelope encryption with 90-day KMS rotation.',
        },
      ],
      createdAt: '2026-12-15T15:10:07.000Z',
    },
  ],
};

/** @type {Record<string, import('../types.js').MindNode>} */
export const SEED_MINDMAPS = {
  doc_101: {
    id: 'n_root',
    label: 'Q4 2026 Product Strategy',
    children: [
      {
        id: 'n_1',
        label: 'Enterprise Readiness',
        children: [
          { id: 'n_1_1', label: 'SSO & SAML 2.0', children: [] },
          { id: 'n_1_2', label: 'Workspace Audit Logs', children: [] },
          { id: 'n_1_3', label: 'SOC 2 Type II Controls', children: [] },
        ],
      },
      {
        id: 'n_2',
        label: 'Citation Accuracy',
        children: [
          { id: 'n_2_1', label: 'Hybrid BM25 + Vector Search', children: [] },
          { id: 'n_2_2', label: 'Passage Grounding Score', children: [] },
          { id: 'n_2_3', label: 'Unanswered Abstention', children: [] },
        ],
      },
      {
        id: 'n_3',
        label: 'Onboarding & Activation',
        children: [
          { id: 'n_3_1', label: 'Streaming PDF Ingestion', children: [] },
          { id: 'n_3_2', label: 'Sub-20s First Insight', children: [] },
          { id: 'n_3_3', label: 'Suggested Starter Prompts', children: [] },
        ],
      },
      {
        id: 'n_4',
        label: 'Success Metrics',
        children: [
          { id: 'n_4_1', label: '92% Citation Precision', children: [] },
          { id: 'n_4_2', label: '35% Faster Review Time', children: [] },
        ],
      },
    ],
  },
  doc_102: {
    id: 's_root',
    label: 'Enterprise Security Architecture',
    children: [
      {
        id: 's_1',
        label: 'Transport & Storage',
        children: [
          { id: 's_1_1', label: 'TLS 1.3 Everywhere', children: [] },
          { id: 's_1_2', label: 'AES-256-GCM Encryption', children: [] },
          { id: 's_1_3', label: '90-Day KMS Key Rotation', children: [] },
        ],
      },
      {
        id: 's_2',
        label: 'Identity & Access',
        children: [
          { id: 's_2_1', label: 'JWT Bearer Tokens', children: [] },
          { id: 's_2_2', label: 'Tenant Isolation Policies', children: [] },
          { id: 's_2_3', label: 'Least-Privilege IAM', children: [] },
        ],
      },
      {
        id: 's_3',
        label: 'Compliance & Auditing',
        children: [
          { id: 's_3_1', label: 'Immutable Access Logs', children: [] },
          { id: 's_3_2', label: 'GDPR Right-to-Delete', children: [] },
        ],
      },
    ],
  },
};

export const GENERIC_MINDMAP = (title) => ({
  id: 'g_root',
  label: title.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '),
  children: [
    {
      id: 'g_1',
      label: 'Executive Summary',
      children: [
        { id: 'g_1_1', label: 'Core Objectives', children: [] },
        { id: 'g_1_2', label: 'Key Takeaways', children: [] },
      ],
    },
    {
      id: 'g_2',
      label: 'Primary Findings',
      children: [
        { id: 'g_2_1', label: 'Evidence & Metrics', children: [] },
        { id: 'g_2_2', label: 'Comparative Analysis', children: [] },
      ],
    },
    {
      id: 'g_3',
      label: 'Risks & Open Questions',
      children: [
        { id: 'g_3_1', label: 'Dependencies', children: [] },
        { id: 'g_3_2', label: 'Next Steps', children: [] },
      ],
    },
  ],
});

export function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const err = new Error('Aborted');
      err.name = 'AbortError';
      reject(err);
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        const err = new Error('Aborted');
        err.name = 'AbortError';
        reject(err);
      },
      { once: true }
    );
  });
}

export function randomLatency(min = 320, max = 780) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
