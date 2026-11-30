import { stt } from '@livekit/agents';
import type { ReadableStream } from 'node:stream/web';

export type RecognizedWord = { text: string; confidence: number };

function inUnit(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1;
}

/** Recognition segments are not learner turns or evidence of language ability. */
export class RecognitionConfidence {
  private known = 0;
  private unavailable = 0;
  /** The last final segment's confidence, or null when it had none (F1335). */
  last: number | null = null;
  /** The last final segment's usable words from the first alternative, or null (F1349). */
  lastWords: RecognizedWord[] | null = null;

  observe(event: stt.SpeechEvent | string): string | null {
    if (typeof event === 'string' || event.type !== stt.SpeechEventType.FINAL_TRANSCRIPT) return null;
    // The first alternative is the one the pipeline consumes. Never substitute
    // another alternative's confidence, even if the first is unavailable.
    const value: unknown = event.alternatives?.[0]?.confidence;
    const valid = inUnit(value);
    if (valid) this.known++; else this.unavailable++;
    this.last = valid ? value : null;
    // Drop a word without text or an in-range confidence; never invent a value.
    const raw: unknown = event.alternatives?.[0]?.words;
    const words = (Array.isArray(raw) ? raw : []).flatMap(word =>
      typeof word?.text === 'string' && word.text !== '' && inUnit(word.confidence)
        ? [{ text: word.text, confidence: word.confidence }] : []);
    this.lastWords = words.length > 0 ? words : null;
    return `[luvani:recognition] finalSegments=${this.known + this.unavailable} ` +
      `known=${this.known} unavailable=${this.unavailable} confidence=${valid ? value.toFixed(3) : 'unavailable'}`;
  }
}

/** Observe only metadata, without a second audio reader or a retained transcript. */
export async function* observeRecognitionConfidence(
  events: ReadableStream<stt.SpeechEvent | string> | AsyncIterable<stt.SpeechEvent | string>,
  log: (line: string) => void = line => console.info(line),
  onFinal?: (confidence: number | null, words: readonly RecognizedWord[] | null) => void,
): AsyncGenerator<stt.SpeechEvent | string> {
  // Counts belong to this STT stream, and reset on reconnection. Missing values
  // are counted separately and never converted into a zero or a learner grade.
  const confidence = new RecognitionConfidence();
  for await (const event of events as AsyncIterable<stt.SpeechEvent | string>) {
    const line = confidence.observe(event);
    if (line !== null) {
      try { log(line); } catch { /* Operator telemetry must not interrupt STT. */ }
      try { onFinal?.(confidence.last, confidence.lastWords); } catch { /* Nor may the dev-only eval capture. */ }
    }
    yield event;
  }
}
