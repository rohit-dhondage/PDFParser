# InsightPDF API Contract

Complete HTTP and Server-Sent Events (SSE) contract between the React frontend ([src/api/](../src/api/)) and the Spring Boot backend gateway, verified directly against the current frontend implementation, plus a step-by-step backend build roadmap.

- **API Version**: v1 (unversioned `/api` base path)
- **Base URL**: `API_BASE_URL` (defaults to `/api`; set `VITE_API_BASE_URL=http://localhost:8080/api` to target Spring Boot directly)
- **Encoding**: UTF-8
- **IDs**: Opaque strings (UUID strings recommended, e.g., `"550e8400-e29b-41d4-a716-446655440000"`)
- **Timestamps**: ISO-8601 UTC strings (e.g., `"2026-12-30T08:49:36.000Z"`). Configure Jackson with `spring.jackson.serialization.write-dates-as-timestamps: false`.

---

## 1. Authentication & Security

### Public vs. Protected Endpoints

| Auth Required | Endpoints |
| --- | --- |
| **No** (public) | `POST /api/auth/register`, `POST /api/auth/login` |
| **Yes** (Bearer JWT) | Every other `/api/**` endpoint |

### Header Format

```http
Authorization: Bearer <jwt>
```

### Session & `401` Behavior

- On login/register, the frontend stores `token` in `localStorage["insightpdf_token"]` and `user` in `localStorage["insightpdf_user"]`.
- `logout()` in [src/api/auth.js](../src/api/auth.js) is **client-side only** (stateless JWT — no backend logout call is made in v1).
- On **any HTTP `401`** from a **protected** endpoint, [src/api/client.js](../src/api/client.js) clears both `localStorage` keys, resets React auth state, and redirects to `/login`.
- On `POST /api/auth/login` and `POST /api/auth/register`, the frontend sets `auth: false`, so a `401 INVALID_CREDENTIALS` displays the error message inline instead of triggering a redirect loop.
- **Recommended JWT claims**: `sub` (user ID), `email`, `iat`, `exp` (e.g., 24h TTL).
- **Strict ownership isolation**: Always derive the acting user from the validated JWT `sub` claim — never from query params, path params, or request bodies. Every document, mind map, and chat operation must verify ownership before returning data or mutating state.

---

## 2. Standard Error Contract (`ApiError`)

Every non-2xx HTTP response (including Spring Security `401`/`403`, validation `400`, multipart `413`, and unsupported media `415`) **must** return this JSON body:

```json
{
  "status": 400,
  "code": "VALIDATION_ERROR",
  "message": "Human-readable description of what went wrong."
}
```

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `status` | `number` | Yes | Mirrors the HTTP status code |
| `code` | `string` | Yes | Stable `UPPER_SNAKE_CASE` machine-readable code |
| `message` | `string` | Yes | User-safe message displayed directly in UI alerts and toasts |

### Error Code Catalog

| HTTP Status | `code` | When to Return |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Invalid/missing auth fields, blank chat `question`, malformed JSON |
| `400` | `FILE_REQUIRED` | Missing or empty `file` multipart field on upload |
| `401` | `INVALID_CREDENTIALS` | Wrong email or password on `POST /api/auth/login` |
| `401` | `UNAUTHORIZED` | Missing, malformed, invalid, or expired JWT on protected endpoints |
| `403` | `FORBIDDEN` | Authenticated user lacks permission (prefer `404` for unowned resource IDs to avoid leaking existence) |
| `404` | `DOCUMENT_NOT_FOUND` | Document does not exist or belongs to another user |
| `409` | `EMAIL_ALREADY_EXISTS` | Duplicate email (case-insensitive) on `POST /api/auth/register` |
| `409` | `DOCUMENT_NOT_READY` | Mind map or chat requested while document status is not `READY` |
| `413` | `FILE_TOO_LARGE` | Uploaded file exceeds 20 MB (`20971520` bytes) |
| `415` | `UNSUPPORTED_MEDIA_TYPE` | Uploaded file is not a valid PDF |
| `500` | `LLM_FAILED` | LLM timeout/failure during chat streaming (SSE `error` event) or mind map generation |
| `500` | `MINDMAP_FAILED` | Unexpected error while building/parsing mind map structure |
| `500` | `INTERNAL_ERROR` | Unhandled server error fallback (never leak stack traces) |

> **Spring Boot implementation note**: Override all default error bodies via `@RestControllerAdvice` (`MethodArgumentNotValidException`, `MaxUploadSizeExceededException`, `MissingServletRequestPartException`, `HttpMediaTypeNotSupportedException`, custom domain exceptions, fallback `Exception`) **plus** custom `AuthenticationEntryPoint` (`401`) and `AccessDeniedHandler` (`403`) in Spring Security.

---

## 3. Shared Data Models

```ts
type DocumentStatus = "UPLOADED" | "PROCESSING" | "READY" | "FAILED";

interface User {
  id: string;
  name: string;
  email: string;
}

interface AuthResponse {
  token: string;
  user: User;
}

interface Document {
  id: string;
  filename: string;
  pages: number;
  status: DocumentStatus;
  errorMessage: string | null;
  createdAt: string; // ISO-8601 UTC
}

interface Source {
  page: number;      // 1-indexed page number
  snippet: string;   // Grounding excerpt from that page
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  answered: boolean;
  sources: Source[];
  createdAt: string; // ISO-8601 UTC
}

interface MindNode {
  id: string;        // Unique across the tree (used as React key)
  label: string;
  children: MindNode[]; // Always an array ([] for leaf nodes, never null)
}

interface MindMapResponse {
  root: MindNode;
}

interface ApiError {
  status: number;
  code: string;
  message: string;
}
```

> **Critical array shape rule**: `GET /api/documents` and `GET /api/chat/{docId}/history` **must return raw JSON arrays** (`[...]`), **not** Spring `Page<T>` wrappers like `{ "content": [...], "totalElements": ... }`. Both [useDocuments.js](../src/hooks/useDocuments.js) and [ChatPage.jsx](../src/pages/ChatPage.jsx) check `Array.isArray(...)` and will silently render an empty state if wrapped.

---

## 4. Endpoint Reference

### Endpoint Summary

| Method & Path | Auth | Request | Success |
| --- | --- | --- | --- |
| `POST /api/auth/register` | No | `{ name, email, password }` | `201` `AuthResponse` |
| `POST /api/auth/login` | No | `{ email, password }` | `200` `AuthResponse` |
| `GET /api/documents` | Yes | none | `200` `Document[]` |
| `POST /api/documents` | Yes | `multipart/form-data` (`file`) | `201` `Document` |
| `GET /api/documents/{id}` | Yes | none | `200` `Document` |
| `DELETE /api/documents/{id}` | Yes | none | `204` (empty body) |
| `POST /api/documents/{id}/mindmap` | Yes | none | `200` `MindMapResponse` |
| `GET /api/chat/{docId}/history` | Yes | none | `200` `Message[]` |
| `POST /api/chat/{docId}` | Yes | `{ question }` | `200` SSE stream |

---

### 4.1 `POST /api/auth/register`

Register a new user account and immediately issue a JWT.

- **Auth**: None
- **Content-Type**: `application/json`
- **Request Body**:
  ```json
  {
    "name": "Alex Morgan",
    "email": "alex@insightpdf.io",
    "password": "password123"
  }
  ```
- **Validation Rules** (aligned with [RegisterPage.jsx](../src/pages/RegisterPage.jsx)):
  - `name`: required, trimmed length ≥ 2 (recommended max 120).
  - `email`: required, trimmed, lowercased, valid email format (unique case-insensitively).
  - `password`: required, length ≥ 6 (recommended max 128; store hashed with BCrypt/Argon2).
  - Ignore/do not require `confirmPassword` (validated client-side only).
- **Success Response**: `201 Created` (frontend accepts any `2xx`)
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Alex Morgan",
      "email": "alex@insightpdf.io"
    }
  }
  ```
- **Errors**: `400 VALIDATION_ERROR`, `409 EMAIL_ALREADY_EXISTS`

---

### 4.2 `POST /api/auth/login`

Authenticate an existing user and return a JWT.

- **Auth**: None
- **Content-Type**: `application/json`
- **Request Body**:
  ```json
  {
    "email": "alex@insightpdf.io",
    "password": "password123"
  }
  ```
- **Validation Rules** (aligned with [LoginPage.jsx](../src/pages/LoginPage.jsx)):
  - `email`: required, trimmed, lowercased, valid email format.
  - `password`: required, non-empty.
- **Success Response**: `200 OK`
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Alex Morgan",
      "email": "alex@insightpdf.io"
    }
  }
  ```
- **Errors**: `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`
  - Return the same generic message for unknown email and wrong password to avoid account enumeration.

---

### 4.3 `GET /api/documents`

List all documents owned by the authenticated user.

- **Auth**: Bearer JWT
- **Polling behavior**: [useDocuments.js](../src/hooks/useDocuments.js) calls this every **3,000 ms** *only* while at least one returned document has `status === "PROCESSING"`. Polling stops automatically once all documents are `READY` or `FAILED`.
- **Recommended sorting**: `createdAt DESC` (newest first, matching how the UI prepends newly uploaded documents).
- **Success Response**: `200 OK` (`[]` when user has no documents)
  ```json
  [
    {
      "id": "doc-uuid-1",
      "filename": "Q4_2026_Product_Strategy.pdf",
      "pages": 28,
      "status": "READY",
      "errorMessage": null,
      "createdAt": "2026-12-16T09:15:00.000Z"
    },
    {
      "id": "doc-uuid-2",
      "filename": "Annual_Financial_Summary_Draft.pdf",
      "pages": 0,
      "status": "PROCESSING",
      "errorMessage": null,
      "createdAt": "2026-12-19T04:10:00.000Z"
    },
    {
      "id": "doc-uuid-3",
      "filename": "Scanned_Legacy_Contract_1998.pdf",
      "pages": 0,
      "status": "FAILED",
      "errorMessage": "No extractable text layer found. Please upload a searchable PDF or run OCR first.",
      "createdAt": "2026-12-08T16:22:00.000Z"
    }
  ]
  ```
- **Errors**: `401 UNAUTHORIZED`

---

### 4.4 `POST /api/documents`

Upload a PDF file and enqueue asynchronous ingestion (text extraction, chunking, embedding, indexing).

- **Auth**: Bearer JWT
- **Content-Type**: `multipart/form-data`
- **Form Field**: `file` (exact field name sent via `XMLHttpRequest` in [src/api/documents.js](../src/api/documents.js) for upload progress tracking)
- **Server-side Validation**:
  - Reject missing/empty file → `400 FILE_REQUIRED`.
  - Max size: **20 MB** (`20 * 1024 * 1024` = `20971520` bytes) → `413 FILE_TOO_LARGE`.
  - Verify content type/extension **and** PDF magic bytes (`%PDF-`) → `415 UNSUPPORTED_MEDIA_TYPE`.
  - Sanitize `filename` (strip path separators, never construct filesystem paths from raw client filename; store object under UUID key).
- **Success Response**: `201 Created` (frontend accepts any `2xx`)
  ```json
  {
    "id": "doc-uuid-2",
    "filename": "Annual_Financial_Summary_Draft.pdf",
    "pages": 0,
    "status": "PROCESSING",
    "errorMessage": null,
    "createdAt": "2026-12-30T08:49:36.000Z"
  }
  ```
- **Critical status requirement**: Return `"status": "PROCESSING"` immediately on upload (not `"UPLOADED"`), because [useDocuments.js](../src/hooks/useDocuments.js) only activates polling when `doc.status === "PROCESSING"`.
- **Errors**: `400 FILE_REQUIRED`, `401 UNAUTHORIZED`, `413 FILE_TOO_LARGE`, `415 UNSUPPORTED_MEDIA_TYPE`

---

### 4.5 `GET /api/documents/{id}`

Fetch metadata for a single document owned by the authenticated user.

- **Auth**: Bearer JWT
- **Path Param**: `id` (URL-encoded string)
- **Success Response**: `200 OK` — single `Document` object
  ```json
  {
    "id": "doc-uuid-1",
    "filename": "Q4_2026_Product_Strategy.pdf",
    "pages": 28,
    "status": "READY",
    "errorMessage": null,
    "createdAt": "2026-12-16T09:15:00.000Z"
  }
  ```
- **Errors**: `401 UNAUTHORIZED`, `404 DOCUMENT_NOT_FOUND`

---

### 4.6 `DELETE /api/documents/{id}`

Delete a document and all associated artifacts owned by the authenticated user.

- **Auth**: Bearer JWT
- **Path Param**: `id` (URL-encoded string)
- **Success Response**: `204 No Content` (empty body — do not return JSON)
- **Cascade Behavior**:
  1. Delete chat messages for `{id}`.
  2. Delete cached mind map for `{id}`.
  3. Delete vector embeddings / text chunks for `{id}`.
  4. Delete stored PDF file from disk / object storage.
  5. Delete document metadata row.
  6. If ingestion is currently running for `{id}`, guard background updates so they do not fail loudly or recreate records.
- **Errors**: `401 UNAUTHORIZED`, `404 DOCUMENT_NOT_FOUND`

---

### 4.7 `POST /api/documents/{id}/mindmap`

Generate (or retrieve/regenerate) the hierarchical concept mind map for a `READY` document.

- **Auth**: Bearer JWT
- **Path Param**: `id` (URL-encoded string)
- **Request Body**: None
- **Frontend Behavior** ([ChatPage.jsx](../src/pages/ChatPage.jsx)):
  - Automatically called the first time the user opens the **Mind map** tab.
  - Called again when the user clicks **Regenerate**.
  - Tree nodes are rendered recursively by [MindMapViewer.jsx](../src/components/MindMapViewer.jsx) (`depth < 2` starts expanded; React uses `child.id` as the list `key`).
- **Success Response**: `200 OK`
  ```json
  {
    "root": {
      "id": "n_root",
      "label": "Q4 2026 Product Strategy",
      "children": [
        {
          "id": "n_1",
          "label": "Enterprise Readiness",
          "children": [
            { "id": "n_1_1", "label": "SSO & SAML 2.0", "children": [] },
            { "id": "n_1_2", "label": "Workspace Audit Logs", "children": [] }
          ]
        }
      ]
    }
  }
  ```
- **Schema Rules**:
  - Every `id` must be unique within the tree.
  - Always send `"children": []` for leaf nodes (never `null` or omitted).
  - Recommended depth: 2–3 levels, 3–6 top-level branches, concise labels (3–8 words).
- **Errors**: `401 UNAUTHORIZED`, `404 DOCUMENT_NOT_FOUND`, `409 DOCUMENT_NOT_READY`, `500 MINDMAP_FAILED` / `LLM_FAILED`

---

### 4.8 `GET /api/chat/{docId}/history`

Retrieve the full conversation history for a document owned by the authenticated user.

- **Auth**: Bearer JWT
- **Path Param**: `docId` (URL-encoded string)
- **Ordering**: Chronological (`createdAt ASC`, oldest first).
- **Success Response**: `200 OK` (`[]` when no messages exist yet)
  ```json
  [
    {
      "id": "msg-uuid-1",
      "role": "user",
      "content": "What are the top three strategic priorities for Q4 2026?",
      "answered": true,
      "sources": [],
      "createdAt": "2026-12-17T10:00:00.000Z"
    },
    {
      "id": "msg-uuid-2",
      "role": "assistant",
      "content": "The top three priorities are:\n\n1. **Enterprise readiness**\n2. **Citation accuracy**\n3. **Activation speed**",
      "answered": true,
      "sources": [
        {
          "page": 4,
          "snippet": "Three pillars anchor Q4 execution: enterprise security readiness, grounded citation precision, and instant onboarding."
        }
      ],
      "createdAt": "2026-12-17T10:00:08.000Z"
    },
    {
      "id": "msg-uuid-3",
      "role": "assistant",
      "content": "I couldn't find this in the document.",
      "answered": false,
      "sources": [],
      "createdAt": "2026-12-17T10:03:06.000Z"
    }
  ]
  ```
- **Field Notes**:
  - `role` must be lowercase `"user"` or `"assistant"`.
  - User messages use `answered: true` and `sources: []`.
  - Unanswered assistant messages use `answered: false` and `sources: []`.
  - `ChatPage.jsx` (`FormattedText`) renders `\n\n` paragraphs, `\n` line breaks, and `**bold**` only — instruct the LLM not to emit markdown tables, code fences, or `#` headings.
- **Errors**: `401 UNAUTHORIZED`, `404 DOCUMENT_NOT_FOUND`

---

### 4.9 `POST /api/chat/{docId}` (SSE Stream)

Stream a grounded RAG answer for a user question against a `READY` document.

- **Auth**: Bearer JWT
- **Path Param**: `docId` (URL-encoded string)
- **Request Headers**:
  ```http
  Authorization: Bearer <jwt>
  Content-Type: application/json
  Accept: text/event-stream
  ```
- **Request Body**:
  ```json
  {
    "question": "What are the top three strategic priorities for Q4 2026?"
  }
  ```
- **Why `POST` + `fetch()`**: The frontend uses `fetch()` + `ReadableStream` (not `EventSource`) so it can send a JSON body, attach the `Authorization` header, and cancel mid-stream via `AbortController`.
- **Pre-Stream Validation Errors** (normal HTTP non-2xx with `ApiError` JSON, returned **before** committing SSE headers):
  - `400 VALIDATION_ERROR` — missing/blank `question`
  - `401 UNAUTHORIZED` — invalid/missing JWT
  - `404 DOCUMENT_NOT_FOUND` — document missing or not owned by user
  - `409 DOCUMENT_NOT_READY` — document status is not `READY`

#### SSE Response Headers

```http
HTTP/1.1 200 OK
Content-Type: text/event-stream;charset=UTF-8
Cache-Control: no-cache
Connection: keep-alive
X-Accel-Buffering: no
```

#### Named Events

Events are separated by a blank line (`\n\n`). Comment lines beginning with `:` (e.g., `: keep-alive\n\n`) are ignored by the frontend parser.

| Event Name | Data Format | Cardinality | Purpose |
| --- | --- | --- | --- |
| `token` | Raw plain text chunk (not JSON-quoted) | 0..N | Appended to the assistant bubble in order |
| `sources` | JSON array `Source[]` | 0..1 | Sent after tokens (omit or send `[]` if unanswered) |
| `done` | JSON object `{}` | 1 (normal end) | Marks stream complete and persists turn |
| `error` | JSON object `ApiError` | 0..1 (error end) | Replaces/clears streaming bubble and shows Retry UI |

#### Wire Example — Grounded Answer

```text
event: token
data: Based on the document, the top priority is

event: token
data:  **enterprise readiness**.

event: sources
data: [{"page":4,"snippet":"Three pillars anchor Q4 execution: enterprise security readiness..."}]

event: done
data: {}

```

#### Wire Example — Unanswered (Abstention)

```text
event: token
data: I couldn't find this in the document. The report does not specify a European sales hiring budget.

event: done
data: {}

```

#### Wire Example — Mid-Stream Error

```text
event: error
data: {"status":500,"code":"LLM_FAILED","message":"The AI model timed out while processing your question. Please retry."}

```

#### Critical Frontend Parser & Spring Boot Gotchas

1. **Leading-space stripping on `data:` lines** ([src/api/chat.js](../src/api/chat.js) `dispatchSseBlock`):
   Per the SSE specification, the parser removes **one** leading space immediately after `data:`.
   - Spring's `SseEmitter.event().name("token").data(" word")` writes `data: word` (one space, **no** separator space), so the parser turns `" word"` into `"word"` — squishing words together!
   - **Fix**: Either stream chunks with **trailing** spaces (`"Based "`, `"on "`) or prefix chunks starting with a space with an extra space (`"  word"` → `" word"`).
2. **Do not JSON-quote `token` payloads**:
   Send raw text chunks. With Spring `SseEmitter`, passing a `String` uses `StringHttpMessageConverter` (raw text); passing a `List`/`Map`/POJO uses Jackson (JSON). Verify in `curl -N` that `token` data is not wrapped in `"..."`.
3. **Multi-line `token` chunks**:
   If a chunk contains `\n`, split it into multiple `data:` lines inside the same event block so the parser rejoins with `\n`. Never emit an unescaped blank line `\n\n` inside a token.
4. **Live `answered` detection**:
   During live streaming, [ChatPage.jsx](../src/pages/ChatPage.jsx) currently ignores the `done` payload and marks `answered = false` when the accumulated text includes `"couldn't find this in the document"` (case-insensitive). Ensure your abstention prompt includes that exact phrase **and** persist `answered: false` in the database so `GET /api/chat/{docId}/history` stays consistent.
5. **Client abort & Retry hygiene**:
   When the user clicks **Stop** or navigates away, `AbortController` cancels the HTTP stream. Handle `IOException` / `onCompletion` / `onTimeout` cleanly in Spring. When an `error` event occurs, the UI removes the assistant placeholder and offers **Retry** (re-sending the same `question`), so persist the user + assistant pair **only once the answer completes** (or cleanly handle abstention/error without leaving duplicate orphan user messages).
6. **Stream timeout**:
   Set an explicit `SseEmitter` timeout (e.g., `120_000L` ms) and send `event: error` with `LLM_FAILED` on timeout rather than dropping the connection silently.

---

### 4.10 Planned / Not Yet Wired Endpoints (Out of Current Frontend Scope)

These are **not** called by the current React app, so they are optional for Milestone 1, but worth planning for:

| Method & Path | Purpose | Notes |
| --- | --- | --- |
| `GET /api/documents/{id}/file` | Stream raw PDF bytes (`application/pdf`, `Content-Disposition: inline`) for the embedded PDF viewer placeholder in [ChatPage.jsx](../src/pages/ChatPage.jsx) | Because `<iframe>`/`<object>` cannot send `Authorization` headers, the frontend will fetch as a `Blob` (`URL.createObjectURL`) or request a short-lived signed URL. |
| `GET /api/auth/me` | Validate stored JWT on app boot | Currently `AuthContext` trusts `localStorage` until the first `401`. |
| `POST /api/auth/logout` | Revoke refresh/session token | Only needed if moving beyond stateless JWTs. |

---

## 5. Document Ingestion State Machine

```mermaid
stateDiagram-v2
    [*] --> PROCESSING: POST /api/documents (enqueue async job)
    PROCESSING --> READY: Text extracted, chunked, embedded & page count saved
    PROCESSING --> FAILED: Corrupt PDF, encrypted, no text layer, or pipeline error
    READY --> [*]: DELETE /api/documents/{id}
    FAILED --> [*]: DELETE /api/documents/{id}
```

- `UPLOADED` exists in the `DocumentStatus` enum for completeness, but **do not leave documents in `UPLOADED`**: the frontend only polls while `status === "PROCESSING"`.
- On `FAILED`, populate `errorMessage` with a clear, user-readable explanation (rendered directly on `DocumentCard`).
- On `READY`, set `pages` to the real 1-indexed page count (`>= 1`) and `errorMessage` to `null`.

---

## 6. Local Integration & Spring Boot Configuration Checklist

### Spring Boot (`application.yml`)

```yaml
spring:
  servlet:
    multipart:
      max-file-size: 20MB
      max-request-size: 25MB
  jackson:
    serialization:
      write-dates-as-timestamps: false
    time-zone: UTC
```

### CORS (Required if not using Vite proxy)

Allow the Vite dev origin (default `http://localhost:5173`):
- Allowed methods: `GET`, `POST`, `DELETE`, `OPTIONS`
- Allowed headers: `Authorization`, `Content-Type`, `Accept`
- No cookies required (`allowCredentials: false` when using `Authorization: Bearer`)

### Switching the Frontend from Mock to Real Backend

Create `frontend/.env.local` (or populate `frontend/src/config.js`):

```env
VITE_USE_MOCK=false
VITE_API_BASE_URL=http://localhost:8080/api
```

*(Alternatively, add a `/api` proxy to `http://localhost:8080` in [vite.config.js](../vite.config.js) and omit `VITE_API_BASE_URL`. Currently `vite.config.js` has no proxy configured.)*

---

## 7. Step-by-Step Backend Development Roadmap

Build and verify one phase at a time. Each phase unlocks a working slice of the existing React UI.

### Phase 0 — Foundation & Error Handling
- Initialize Spring Boot project (Web, Validation, Security, Data JPA / JDBC, database driver, Flyway/Liquibase).
- Configure `application.yml` (multipart `20MB`/`25MB`, Jackson ISO-8601 UTC dates, CORS).
- Implement `ApiError` record and global `@RestControllerAdvice` covering `400`, `401`, `403`, `404`, `409`, `413`, `415`, and `500`.
- **Done when**: An invalid route/body returns `{ status, code, message }` JSON instead of Spring's default error page.

### Phase 1 — Authentication (`register`, `login`, JWT filter)
- Create `users` table (`id`, `name`, `email` unique lowercase, `password_hash`, `created_at`).
- Implement `POST /api/auth/register` (`201`) and `POST /api/auth/login` (`200`) with BCrypt hashing and signed JWT generation.
- Implement JWT auth filter + custom `AuthenticationEntryPoint` (`401 UNAUTHORIZED`) and `AccessDeniedHandler` (`403 FORBIDDEN`).
- **Verify** (PowerShell / `curl.exe`):
  ```powershell
  # Windows PowerShell 5.1 (escaped quotes inside single quotes for curl.exe)
  curl.exe -i -X POST http://localhost:8080/api/auth/register `
    -H "Content-Type: application/json" `
    -d '{\"name\":\"Alex Morgan\",\"email\":\"alex@insightpdf.io\",\"password\":\"password123\"}'

  curl.exe -i http://localhost:8080/api/documents
  # Expect: HTTP 401 with {"status":401,"code":"UNAUTHORIZED","message":"..."}
  ```
- **UI unlocked**: Register, Login, ProtectedRoute, auto-redirect on `401`.

### Phase 2 — Document Metadata, Upload & File Storage
- Create `documents` table (`id`, `user_id` FK, `filename`, `storage_key`, `pages`, `status`, `error_message`, `created_at`).
- Implement pluggable storage (`LocalFileStorage` or S3/MinIO) keyed by UUID.
- Implement `GET /api/documents`, `POST /api/documents` (PDF magic-byte check, 20 MB limit, returns `PROCESSING`), `GET /api/documents/{id}`, and `DELETE /api/documents/{id}` (`204`, deletes file + row).
- Enforce `user_id` ownership on every query (`404 DOCUMENT_NOT_FOUND` if missing or unowned).
- **Verify**:
  ```powershell
  curl.exe -i -X POST http://localhost:8080/api/documents `
    -H "Authorization: Bearer $TOKEN" `
    -F "file=@sample.pdf"
  ```
- **UI unlocked**: Documents page, upload progress bar, search, delete confirmation modal.

### Phase 3 — Async PDF Ingestion & Polling
- Configure async executor (bounded thread pool or queue) triggered after upload transaction commits (`TransactionSynchronization.afterCommit` or domain event).
- Extract page-by-page text (e.g., Apache PDFBox), detect empty/scanned PDFs (`FAILED` with clear `errorMessage`), record exact `pages`, chunk text preserving 1-indexed `page` metadata, generate embeddings, and store vectors indexed by `document_id`.
- Transition status atomically: `PROCESSING` → `READY` (or `FAILED`). Guard against deleted documents mid-job.
- **UI unlocked**: Smart 3s polling pill automatically starts after upload and flips cards to `READY` or `FAILED`.

### Phase 4 — Chat History & Grounded SSE Streaming
- Create `messages` table (`id`, `document_id` FK, `role`, `content`, `answered`, `sources_json`, `created_at`).
- Implement `GET /api/chat/{docId}/history` (raw JSON array, `createdAt ASC`).
- Implement `POST /api/chat/{docId}`:
  1. Validate `question` (`400`), ownership (`404`), and `status == READY` (`409`) **before** returning `SseEmitter`.
  2. Retrieve top-k chunks scoped strictly to `docId` (page number + snippet).
  3. If no relevant context exceeds similarity threshold, stream the abstention message containing `"couldn't find this in the document"`, omit `sources`, persist `answered: false`, and emit `event: done`.
  4. Otherwise stream LLM tokens (`event: token`, handling leading-space and multi-line rules), emit `event: sources`, persist user + assistant turn (`answered: true`), and emit `event: done`.
  5. On timeout/LLM error, emit `event: error` with `{ status: 500, code: "LLM_FAILED", message }` without persisting partial failure.
- **Verify** (unbuffered):
  ```powershell
  curl.exe -N -X POST "http://localhost:8080/api/chat/$DOC_ID" `
    -H "Authorization: Bearer $TOKEN" `
    -H "Content-Type: application/json" `
    -H "Accept: text/event-stream" `
    -d '{\"question\":\"Give me a concise summary of this PDF\"}'
  ```
- **UI unlocked**: Real-time streaming chat, Stop button, Retry on error, clickable page citation chips, unanswered styling, persisted history across reloads.

### Phase 5 — Mind Map Generation
- Create `mindmaps` table (`document_id` PK/FK, `tree_json`, `updated_at`) for persistence/caching (optional: regenerate on every `POST`).
- Implement `POST /api/documents/{id}/mindmap` guarding `404` and `409 DOCUMENT_NOT_READY`.
- Request structured JSON from LLM matching `MindNode`, validate unique node `id`s and non-null `children` arrays, and fall back to `500 MINDMAP_FAILED` if invalid after retry.
- **UI unlocked**: Interactive collapsible Mind map tab and Regenerate button.

### Phase 6 — Full-Stack Hardening & PDF Viewer Follow-Up
- Add integration tests (cross-user isolation, 413/415 uploads, `409 DOCUMENT_NOT_READY`, SSE stream contract, cascade delete).
- Point `frontend` to real backend (`VITE_USE_MOCK=false`) and smoke-test all flows end-to-end in the browser.
- Optional: implement `GET /api/documents/{id}/file` and wire a real PDF renderer (e.g., `pdf.js`) into the left pane of `ChatPage.jsx`.

---

## 8. Known Frontend Coupling Notes (Keep in Mind)

| Area | Current Frontend Behavior | Backend Impact |
| --- | --- | --- |
| Status polling | Polls only while `status === "PROCESSING"` | Return `"PROCESSING"` immediately from `POST /api/documents` |
| SSE leading space | Strips 1 leading space after `data:` (SSE spec) | Avoid `data: word` losing its space; use trailing spaces or double space |
| Abstention flag | Checks live text for `"couldn't find this in the document"` | Include that phrase in abstention reply (v1.1 could pass `answered` in `event: done`) |
| Markdown subset | Renders `\n\n`, `\n`, and `**bold**` only | Keep LLM replies simple prose/numbered lists with `**bold**` |
| List responses | Expects raw arrays (`Document[]`, `Message[]`) | Do not wrap in `{ content: [...] }` |
| Dev proxy | [vite.config.js](../vite.config.js) has no `/api` proxy | Enable CORS on Spring Boot or add a Vite proxy |
