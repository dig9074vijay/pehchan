import { HttpMethod } from '../enums/HttpEnums';

/**
 * Describes an outgoing HTTP request.
 * The base class pre-populates sensible defaults (endpoint path, default headers)
 * and passes the object to the concrete client's `build*Request` method, which
 * mutates or replaces fields as needed before the request is dispatched.
 */
export interface HttpRequest {
  /** Full path or URL — pre-set to the relevant `config.endPoints` value */
  path: string;
  method: HttpMethod;
  /** Headers — pre-set to `config.headers`; override or extend per-provider */
  headers: Record<string, string>;
  data?: unknown;
  params?: Record<string, string>;
}
