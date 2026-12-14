import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { FeedbackType, LanguageCode } from "../types/game";
import { OperationType, db, handleFirestoreError } from "../firebase/client";

const FEEDBACK_RATE_STORAGE_KEY = "sparkforge_feedback_timestamps_v1";
export const FEEDBACK_RATE_WINDOW_MS = 60_000;
export const FEEDBACK_RATE_MAX = 3;

export function checkFeedbackRateLimit(
  timestamps: number[],
  now = Date.now(),
  windowMs = FEEDBACK_RATE_WINDOW_MS,
  maxCount = FEEDBACK_RATE_MAX,
): { allowed: boolean; recentTimestamps: number[]; retryAfterSeconds: number } {
  const recent = timestamps.filter((ts) => now - ts < windowMs).sort((a, b) => a - b);
  if (recent.length >= maxCount) {
    const oldest = recent[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    return { allowed: false, recentTimestamps: recent, retryAfterSeconds };
  }
  return { allowed: true, recentTimestamps: recent, retryAfterSeconds: 0 };
}

function loadFeedbackTimestamps(): number[] {
  try {
    const raw = localStorage.getItem(FEEDBACK_RATE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is number => typeof x === "number") : [];
  } catch {
    return [];
  }
}

function recordFeedbackTimestamp(now: number): void {
  try {
    const check = checkFeedbackRateLimit(loadFeedbackTimestamps(), now);
    const next = [...check.recentTimestamps, now];
    localStorage.setItem(FEEDBACK_RATE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function getBrowserLabel(): string {
  if (typeof navigator === "undefined") return "Unknown Browser";
  const ua = navigator.userAgent;
  if (ua.includes("Edg/")) return "Microsoft Edge";
  if (ua.includes("Chrome/")) return "Google Chrome";
  if (ua.includes("Firefox/")) return "Mozilla Firefox";
  if (ua.includes("Safari/")) return "Apple Safari";
  return ua.slice(0, 60) || "Web Browser";
}

export interface SubmitFeedbackInput {
  type: FeedbackType;
  message: string;
  screenshotNote: string;
  language: LanguageCode;
  page: string;
  uid?: string | null;
}

export async function submitFeedbackReport(input: SubmitFeedbackInput): Promise<{ id: string }> {
  const cleanMsg = input.message.trim();
  if (cleanMsg.length < 5 || cleanMsg.length > 1000) {
    throw new Error("Message must be between 5 and 1000 characters.");
  }

  const now = Date.now();
  const rate = checkFeedbackRateLimit(loadFeedbackTimestamps(), now);
  if (!rate.allowed) {
    throw new Error(`RATE_LIMIT:${rate.retryAfterSeconds}`);
  }

  const feedbackId = `fb_${now.toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `feedback/${feedbackId}`;
  const authorUid = input.uid && input.uid.trim() ? input.uid.trim() : "guest";
  const cleanNote = input.screenshotNote.trim().slice(0, 300);

  const payload: Record<string, unknown> = {
    id: feedbackId,
    authorUid,
    type: input.type,
    message: cleanMsg,
    browser: getBrowserLabel().slice(0, 120),
    language: input.language,
    page: input.page.slice(0, 80) || "home",
    createdAt: serverTimestamp(),
  };

  if (cleanNote.length > 0) {
    payload.screenshotNote = cleanNote;
  }

  try {
    await setDoc(doc(db, "feedback", feedbackId), payload);
    recordFeedbackTimestamp(now);
    return { id: feedbackId };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
