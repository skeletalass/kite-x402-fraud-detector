/**
 * Core Type Definitions for kite-x402-fraud-detector
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

/**
 * Payment requirement advertised by a payee for an x402-protected resource.
 *
 * Decoded from the wire (typically base64 JSON in an HTTP `402` response) and
 * used to construct the payment the payer must settle before the resource is
 * released.
 */
export interface X402PaymentRequirement {
  /** Payment scheme discriminant; always `"x402"`. */
  scheme: "x402";
  /** Human-readable network identifier matching {@link chainId}. */
  network: "kite-testnet" | "kite-mainnet";
  /** EIP-155 chain id; `2368` for Kite Testnet. */
  chainId: number; // 2368 for Kite Testnet
  /** Address receiving the payment. */
  payee: string;
  /** Amount in the smallest unit of {@link tokenAddress} (e.g. wei). */
  amount: bigint;
  /** ERC-20 (or native) token contract address used for settlement. */
  tokenAddress: string;
  /** Single-use nonce; reused nonces indicate a replay or double-spend. */
  nonce: string;
  /** Unix timestamp (seconds) after which the requirement is no longer valid. */
  expiry: number;
}

/**
 * Proof of payment returned by a payer after settling an
 * {@link X402PaymentRequirement} on-chain.
 */
export interface X402Receipt {
  /** Unique identifier for this receipt, used for deduplication. */
  receiptId: string;
  /** Address that sent the payment. */
  payer: string;
  /** Address that received the payment; must match the requirement's payee. */
  payee: string;
  /** Amount paid, in the smallest unit of the settlement token. */
  amount: bigint;
  /** Hex-encoded signature over the receipt payload. */
  signature: string;
  /** Unix timestamp (seconds) at which the receipt was produced. */
  timestamp: number;
  /** Block the payment was included in, when known (unset until mined). */
  blockNumber?: number;
}

/**
 * Runtime configuration for a monitored agent.
 */
export interface AgentConfig {
  /** Stable identifier for the agent being monitored. */
  agentId: string;
  /** On-chain address the agent pays from. */
  accountAddress: string;
  /** JSON-RPC endpoint used to read chain state and submit settlements. */
  rpcEndpoint: string;
  /** Cumulative amount (smallest token unit) that triggers a settlement. */
  settlementThreshold: bigint;
  /** Maximum time (milliseconds) to wait for RPC or settlement responses. */
  timeoutMs: number;
}

/**
 * Lifecycle states of an {@link ExecutionRecord}.
 *
 * - `PENDING`: execution recorded, receipt not yet verified.
 * - `VERIFIED`: receipt validated against the on-chain payment.
 * - `FAILED`: verification or settlement did not complete.
 */
export type RecordStatus = "PENDING" | "VERIFIED" | "FAILED";

/**
 * Audit record for a single agent execution and its associated payment.
 */
export interface ExecutionRecord {
  /** Unique identifier for this execution record. */
  id: string;
  /** Current lifecycle state; see {@link RecordStatus}. */
  status: RecordStatus;
  /** Unix timestamp (seconds) at which the execution was recorded. */
  timestamp: number;
  /** Digest (e.g. hex SHA-256) of the executed payload, for integrity checks. */
  payloadDigest: string;
  /** Receipt proving payment, present once the payer has settled. */
  receipt?: X402Receipt;
}

/**
 * Narrows an arbitrary value to a plain object candidate for structural
 * validation.
 *
 * @param value - Untrusted value to inspect.
 * @returns `true` when `value` is a non-null object.
 */
function isObjectCandidate(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Checks that a value is a finite number, rejecting `NaN` and `±Infinity`.
 *
 * Untrusted JSON payloads can decode to non-finite numbers, which would
 * otherwise slip past a bare `typeof === "number"` check and poison
 * downstream expiry or block-height comparisons.
 *
 * @param value - Untrusted value to inspect.
 * @returns `true` when `value` is a number and `Number.isFinite(value)`.
 */
function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Type guard for {@link RecordStatus}.
 *
 * Validates that an arbitrary value is one of the known execution record
 * statuses, allowing callers to narrow untrusted input before persisting or
 * broadcasting it.
 *
 * @param value - Untrusted value, e.g. read from storage or decoded from JSON.
 * @returns `true` when `value` is a valid {@link RecordStatus} literal.
 */
export function isRecordStatus(value: unknown): value is RecordStatus {
  return value === "PENDING" || value === "VERIFIED" || value === "FAILED";
}

/**
 * Type guard for {@link X402Receipt}.
 *
 * Performs a shallow structural check on the required fields. It intentionally
 * does not verify the signature; that remains the caller's responsibility.
 * Note that `amount` must already be a `bigint`; values decoded from JSON as
 * strings or numbers will be rejected.
 *
 * @param value - Untrusted value to narrow to an {@link X402Receipt}.
 * @returns `true` when all required fields are present with the expected types.
 */
export function isX402Receipt(value: unknown): value is X402Receipt {
  if (!isObjectCandidate(value)) {
    return false;
  }

  const candidate = value;

  return (
    typeof candidate.receiptId === "string" &&
    typeof candidate.payer === "string" &&
    typeof candidate.payee === "string" &&
    typeof candidate.amount === "bigint" &&
    typeof candidate.signature === "string" &&
    isFiniteNumber(candidate.timestamp) &&
    (candidate.blockNumber === undefined ||
      isFiniteNumber(candidate.blockNumber))
  );
}

/**
 * Type guard for {@link X402PaymentRequirement}.
 *
 * Checks the required fields and the `scheme` discriminant so payment
 * requirements decoded from the wire can be safely narrowed. As with
 * {@link isX402Receipt}, `amount` must already be a `bigint`, and no
 * cryptographic or expiry validation is performed here.
 *
 * @param value - Untrusted value to narrow to an {@link X402PaymentRequirement}.
 * @returns `true` when the discriminant and all required fields match.
 */
export function isX402PaymentRequirement(
  value: unknown
): value is X402PaymentRequirement {
  if (!isObjectCandidate(value)) {
    return false;
  }

  const candidate = value;

  return (
    candidate.scheme === "x402" &&
    (candidate.network === "kite-testnet" ||
      candidate.network === "kite-mainnet") &&
    isFiniteNumber(candidate.chainId) &&
    typeof candidate.payee === "string" &&
    typeof candidate.amount === "bigint" &&
    typeof candidate.tokenAddress === "string" &&
    typeof candidate.nonce === "string" &&
    isFiniteNumber(candidate.expiry)
  );
}
