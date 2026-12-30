import {
  API_BASE_URL,
  apiRequest,
  buildHeaders,
  createApiError,
  handleUnauthorized,
  parseErrorResponse,
} from './client.js';

/**
 * Fetch chat history for a document.
 * GET /api/chat/{docId}/history
 * @param {string} docId
 * @returns {Promise<import('./types.js').Message[]>}
 */
export function getHistory(docId) {
  return apiRequest(`/chat/${encodeURIComponent(docId)}/history`, {
    method: 'GET',
  });
}

/**
 * Parse a single SSE event block (separated by a blank line) and dispatch it.
 * Supports named events: "token", "sources", "done", "error".
 *
 * @param {string} rawBlock
 * @param {import('./types.js').StreamAnswerCallbacks} callbacks
 * @returns {boolean} True if stream finished via "done" or "error"
 */
function dispatchSseBlock(rawBlock, { onToken, onSources, onDone, onError }) {
  if (!rawBlock.trim()) return false;

  let eventName = 'message';
  const dataLines = [];

  for (const line of rawBlock.split('\n')) {
    if (!line || line.startsWith(':')) continue; // Ignore comments/keep-alives
    const colonIdx = line.indexOf(':');
    const field = colonIdx === -1 ? line : line.slice(0, colonIdx);
    let value = colonIdx === -1 ? '' : line.slice(colonIdx + 1);
    if (value.startsWith(' ')) value = value.slice(1);

    if (field === 'event') {
      eventName = value.trim();
    } else if (field === 'data') {
      dataLines.push(value);
    }
  }

  const data = dataLines.join('\n');

  switch (eventName) {
    case 'token':
      onToken?.(data);
      return false;

    case 'sources':
      try {
        const parsed = JSON.parse(data);
        onSources?.(Array.isArray(parsed) ? parsed : []);
      } catch {
        onSources?.([]);
      }
      return false;

    case 'done':
      onDone?.();
      return true;

    case 'error': {
      let errPayload = null;
      try {
        errPayload = JSON.parse(data);
      } catch {
        errPayload = null;
      }
      onError?.(
        createApiError(
          errPayload?.status ?? 500,
          errPayload?.code ?? 'LLM_FAILED',
          errPayload?.message ?? (data || 'Failed to generate an answer.')
        )
      );
      return true;
    }

    default:
      return false;
  }
}

/**
 * Stream an AI answer via POST /api/chat/{docId} using fetch() + ReadableStream.
 * We intentionally do not use EventSource because EventSource cannot send POST
 * bodies or Authorization Bearer headers.
 *
 * @param {string} docId
 * @param {string} question
 * @param {import('./types.js').StreamAnswerCallbacks} callbacks
 * @returns {Promise<void>}
 */
export async function streamAnswer(
  docId,
  question,
  { onToken, onSources, onDone, onError, signal } = {}
) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/chat/${encodeURIComponent(docId)}`, {
      method: 'POST',
      headers: buildHeaders(
        {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        true
      ),
      body: JSON.stringify({ question }),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') return;
    onError?.(
      createApiError(
        0,
        'NETWORK_ERROR',
        'Unable to reach the server. Please check your connection.'
      )
    );
    return;
  }

  if (response.status === 401) {
    const error = await parseErrorResponse(response);
    handleUnauthorized();
    onError?.(error);
    return;
  }

  if (!response.ok) {
    const error = await parseErrorResponse(response);
    onError?.(error);
    return;
  }

  if (!response.body) {
    onError?.(
      createApiError(
        response.status,
        'STREAM_UNAVAILABLE',
        'Streaming response body is unavailable in this browser.'
      )
    );
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let terminated = false;

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');

      // SSE events are delimited by a blank line ("\n\n")
      let boundaryIndex;
      while ((boundaryIndex = buffer.indexOf('\n\n')) !== -1) {
        const block = buffer.slice(0, boundaryIndex);
        buffer = buffer.slice(boundaryIndex + 2);
        if (
          dispatchSseBlock(block, { onToken, onSources, onDone, onError })
        ) {
          terminated = true;
          break;
        }
      }

      if (terminated) {
        await reader.cancel().catch(() => {});
        break;
      }
    }

    // Flush any trailing block if the server closed without "\n\n"
    if (!terminated && buffer.trim()) {
      terminated = dispatchSseBlock(buffer, {
        onToken,
        onSources,
        onDone,
        onError,
      });
    }

    if (!terminated) {
      onDone?.();
    }
  } catch (err) {
    if (err?.name === 'AbortError') return;
    onError?.(
      createApiError(
        0,
        'STREAM_INTERRUPTED',
        'The response stream was interrupted. Please try again.'
      )
    );
  } finally {
    reader.releaseLock?.();
  }
}
