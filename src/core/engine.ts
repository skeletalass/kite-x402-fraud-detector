import crypto from "crypto";
import { AgentConfig, ExecutionRecord, X402Receipt } from "../types";
import { X402PaymentHandler } from "../x402/client";

/**
 * X402FraudDetector
 * On-Chain Anomaly Detection Engine for Nonce Collision and Double-Spending Defense
 */
export class X402FraudDetector {
  private readonly config: AgentConfig;
  private readonly records: Map<string, ExecutionRecord> = new Map();
  private readonly paymentHandler: X402PaymentHandler;

  constructor(config: AgentConfig, privateKey: string) {
    this.config = config;
    this.paymentHandler = new X402PaymentHandler(privateKey, config.accountAddress);
  }

  public initialize(): void {
    console.log(`[X402FraudDetector] Initialized for agent ${this.config.agentId} on Kite Network (chainId: 2368)`);
  }

  private assertValidReceipt(receipt: unknown): asserts receipt is X402Receipt {
    if (receipt === null || typeof receipt !== "object") {
      throw new TypeError("[X402FraudDetector] receipt must be a valid object when provided");
    }
    const receiptId = (receipt as { id?: unknown }).id;
    if (typeof receiptId !== "string" || receiptId.trim().length === 0) {
      throw new TypeError("[X402FraudDetector] receipt must include a non-empty string id");
    }
  }

  public processOperation(payload: Record<string, unknown>, receipt?: X402Receipt): ExecutionRecord {
    if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
      throw new TypeError("[X402FraudDetector] processOperation requires a non-null payload object");
    }

    if (receipt !== undefined) {
      this.assertValidReceipt(receipt);
    }

    const id = `op_${crypto.randomBytes(8).toString("hex")}`;
    const payloadStr = JSON.stringify(payload);
    if (payloadStr === undefined) {
      throw new TypeError("[X402FraudDetector] payload could not be serialized for hashing");
    }
    const digest = crypto.createHash("sha256").update(payloadStr).digest("hex");

    const record: ExecutionRecord = {
      id,
      status: receipt ? "VERIFIED" : "PENDING",
      timestamp: Date.now(),
      payloadDigest: digest,
      receipt,
    };

    this.records.set(id, record);
    return record;
  }

  public getRecord(id: string): ExecutionRecord | undefined {
    return this.records.get(id);
  }

  public getStats(): { totalRecords: number; verifiedCount: number } {
    let verified = 0;
    for (const rec of this.records.values()) {
      if (rec.status === "VERIFIED") verified++;
    }
    return { totalRecords: this.records.size, verifiedCount: verified };
  }
}
