/**
 * @file Shared JSDoc typedefs matching the Spring Boot backend API contract.
 * See docs/API_CONTRACT.md for the full HTTP and SSE specification.
 */

/**
 * @typedef {'UPLOADED' | 'PROCESSING' | 'READY' | 'FAILED'} DocumentStatus
 */

/**
 * @typedef {Object} User
 * @property {string} id
 * @property {string} name
 * @property {string} email
 */

/**
 * @typedef {Object} AuthResponse
 * @property {string} token
 * @property {User} user
 */

/**
 * @typedef {Object} Document
 * @property {string} id
 * @property {string} filename
 * @property {number} pages
 * @property {DocumentStatus} status
 * @property {string | null} errorMessage
 * @property {string} createdAt - ISO-8601 timestamp string
 */

/**
 * @typedef {Object} Source
 * @property {number} page
 * @property {string} snippet
 */

/**
 * @typedef {Object} Message
 * @property {string} id
 * @property {'user' | 'assistant'} role
 * @property {string} content
 * @property {boolean} answered
 * @property {Source[]} sources
 * @property {string} createdAt - ISO-8601 timestamp string
 */

/**
 * @typedef {Object} MindNode
 * @property {string} id
 * @property {string} label
 * @property {MindNode[]} children
 */

/**
 * @typedef {Object} MindMapResponse
 * @property {MindNode} root
 */

/**
 * @typedef {Object} ApiError
 * @property {number} status
 * @property {string} code
 * @property {string} message
 */

/**
 * @typedef {Object} StreamAnswerCallbacks
 * @property {(token: string) => void} [onToken]
 * @property {(sources: Source[]) => void} [onSources]
 * @property {() => void} [onDone]
 * @property {(error: ApiError) => void} [onError]
 * @property {AbortSignal} [signal]
 */

export {};
