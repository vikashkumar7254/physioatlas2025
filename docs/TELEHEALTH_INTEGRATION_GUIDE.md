# Telehealth Video Service Integration & Security Architecture Guide
**PhysioAtlas 2025 Clinical Telehealth Platform**  
*Document Version: 1.4.0 • Classification: Clinical / Engineering Reference*

---

## 1. Executive Architecture Overview

PhysioAtlas Telehealth uses a **dual-layer architecture**:
1. **Control & Security Plane (REST / JSON-RPC / WebSocket)**:
   - Validates patient & practitioner identities.
   - Enforces slot scheduling and appointment access control.
   - Issues short-lived, cryptographically signed **Telehealth Session Tokens** (HMAC-SHA256 JWTs).
   - Coordinates WebRTC SDP offer/answer signaling and ICE candidate exchange.
2. **Media Plane (WebRTC / Selective Forwarding Unit [SFU])**:
   - Streams audio, high-definition video (1080p/720p 30-60 FPS), and screen capture.
   - Encrypted end-to-end via **DTLS-SRTP (RFC 5764)** with AES-128-GCM / AES-256 cipher suites.
   - Employs STUN (`stun.l.google.com:19302`) and TURN relays (`turn.physioatlas2025.com`) to traverse restrictive hospital firewalls and NATs.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                 CONTROL & SIGNALING PLANE                              │
│                                                                                        │
│   ┌────────────────┐      1. Request Token      ┌──────────────────────────────────┐   │
│   │ Patient Client ├───────────────────────────►│ PhysioAtlas Backend API        │   │
│   │ (Browser)      │◄───────────────────────────┤ /api/telehealth/session-token    │   │
│   └──────┬─────────┘      2. Signed JWT Token   └───────────────┬──────────────────┘   │
│          │                                                      │                      │
│          │ 3. Validate Token & Connect                          │                      │
│          │    /api/telehealth/validate-token                    │                      │
│          ▼                                                      ▼                      │
│   ┌────────────────────────────────────────────────────────────────────────────────┐   │
│   │                      WebRTC Signaling Bus / SFU Gateway                        │   │
│   └────────────────────────────────────────────────────────────────────────────────┘   │
│                                           ▲                                            │
│                                           │ 3b. Validate Token & Connect               │
│                                           │                                            │
│   ┌────────────────┐      1b. Request Token ┌───┴──────────────────────────────┐       │
│   │ Clinician      ├───────────────────────►│ PhysioAtlas Backend API         │       │
│   │ (Doctor Portal)│◄───────────────────────┤ /api/telehealth/session-token    │       │
│   └──────┬─────────┘      2b. Signed JWT    └──────────────────────────────────┘       │
│          │                                                                             │
└──────────┼─────────────────────────────────────────────────────────────────────────────┘
           │
           │                      MEDIA PLANE (DTLS-SRTP ENCRYPTED)
           ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│   ┌────────────────┐             P2P / SFU Media Stream             ┌────────────────┐ │
│   │ Patient Camera │◄══════════════════════════════════════════════►│ Doctor Display │ │
│   │ & Mic Audio    │     (AES-128-GCM End-to-End Encryption)        │ & Notes Panel  │ │
│   └────────────────┘                                                └────────────────┘ │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Handshake Sequence Diagram

The following sequence details how `TelehealthRoomModal` validates tokens and establishes a secure peer-to-peer or SFU connection:

```text
Patient Client                 Backend API                  WebRTC SFU / STUN-TURN
     │                              │                                  │
     │── 1. POST /session-token ───►│                                  │
     │      { appointmentId, role } │                                  │
     │                              ├── Verify appointment in DB       │
     │                              ├── Check role permission          │
     │                              └── Sign JWT with HMAC-SHA256      │
     │◄── 2. Return Session Token ──│                                  │
     │      { token, roomId, ice }  │                                  │
     │                              │                                  │
     │── 3. POST /validate-token ──►│                                  │
     │      { token, roomId }       │                                  │
     │                              ├── Verify signature & exp         │
     │                              ├── Verify room binding            │
     │                              └── Write audit log entry          │
     │◄── 4. Authorized Status 200 ─│                                  │
     │                              │                                  │
     │── 5. Request Local Media ───────────────────────────────────────┐
     │      getUserMedia({video, audio})                               │ (Browser OS)
     │◄── 6. Local MediaStream Granted ────────────────────────────────┘
     │                                                                 │
     │── 7. Generate SDP Offer ───────────────────────────────────────►│
     │      RTCPeerConnection.createOffer()                            │
     │                                                                 │
     │◄── 8. Return SDP Answer & ICE Candidates ───────────────────────│
     │                                                                 │
     │══ 9. Direct DTLS-SRTP Encrypted Audio/Video Handshake ═════════►│
     │      State: "Connected", Latency: 24ms, Bitrate: 1.8 Mbps       │
```

---

## 3. Cryptographic Token Specification

### 3.1 Token Header (JWT JOSE)
```json
{
  "alg": "HS256",
  "typ": "JWT"
}
```

### 3.2 Token Claims Payload
```json
{
  "iss": "physioatlas-telehealth-service",
  "sub": "physiotherapist-user-id",
  "aud": "telehealth-video-sfu",
  "room": "PA-2025-91823",
  "appointmentId": "appt-48902",
  "role": "clinician",
  "iat": 1729468800,
  "nbf": 1729468790,
  "exp": 1729472400,
  "permissions": {
    "canPublishVideo": true,
    "canPublishAudio": true,
    "canShareScreen": true,
    "canAccessClinicalNotes": true,
    "e2eeEnabled": true
  }
}
```

### 3.3 Validation Rules (Enforced by Backend)
1. **Signature Integrity**: Header and payload are verified against the server-side environment secret (`TELEHEALTH_JWT_SECRET`) using HMAC-SHA256. Any modified byte fails immediately with `401 Unauthorized`.
2. **Temporal Bounds (`exp` & `nbf`)**: Tokens expire after 60 minutes (`3600s`). Tokens with `exp < Math.floor(Date.now() / 1000)` are rejected.
3. **Room Binding (`room`)**: The token's `room` claim must match the target appointment's reference number. A patient with a valid token for `Room A` cannot join `Room B`.
4. **Role Escalation Protection**: The `permissions.canAccessClinicalNotes` flag is granted strictly to users verified as `clinician` or `admin`.

---

## 4. API Reference Implementation

### 4.1 Backend Token Validation (Node.js / Express)
```typescript
import crypto from 'node:crypto';
import { Request, Response } from 'express';

const SECRET = process.env.TELEHEALTH_JWT_SECRET || 'secret-key';

export function verifyTelehealthToken(token: string) {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [header, body, signature] = parts;
  const expectedSignature = crypto
    .createHmac('sha256', SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');

  if (signature !== expectedSignature) return null;

  const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8'));
  const now = Math.floor(Date.now() / 1000);

  if (payload.exp && payload.exp < now) return null;
  if (payload.nbf && payload.nbf > now) return null;

  return payload;
}
```

### 4.2 Client Connection Logic (`RTCPeerConnection`)
```typescript
async function connectTelehealthSession(appointmentId: string, role: 'patient' | 'clinician') {
  // Step 1: Request Token
  const tokenRes = await fetch('/api/telehealth/session-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ appointmentId, role }),
  });
  const { token, roomId, providerConfig } = await tokenRes.json();

  // Step 2: Validate Token with Gateway
  const authRes = await fetch('/api/telehealth/validate-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, roomId }),
  });
  const authData = await authRes.json();
  if (!authData.valid) throw new Error('Telehealth token validation failed');

  // Step 3: Initialize RTCPeerConnection with STUN/TURN
  const pc = new RTCPeerConnection({
    iceServers: providerConfig.iceServers,
    iceTransportPolicy: 'all',
  });

  // Step 4: Add Local Media Tracks
  const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
  stream.getTracks().forEach((track) => pc.addTrack(track, stream));

  // Step 5: Listen for Remote Tracks
  pc.ontrack = (event) => {
    const remoteVideoElement = document.getElementById('remote-video') as HTMLVideoElement;
    remoteVideoElement.srcObject = event.streams[0];
  };

  return { pc, stream, token, roomId };
}
```

---

## 5. Third-Party Video API Provider Mappings

If transitioning from native WebRTC P2P to an enterprise managed video cloud:

| Provider | Integration Pattern | Token Format | HIPAA BAA Available |
| :--- | :--- | :--- | :--- |
| **LiveKit** | Self-hosted or Cloud SFU via `@livekit/components-react` | `AccessToken` with `VideoGrant({ roomJoin: true })` | Yes |
| **Daily.co** | Managed WebRTC with iframe or Daily Call Object | `meeting_token` with `is_owner` flag | Yes |
| **Agora.io** | Agora Web SDK (`agora-rtc-sdk-ng`) | `RtcTokenBuilder2.buildTokenWithUid` | Yes |
| **Twilio Video** | Programmable Video SDK | Twilio Access Token with `VideoGrant` | Yes |

### LiveKit Implementation Example:
```typescript
import { AccessToken } from 'livekit-server-sdk';

const at = new AccessToken(API_KEY, API_SECRET, {
  identity: participantName,
  ttl: '1h',
});
at.addGrant({ roomJoin: true, room: appointment.referenceNumber, canPublish: true, canSubscribe: true });
const token = at.toJwt();
```

---

## 6. HIPAA & Security Compliance Checklist

- [x] **End-to-End Encryption (E2EE)**: DTLS-SRTP encryption mandatory on all audio/video packets.
- [x] **Zero Media Storage**: Signaling and relay servers act solely as pass-throughs; no video or audio is written to disk or recorded without explicit patient consent.
- [x] **Ephemeral Session Tokens**: 1-hour expiration with HMAC-SHA256 nonces prevents replay attacks.
- [x] **Comprehensive Audit Logging**: Every token generation, validation, and session exit event writes to `AuditLog` with actor ID, IP/email, and timestamp.
- [x] **Access Control Enforcement**: Patient and practitioner roles strictly partitioned; patients cannot access other patients' sessions or clinical rehabilitation notes.
