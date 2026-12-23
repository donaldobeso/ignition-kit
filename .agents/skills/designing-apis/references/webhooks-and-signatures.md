# Webhook Architecture, Signatures & Outbound Security

Webhooks invert the client-server relationship: your server acts as an HTTP client pushing events to an untrusted external endpoint. This reference codifies the Standard Webhooks specification, cryptographic HMAC verification, replay defense, and outbound SSRF protection.

---

## 1. The Standard Webhooks Specification

Co-authored by Svix, Twilio, and Ngrok, the Standard Webhooks specification establishes uniform headers, signing algorithms, and delivery guarantees.

### Mandatory HTTP Headers

| Header | Description | Example |
| :--- | :--- | :--- |
| `webhook-id` | Unique identifier per event message (used for deduplication). | `msg_2d9pXy7rQ4s` |
| `webhook-timestamp` | Integer Unix timestamp in seconds. | `1792154400` |
| `webhook-signature` | Versioned, base64-encoded HMAC-SHA256 signature. | `v1,g0hM9Sv...=` |

### Signature Generation Algorithm
1. Retrieve webhook secret (formatted with prefix `whsec_...`).
2. Construct the signed payload string:
   ```text
   signed_payload = "${webhook_id}.${webhook_timestamp}.${raw_request_body}"
   ```
3. Compute `HMAC-SHA256(signed_payload, secret_bytes)`.
4. Prefix signature with version: `v1,${base64(signature)}`.

---

## 2. Receiver-Side Verification (TypeScript / Node Native)

Receivers must verify three gates: **timestamp validity (replay window)**, **signature match**, and **constant-time equality**.

```typescript
import { createHmac, timingSafeEqual } from 'node:crypto';

export interface WebhookVerificationOptions {
  secret: string;
  toleranceSeconds?: number; // default: 300 (5 minutes)
}

export function verifyWebhookSignature(
  rawBody: string,
  headers: Record<string, string | undefined>,
  options: WebhookVerificationOptions
): boolean {
  const { secret, toleranceSeconds = 300 } = options;

  const id = headers['webhook-id'];
  const timestampStr = headers['webhook-timestamp'];
  const signatureHeader = headers['webhook-signature'];

  if (!id || !timestampStr || !signatureHeader) {
    throw new Error('Missing required webhook headers.');
  }

  // Gate 1: Replay Attack Defense (5-minute tolerance)
  const timestamp = parseInt(timestampStr, 10);
  const now = Math.floor(Date.now() / 1000);
  if (isNaN(timestamp) || Math.abs(now - timestamp) > toleranceSeconds) {
    throw new Error('Webhook timestamp outside acceptable tolerance window.');
  }

  // Gate 2: Compute Expected Signature
  const cleanSecret = secret.startsWith('whsec_') ? secret.slice(6) : secret;
  const secretBuffer = Buffer.from(cleanSecret, 'base64');
  const signedContent = `${id}.${timestampStr}.${rawBody}`;

  const expectedSignature = createHmac('sha256', secretBuffer)
    .update(signedContent)
    .digest();

  // Gate 3: Constant-Time Comparison (Prevents Timing Attacks)
  const signatures = signatureHeader.split(' ');
  for (const versionedSig of signatures) {
    const [version, signatureBase64] = versionedSig.split(',');
    if (version !== 'v1' || !signatureBase64) continue;

    const signatureBuffer = Buffer.from(signatureBase64, 'base64');
    if (
      signatureBuffer.length === expectedSignature.length &&
      timingSafeEqual(signatureBuffer, expectedSignature)
    ) {
      return true;
    }
  }

  throw new Error('No matching valid signature found.');
}
```

---

## 3. Outbound SSRF Mitigation (Sender-Side Security)

When your service sends webhooks to user-configured destination URLs, an attacker can input internal URLs to probe your private network (Server-Side Request Forgery).

### Mandatory Pre-Flight IP Validation
Before dispatching an HTTP POST to an external destination:
1. **Resolve DNS:** Perform DNS lookup to obtain destination IP addresses.
2. **Block Prohibited IP Ranges:**
   - Loopback: `127.0.0.0/8`, `::1`
   - Private LAN: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `fc00::/7`
   - Link-Local & Cloud Metadata: `169.254.169.254`, `169.254.0.0/16`, `fe80::/10`
   - Broadcast & Reserved: `0.0.0.0/8`, `240.0.0.0/4`, `255.255.255.255`
3. **Pin IP on Connect:** Send the request directly to the resolved safe IP address to prevent DNS rebinding attacks.

---

## 4. Exponential Retry Schedule with Full Jitter

Temporary network latency or client restarts will cause occasional delivery failures. Webhook dispatchers must implement multi-day exponential backoff with full jitter:

```text
Attempt 1: Immediate
Attempt 2: 5 seconds
Attempt 3: 5 minutes
Attempt 4: 30 minutes
Attempt 5: 2 hours
Attempt 6: 5 hours
Attempt 7: 10 hours
Attempt 8: 24 hours (Final Attempt)
```

### Jitter Calculation Formula
To avoid the "Thundering Herd" problem where thousands of failed webhooks retry simultaneously:
```text
sleep_duration = random_between(0, min(max_interval, base_interval * 2^(attempt)))
```
After the final retry attempt fails, the event is marked `permanently_failed` and an alert is flagged in the customer's webhook log dashboard.
