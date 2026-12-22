/**
 * Core Type Definitions for kite-x402-fraud-detector
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

export interface X402PaymentRequirement {
  scheme: "x402";
  network: "kite-testnet" | "kite-mainnet";
  chainId: number; // 2368 for Kite Testnet
  payee: string;
  amount: bigint;
  tokenAddress: string;
  nonce: string;
  expiry: number;
}

export interface X402Receipt {
  receiptId: string;
  payer: string;
  payee: string;
  amount: bigint;
  signature: string;
  timestamp: number;
  blockNumber?: number;
}

export interface AgentConfig {
  agentId: string;
  accountAddress: string;
  rpcEndpoint: string;
  settlementThreshold: bigint;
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

export interface ExecutionRecord {
  id: string;
  status: RecordStatus;
  timestamp: number;
  payloadDigest: string;
  receipt?: X402Receipt;
}

/**
 * Type guard for {@link RecordStatus}.
 *
 * Validates that an arbitrary value is one of the known execution record
 * statuses, allowing callers to narrow untrusted input before persisting or
 * broadcasting it.
 */
export function isRecordStatus(value: unknown): value is RecordStatus {
  return value === "PENDING" || value === "VERIFIED" || value === "FAILED";
}

/**
 * Type guard for {@link X402Receipt}.
 *
 * Performs a shallow structural check on the required fields. It intentionally
 * does not verify the signature; that remains the caller's responsibility.
 */
export function isX402Receipt(value: unknown): value is X402Receipt {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.receiptId === "string" &&
    typeof candidate.payer === "string" &&
    typeof candidate.payee === "string" &&
    typeof candidate.amount === "bigint" &&
    typeof candidate.signature === "string" &&
    typeof candidate.timestamp === "number" &&
    (candidate.blockNumber === undefined ||
      typeof candidate.blockNumber === "number")
  );
}

/**
 * Type guard for {@link X402PaymentRequirement}.
 *
 * Checks the required fields and the `scheme` discriminant so payment
 * requirements decoded from the wire can be safely narrowed.
 */
export function isX402PaymentRequirement(
  value: unknown
): value is X402PaymentRequirement {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    candidate.scheme === "x402" &&
    (candidate.network === "kite-testnet" ||
      candidate.network === "kite-mainnet") &&
    typeof candidate.chainId === "number" &&
    typeof candidate.payee === "string" &&
    typeof candidate.amount === "bigint" &&
    typeof candidate.tokenAddress === "string" &&
    typeof candidate.nonce === "string" &&
    typeof candidate.expiry === "number"
  );
}
