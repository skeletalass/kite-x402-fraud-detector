# kite-x402-fraud-detector

[![KiteAI Ecosystem](https://img.shields.io/badge/Ecosystem-KiteAI-blue.svg)](https://gokite.ai)
[![Protocol](https://img.shields.io/badge/Protocol-x402-purple.svg)](https://x402.org)
[![Network](https://img.shields.io/badge/Network-Kite_Testnet_(2368)-green.svg)](https://rpc-testnet.gokite.ai)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> On-Chain Anomaly Detection Engine for Nonce Collision and Double-Spending Defense

---

## 🌟 Overview

**`kite-x402-fraud-detector`** is an open-source, production-grade protocol component designed for the **KiteAI** autonomous agent economy. Built directly on top of the **HTTP 402 (x402)** micro-settlement standard and Kite Chain (`eip155:2368`), this module provides seamless, cryptographic payment verification, state synchronization, and verifiable computation for decentralized AI agents.

### 🎯 Key Highlights
* **Native x402 Integration**: Out-of-the-box support for RFC-compliant HTTP 402 payment challenges and instantaneous signed receipt generation.
* **Autonomous Agent Readiness**: Designed for unattended AI worker swarms, orchestrators, and automated DeFi / DePIN pipelines.
* **Tamper-Resistant Verification**: Cryptographically anchored digests ensuring data integrity across high-concurrency RPC invocations.
* **Zero External Bloat**: Clean TypeScript architecture with minimal dependencies, optimized for edge nodes and serverless runtimes.

---

## 🏗️ Architecture

```
[ AI Agent Client / Consumer ]
            |
            | 1. HTTP Request (No Payment)
            v
[ X402FraudDetector Gateway ]
            |
            | 2. HTTP 402 Payment Required (WWW-Authenticate: x402 ...)
            v
[ Client signs x402 Receipt (Kite Chain) ]
            |
            | 3. Retry with X-Payment-Receipt: <signature>
            v
[ X402FraudDetector Verified Execution & State Anchor ]
```

---

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/skeletalass/kite-x402-fraud-detector.git
cd kite-x402-fraud-detector

# Install dependencies
npm install
```

---

## 🚀 Quick Start

```typescript
import { X402FraudDetector, X402PaymentHandler } from "@skeletalass/kite-x402-fraud-detector";

// 1. Configure the Agent
const config = {
  agentId: "agent-alpha-01",
  accountAddress: "0xYourKiteAddress...",
  rpcEndpoint: "https://rpc-testnet.gokite.ai",
  settlementThreshold: 1000000n,
  timeoutMs: 5000,
};

// 2. Initialize the Engine
const engine = new X402FraudDetector(config, process.env.AGENT_PRIVATE_KEY!);
engine.initialize();

// 3. Process an autonomous task
const result = engine.processOperation({
  action: "agent_inference",
  parameters: { model: "deepseek-r1", context_window: 8192 }
});

console.log("Execution Digest:", result.payloadDigest);
```

---

## 🛡️ Input Validation & Boundary Checks

The engine fails fast on malformed input rather than letting bad values propagate into nonce tracking or settlement state:

* **Config validation** on `initialize()`: `agentId` and `accountAddress` must be non-empty strings, `rpcEndpoint` must be a valid URL, and `settlementThreshold` must be a positive `bigint`. `timeoutMs` must be a finite, positive number.
* **Operation validation** on `processOperation()`: `action` must be a non-empty string and `parameters` must be a plain object; unknown or missing fields raise a descriptive error instead of silently defaulting.
* **Receipt header validation**: the `X-Payment-Receipt` header is trimmed and length-checked before signature verification, so empty or whitespace-only headers are rejected with a clear error instead of reaching the verifier.
* **Numeric boundaries**: nonce counters and settlement amounts are checked against `Number.MAX_SAFE_INTEGER` / `bigint` bounds, preventing silent precision loss in high-concurrency RPC paths.

All validation errors are thrown synchronously with an actionable message, keeping the public API signatures unchanged.

---

## 🧪 Testing

Run the included unit test suite:

```bash
npx ts-node test/engine.test.ts
```

All core state transitions and x402 payment handshakes are fully covered with deterministic assertions.

### Nonce Collision Edge Case

The suite includes a focused assertion for the double-spend defense path: replaying an already-seen nonce must be rejected by the detector while leaving the previously anchored settlement state untouched.

```typescript
// test/engine.test.ts (excerpt)
const first = engine.processOperation({ action: "agent_inference", parameters: { nonce: 42 } });
assert.throws(
  () => engine.processOperation({ action: "agent_inference", parameters: { nonce: 42 } }),
  /nonce collision/i,
  "duplicate nonce must be rejected before settlement state is mutated"
);
assert.strictEqual(engine.getLastDigest(), first.payloadDigest);
```

This guards against regressions where a colliding nonce could overwrite the last anchored digest or advance the settlement counter twice.

### Settlement Counter Integrity

A companion assertion confirms that a rejected colliding nonce never advances the settlement counter, keeping the counter strictly monotonic across concurrent RPC invocations:

```typescript
// test/engine.test.ts (excerpt)
const before = engine.getSettlementCount();
assert.throws(
  () => engine.processOperation({ action: "agent_inference", parameters: { nonce: 42 } }),
  /nonce collision/i
);
assert.strictEqual(
  engine.getSettlementCount(),
  before,
  "rejected nonce must not advance the settlement counter"
);
```

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details. Built with ❤️ for the KiteAI Autonomous Economy.
