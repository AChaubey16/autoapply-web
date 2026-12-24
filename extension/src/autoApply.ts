import type {
  AutofillPayload,
  AutoApplyQueue,
  AutoApplyQueueItem,
  AutoApplyResult,
} from '@shared/types/api';

/**
 * Works through the user's auto-apply queue in their own Chrome: opens each job
 * in a background tab, fills and submits it, waits for the employer's confirmation,
 * and reports what happened. Anything uncertain is left for the user.
 */

declare const __API_BASE_URL__: string;
/** Set at build time from AUTOAPPLY_API_URL (scripts/build.mjs); localhost by default. */
export const API_BASE_URL = __API_BASE_URL__;
export const RUN_KEY = 'autoapply_run';
const TOKEN_KEY = 'autoapply_jwt';
const PENDING_KEY = 'autoapply_unreported';

const PAGE_LOAD_TIMEOUT_MS = 45_000;
const CONTENT_READY_TIMEOUT_MS = 15_000;
const CONFIRM_TIMEOUT_MS = 30_000;
/** Pause between applications, so employers' sites see a person's pace, not a burst. */
const GAP_MIN_MS = 12_000;
const GAP_JITTER_MS = 8_000;

export interface RunState {
  running: boolean;
  startedAt: string | null;
  finishedAt: string | null;
  submitted: number;
  needsYou: number;
  current: string | null;
  message: string;
}

const IDLE: RunState = {
  running: false, startedAt: null, finishedAt: null, submitted: 0, needsYou: 0, current: null, message: '',
};

let stopRequested = false;
let inFlight = false;

async function token(): Promise<string | null> {
  const data = await chrome.storage.local.get(TOKEN_KEY);
  return typeof data[TOKEN_KEY] === 'string' ? (data[TOKEN_KEY] as string) : null;
}

export async function readRunState(): Promise<RunState> {
  const data = await chrome.storage.local.get(RUN_KEY);
  return { ...IDLE, ...(data[RUN_KEY] as Partial<RunState> | undefined) };
}

async function setRunState(patch: Partial<RunState>): Promise<RunState> {
  const next = { ...(await readRunState()), ...patch };
  await chrome.storage.local.set({ [RUN_KEY]: next });
  return next;
}

class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

async function api<T>(path: string, jwt: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt}`, ...(init.headers ?? {}) },
  });
  if (!res.ok) throw new ApiError(res.status, `AutoApply server returned ${res.status}`);
  return (await res.json()) as T;
}

/** The page that holds the form: Lever and Ashby put it on a separate URL. */
export function applicationUrl(item: Pick<AutoApplyQueueItem, 'atsProvider' | 'jobUrl'>): string {
  const url = item.jobUrl.replace(/\/+$/, '');
  const provider = item.atsProvider.toUpperCase();
  if (provider === 'LEVER' && !url.endsWith('/apply')) return `${url}/apply`;
  if (provider === 'ASHBY' && !url.endsWith('/application')) return `${url}/application`;
  return url;
}

const CONFIRM_URL = /(confirmation|thank|thanks|success|submitted|applied)/i;
const CONFIRM_TEXT =
  /(thank you for (applying|your application)|thanks for applying|application (has been )?(submitted|received)|we('|’)ve received your application|your application was submitted)/i;

function safePath(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return '';
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function waitForTabLoad(tabId: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener);
      reject(new Error('The job page took too long to load'));
    }, PAGE_LOAD_TIMEOUT_MS);
    const listener = (id: number, info: chrome.tabs.TabChangeInfo) => {
      if (id === tabId && info.status === 'complete') {
        done();
      }
    };
    const done = () => {
      clearTimeout(timer);
      chrome.tabs.onUpdated.removeListener(listener);
      resolve();
    };
    chrome.tabs.onUpdated.addListener(listener);
    // A fast page can finish loading before the listener is in place.
    void chrome.tabs.get(tabId).then((tab) => {
      if (tab.status === 'complete' && /^https?:/.test(tab.url ?? '')) done();
    }, () => undefined);
  });
}

async function waitForContentScript(tabId: number): Promise<void> {
  const deadline = Date.now() + CONTENT_READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    try {
      const res = (await chrome.tabs.sendMessage(tabId, { type: 'AUTOAPPLY_PING' })) as { ready?: boolean };
      if (res?.ready) return;
    } catch {
      // not injected yet
    }
    await sleep(500);
  }
  throw new Error('The form filler did not start on this page');
}

/** After the click: success only when the employer's site says so. */
async function waitForConfirmation(tabId: number): Promise<{ ok: boolean; reason: string; url?: string }> {
  const deadline = Date.now() + CONFIRM_TIMEOUT_MS;
  const startUrl = (await chrome.tabs.get(tabId)).url ?? '';
  // On a board such as /applied-labs/ the address says nothing; rely on the page text there.
  const urlIsProof = !CONFIRM_URL.test(safePath(startUrl));
  while (Date.now() < deadline) {
    await sleep(1000);
    const tab = await chrome.tabs.get(tabId).catch(() => null);
    if (!tab) return { ok: false, reason: 'The tab was closed before the site confirmed' };
    const url = tab.url ?? '';
    if (urlIsProof && url && url !== startUrl && CONFIRM_URL.test(safePath(url))) {
      return { ok: true, reason: 'Confirmation page shown', url };
    }
    if (tab.status !== 'complete') continue;
    try {
      const [probe] = await chrome.scripting.executeScript({
        target: { tabId },
        func: () => ({
          text: document.body?.innerText.slice(0, 20000) ?? '',
          captcha: Boolean(document.querySelector('iframe[src*="recaptcha"], iframe[src*="hcaptcha"], .cf-turnstile, [data-sitekey]')),
          invalid: document.querySelectorAll('[aria-invalid="true"]').length,
        }),
      });
      const result = probe?.result;
      if (!result) continue;
      if (CONFIRM_TEXT.test(result.text)) return { ok: true, reason: 'Confirmation message shown', url };
      if (result.captcha) return { ok: false, reason: 'A CAPTCHA appeared after submitting' };
      if (result.invalid > 0) return { ok: false, reason: 'The site rejected some answers' };
    } catch {
      // page is navigating; check again
    }
  }
  return { ok: false, reason: 'The site did not confirm the application; check it on the employer site' };
}

async function report(jwt: string, item: AutoApplyQueueItem, result: AutoApplyResult): Promise<void> {
  await api(`/auto-apply/${encodeURIComponent(item.applicationId)}/result`, jwt, {
    method: 'POST',
    body: JSON.stringify(result),
  });
}

/**
 * The result of the application being worked on, kept until the server has it. Without
 * this, a lost connection right after submitting would leave the job in the queue and
 * the next pass would apply to it a second time.
 */
interface Unreported {
  item: AutoApplyQueueItem;
  result: AutoApplyResult;
}

async function savePending(item: AutoApplyQueueItem, result: AutoApplyResult): Promise<void> {
  await chrome.storage.local.set({ [PENDING_KEY]: { item, result } satisfies Unreported });
}

async function reportPending(jwt: string): Promise<void> {
  const data = await chrome.storage.local.get(PENDING_KEY);
  const pending = data[PENDING_KEY] as Unreported | undefined;
  if (!pending) return;
  try {
    await report(jwt, pending.item, pending.result);
  } catch (err) {
    // 409: already recorded. 404: another account's application. Anything else: keep it.
    if (!(err instanceof ApiError && (err.status === 409 || err.status === 404))) throw err;
  }
  await chrome.storage.local.remove(PENDING_KEY);
}

/** Chrome can stop the extension mid-run; do not show "running" forever after that. */
export async function clearStaleRun(): Promise<void> {
  const state = await readRunState();
  if (state.running && !inFlight) {
    await setRunState({ running: false, current: null, finishedAt: new Date().toISOString(), message: 'The last run was cut short.' });
  }
}

type ContentResponse =
  | { stage: 'clicked'; filledFields: number; answeredQuestions: number }
  | { stage: 'stopped'; outcome: 'NEEDS_ATTENTION' | 'FAILED'; reason: string; filledFields: number; missing?: string[] };

async function applyTo(item: AutoApplyQueueItem, payload: AutofillPayload): Promise<AutoApplyResult> {
  if (!payload.pdfBase64) {
    return { outcome: 'NEEDS_ATTENTION', reason: 'No tailored resume PDF to attach yet', filledFields: 0 };
  }

  const target = applicationUrl(item);
  const tab = await chrome.tabs.create({ url: target, active: false });
  const tabId = tab.id;
  if (tabId === undefined) return { outcome: 'FAILED', reason: 'Could not open a tab', filledFields: 0 };

  try {
    await waitForTabLoad(tabId);
    await waitForContentScript(tabId);
    const res = (await chrome.tabs.sendMessage(tabId, { type: 'AUTOAPPLY_FILL', payload, mode: 'auto' })) as ContentResponse;

    if (res.stage === 'stopped') {
      return {
        outcome: res.outcome,
        reason: res.reason,
        filledFields: res.filledFields,
        details: { page: target, ...(res.missing ? { missing: res.missing } : {}) },
      };
    }
    const confirmed = await waitForConfirmation(tabId);
    return confirmed.ok
      ? { outcome: 'SUBMITTED', reason: confirmed.reason, filledFields: res.filledFields, details: { page: target, confirmationUrl: confirmed.url } }
      : { outcome: 'NEEDS_ATTENTION', reason: confirmed.reason, filledFields: res.filledFields, details: { page: target } };
  } catch (err) {
    return { outcome: 'FAILED', reason: err instanceof Error ? err.message : 'Something went wrong', filledFields: 0, details: { page: target } };
  } finally {
    await chrome.tabs.remove(tabId).catch(() => undefined);
  }
}

export function requestStop(): void {
  stopRequested = true;
}

/** One pass through the queue. Safe to call often: only one pass runs at a time. */
export async function runAutoApply(trigger: 'manual' | 'alarm'): Promise<RunState> {
  if (inFlight) return readRunState();
  const jwt = await token();
  if (!jwt) {
    return trigger === 'manual'
      ? setRunState({ ...IDLE, message: 'Not signed in. Sync your session from the AutoApply web app.' })
      : readRunState();
  }

  inFlight = true;
  stopRequested = false;
  let state = await setRunState({ ...IDLE, running: true, startedAt: new Date().toISOString(), message: 'Checking your queue' });

  try {
    await reportPending(jwt);
    const queue = await api<AutoApplyQueue>('/auto-apply/queue', jwt);
    if (!queue.enabled) {
      return await setRunState({ running: false, finishedAt: new Date().toISOString(), message: 'Auto-apply is off. Turn it on in your AutoApply dashboard.' });
    }
    if (queue.items.length === 0) {
      return await setRunState({
        running: false,
        finishedAt: new Date().toISOString(),
        message: queue.remainingToday === 0 ? 'Daily limit reached. More tomorrow.' : 'Nothing ready to apply to right now.',
      });
    }

    for (const [i, item] of queue.items.entries()) {
      if (stopRequested) break;
      state = await setRunState({ current: `${item.jobTitle} at ${item.companySlug}`, message: `Applying ${i + 1} of ${queue.items.length}` });
      const payload = await api<AutofillPayload>(
        `/applications/${encodeURIComponent(item.applicationId)}/autofill-payload`, jwt);
      // Written first, so if Chrome stops the extension now the user is asked to check
      // instead of the job being sent twice.
      await savePending(item, {
        outcome: 'NEEDS_ATTENTION',
        reason: 'Auto-apply was cut short; check the employer site before trying again',
        filledFields: 0,
      });
      const result = await applyTo(item, payload);
      await savePending(item, result);
      await reportPending(jwt);
      state = await setRunState(
        result.outcome === 'SUBMITTED' ? { submitted: state.submitted + 1 } : { needsYou: state.needsYou + 1 }
      );
      if (i < queue.items.length - 1 && !stopRequested) {
        // Keep the worker awake through the pause by touching storage now and then.
        const gap = GAP_MIN_MS + Math.floor(Math.random() * GAP_JITTER_MS);
        for (let waited = 0; waited < gap && !stopRequested; waited += 4000) {
          await sleep(Math.min(4000, gap - waited));
          await setRunState({ message: `Next application in ${Math.max(0, Math.ceil((gap - waited - 4000) / 1000))}s` });
        }
      }
    }

    const done = await readRunState();
    return await setRunState({
      running: false,
      current: null,
      finishedAt: new Date().toISOString(),
      message: stopRequested
        ? 'Stopped.'
        : `Done: ${done.submitted} submitted, ${done.needsYou} need you.`,
    });
  } catch (err) {
    const message =
      err instanceof ApiError && err.status === 401
        ? 'Your session expired. Sync it again from the AutoApply web app.'
        : err instanceof ApiError && err.status === 402
          ? 'Your plan’s application limit is reached.'
          : err instanceof Error ? err.message : 'Auto-apply stopped unexpectedly';
    return await setRunState({ running: false, current: null, finishedAt: new Date().toISOString(), message });
  } finally {
    inFlight = false;
  }
}
