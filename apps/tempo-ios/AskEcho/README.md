# Ask Écho and Speak · Build 18

This is the private development relay for the [native preview](../Luvani%20iPhone/README.md). A normal installation uses on-device help. No service starts or provisions itself on installation. This relay is separate from the Expo and production services.

## Check locally

Use Node 24 with built-in `node:sqlite`. No third-party dependencies or provider keys are required for the tests. From `apps/tempo-ios` run `node --test --test-reporter=spec AskEcho/*.test.mjs`. These tests use injected responses, a loopback listener, in-memory databases and a disposable private directory. A test harness may supply `consentDB: new DatabaseSync(':memory:')` to `startRelay`. The harness owns and closes this database when the server stops.

## Speak

The paired tutor uses the same private origin and consent ledger as Ask Écho. Microphone input stays on the phone. Online playback requires a separately enabled voice option. The online route handles one explicit submitted text at a time. The relay makes one structured model request with the scene, the assigned goal, the submitted text and up to four preceding learner / tutor pairs from this room. It keeps authentication, mode, assistance flags and identifiers out of the provider payload. The tutor endpoint accepts no image or audio. A follow-up continues the conversation without scoring the learner a second time.

- Send a UTF-8 JSON object to `POST /v1/tutor` with a unique `X-Luvani-Turn` UUID, distinct from the required consent receipt. A missing or malformed turn ID returns 400. A repeated submission returns 409 once the original has been reserved. A failed provider attempt still spends a turn. The relay retains spent UUIDs for the life of the capped process. An optional voice request can temporarily keep the most recent French reply in RAM as described below. A duplicate guard cannot cross relay restarts.
- Use the zero-based native scene (0 to 6), reply level (0 to 3), input mode (`typed` or `dictated`), a Boolean assistance flag, and zero to four pairs in chronological order. Current and earlier learner text is limited to 600 UTF-16 code units each, previous tutor replies to 240 each and the body to 24 KiB. The relay rejects obvious links, contact details and credentials before forwarding. These checks cannot detect every sensitive detail.
- The model returns a concise French answer or follow-up and English meaning, an English coaching detail, an optional correction pair and evidence. Each French line, coaching detail and evidence field has a limit of 240 UTF-16 units and each English translation 280. Optional strings are empty when unused. The relay adds `eligible` after checking the learner’s actual words against the goal. A model cannot issue points, set a tier or change settings.
- The first unassisted response alone can supply an independent observation. Matching requires verbatim evidence, the requested details and an answer within the native 500-byte scoring limit. Only a small set of unambiguous conflicting typed answers can supply retry evidence. Both sides check it. Speech recognition errors, later turns, hints and unfamiliar wording should never be treated as failed speech. The local plan may independently recognise an authored example.
- An expired or withdrawn grant suppresses the response. The default model deadline for a submitted tutor turn is 8.2 seconds. The relay never retries automatically. HTTP 429 signals a busy or exhausted relay, 502 a provider error or unusable reply and 504 a timeout. Clients should keep the draft, allow local review and require an explicit send for any new attempt.

Example turn and a possible accepted reply

```json
{
  "scene": 0, "level": 0, "mode": "typed", "assisted": false,
  "history": [], "text": "Un petit expresso, merci."
}
```

```json
{
  "reply": "Sur place ou à emporter ?",
  "meaning": "For here or to go?",
  "feedback": "Expresso works for a short coffee.",
  "correction": "", "translation": "",
  "focus": "vocabulary", "verdict": "matched",
  "evidence": "Un petit expresso", "eligible": true
}
```

The [server tasks](tutor-goals.mjs) mirror the [native course](../Luvani%20iPhone/TempoCourse.swift). The [tutor tests](tutor.test.mjs) check alignment, paraphrases and untrusted input. The [relay tests](relay.test.mjs) cover cancellation and quotas across both endpoints. These use simulated replies. They verify the acceptance rules and transport, without measuring live model accuracy or real device latency.

## Ask Écho

Sharing begins off. Confirm the age requirement and explicitly allow the current AI sharing terms before starting an online topic. Re-enabling sharing after revocation requires a fresh receipt and topic. Photo checks and **Check photo again** run locally. A checked image can accompany an explicit question. Later language requests use the topic and up to four recent exchanges. Asking about a visible detail can send the selected image again. The client requests an identification, a bilingual exchange or a general reply. The server also checks for explicit translation, corrections, sign text, view descriptions and duplicates. A malformed response is rejected and any fallback stays local.

## Optional speech for the private tutor

The user must have a current AI receipt and explicitly enable **Online voice** for a recorded tutor. The switch starts off and resets on tutor change, withdrawal or a new run. No switch is shown without a voice-enabled pairing. Jules and Léa are device voices.

1. The normal OpenAI request is unchanged. With voice selected the app also supplies `X-Luvani-Voice` on `POST /v1/tutor`. The value is `tts-v1/` followed by one of `alexandre`, `emilie`, `guillaume`, `marie`, `anatole` or `sarah`. The server resolves voice IDs. This header is not sent to OpenAI.
2. The validated answer goes to the screen immediately. Only the most recent eligible French line can be kept in server RAM, for at most 90 seconds. A newer accepted turn, withdrawal, changed receipt, shutdown or use removes the reservation. The model receives no speech credential.
3. Send `POST /v1/tutor/speech` with the exact empty JSON object `{}`, same receipt, turn, versioned voice selection and bearer ticket. The phone does this after a sent dictation with autoplay enabled, or on deliberate playback. The body cannot supply synthesis text. A single reservation is consumed before calling [ElevenLabs Flash](https://elevenlabs.io/docs/api-reference/text-to-speech/stream). A timeout does not refund a reservation. The request sends the French line, language and voice settings. A line can contain details the learner just mentioned. Neither raw microphone audio nor chat history goes to ElevenLabs.
4. The response is a bounded, complete MP3. The relay checks status, MIME, basic signature, size, cancellation and deadline. AVAudioPlayer checks decodability, sample rate, duration and channels. At most one returned clip is kept for local replay. If unavailable, the text stays visible and device speech is a deliberate fallback.

### Configuration for an approved session

Set `LUVANI_TUTOR_VOICE=1` only for the paired debug app process. Keep all of the following on the relay.

| Server setting | Purpose |
| --- | --- |
| `ELEVEN_API_KEY` | Restricted synthesis credential, distinct from the ticket and OpenAI key |
| `LUVANI_SPEECH_MANIFEST` | Absolute path to the existing tutor-agent voice-samples.manifest.json. Omit to disable speech. |
| `LUVANI_SPEECH_CHARS` | Positive integer, maximum 100,000. Cumulative raw text length for this process, separate from the provider’s monetary cap. |
| `LUVANI_SPEECH_UNTIL` | Expiration in whole Unix seconds, at most one hour ahead |

The paired process and its credentials are for one operator. Stop it at the agreed expiry. The speech deadline does not shut off other routes. A new process resets its own counts. Production would require a durable, per-account voice grant, per-user rate limits, global spend reservations and a provider data review. Test with `node --test AskEcho/speech.test.mjs` using loopback and fakes. Never use a live key in these tests.

## Private pairing for development

A live pairing requires a separately authorised test budget and data scope. Use a current capped launcher only for a separately approved work session. An independent development server has its own budget and requires separate authorization. Do not put secrets in source code, an Xcode scheme, the app bundle, command-line arguments or a test report.

1. Supply `OPENAI_API_KEY` only to the Node process. Generate a separate random URL-safe `ECHO_TOKEN` of 32 to 128 characters for a temporary test session. Set an explicit `ECHO_LIMIT` within the test budget. The per-process counter resets at restart.
2. Start `node AskEcho/relay.mjs`. The default is loopback port 49177. Non-loopback binding needs a private IP in `ECHO_HOST` plus paths to a trusted certificate and private key in `ECHO_TLS_CERT` and `ECHO_TLS_KEY`. Never publish this private development service.
3. At debug launch only, pass `LUVANI_ECHO_URL` and `LUVANI_ECHO_TICKET` to the app process. The ticket corresponds to the separate relay token. The simulator can use `http://127.0.0.1:49177/v1/echo`. A physical phone requires a reachable HTTPS address with a valid certificate and the exact same path.
4. Review the age requirement, recipient and scope in **AI permissions**. Register the current permission with the relay before sending a question or photo. Keep one learner per ticket. Stop the process and discard the ticket after testing.

## Consent and withdrawal

Every route requires the same `Authorization: Bearer <ticket>` header. The ticket identifies one private pairing. Issue a different ticket for a different learner. Browser origins and duplicate authentication headers are rejected.

| Request | Contract |
| --- | --- |
| `HEAD /v1/echo` or `HEAD /v1/tutor` | Empty readiness probe. Success is 204. No consent receipt, model call or turn reservation is needed. |
| `POST /v1/consent` | Send only the four fields shown below as UTF-8 `application/json`, at most 512 bytes. Wait for 204 before sending a turn. |
| `POST /v1/tutor` | Same receipt and shared caps, plus a new turn UUID as described above. |
| `POST /v1/tutor/speech` | Current receipt, prior turn UUID and explicit voice header. One short-lived spoken reply after the validated tutor response. |
| `POST /v1/echo` | Send the usual JSON turn with exactly one `X-Luvani-Receipt` header containing the current UUID. A missing, invalid, stale or withdrawn receipt returns 403. Consent fields in the turn are invalid. |
| `DELETE /v1/consent` | Send the UUID in `X-Luvani-Receipt` with no body. Success is 204, including repeated withdrawals and withdrawals that arrive before a grant. Withdrawal remains available when the provider is busy or the budget is exhausted. |

```json
{
  "version": "luvani-ai-2026-12-v3",
  "receipt": "ddf57de3-d899-4acc-8afa-a74cc4f54b33",
  "ageConfirmed": true,
  "aiConsent": true
}
```

Generate a fresh random UUID for each explicit grant. The UUID above is an example. Retrying the same current grant is safe. A new grant replaces the previous receipt for that ticket. A withdrawn or obsolete receipt cannot be granted again and returns 409. A new version requires a new explicit confirmation. Version 3 includes tutor exchanges. Issue a fresh receipt after upgrading. Old grants cannot be reused.

Disabling sharing should stop local sends immediately. Keep the withdrawal pending until the server returns 204. Losing connectivity can delay delivery. If SQLite cannot save a withdrawal, the relay cancels pending turns, blocks the receipt in the running process and returns 503. Retry the withdrawal to make that block survive a restart.

The relay checks the ledger before consuming a turn body, immediately before dispatch and before returning a reply. Withdrawal or replacement interrupts matching pending uploads and provider requests on this relay and suppresses late replies. A request already sent to the provider can still incur a charge and cannot be recalled. Consent operations never consume a model turn.

The default ledger lives at `~/Library/Application Support/Luvani-AskEcho/consent.sqlite` on macOS or `~/.local/share/luvani-ask-echo/consent.sqlite` on other supported Unix systems. The directory and file are private to the owner (0700 and 0600). Startup fails if storage is unavailable or permissions are unsafe. The ledger retains ticket and receipt digests, the terms version and server timestamps for age confirmation, AI opt-in and withdrawal. It retains withdrawal records across restarts to block delayed grants. It stores no date of birth, raw ticket, provider key, photo or conversation. Keep this file outside the source tree and out of test reports.

## Boundaries

The client prepares at most one selected JPEG per turn, strips original metadata and limits the payload. The server validates fields, sizes, concurrency, rate and request count. It calls the [Responses API](https://developers.openai.com/api/docs/guides/images-vision) once per accepted turn using a [structured response](https://developers.openai.com/api/docs/guides/structured-outputs). The default model is `gpt-6-luna`. Both sides check outputs. The relay keeps no photo or conversation database. `store: false` still allows provider safety retention under [OpenAI’s data controls](https://developers.openai.com/api/docs/guides/your-data).

This private relay records self-confirmation and assumes one trusted client, one learner and one running relay per ticket. It cannot independently verify age or distinguish two people using the same ticket. Before a public rollout, replace the temporary ticket with the production learner session, coordinate withdrawals across workers, define retention and deletion rules, add per-account image quotas and metering, remove request bodies and credentials from all intermediary logs, and verify deployed privacy terms, transfers and age safeguards. Test real network interruption, unavailable models and weak lighting on supported phones.
