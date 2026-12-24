import type { AutoApplySettings, AutofillPayload, SubscriptionStatus } from '@shared/types/api';
import { API_BASE_URL, clearStaleRun, readRunState, requestStop, runAutoApply } from './autoApply';

const ALARM = 'autoapply-hourly';

void clearStaleRun();

type ExtensionRequest =
  | { type: 'SAVE_TOKEN'; token: string | null }
  | { type: 'GET_STATUS' }
  | { type: 'GET_BILLING_STATUS' }
  | { type: 'TRIGGER_AUTOFILL'; applicationId: string; tabId: number }
  | { type: 'RUN_AUTO_APPLY' }
  | { type: 'STOP_AUTO_APPLY' }
  | { type: 'GET_AUTO_APPLY' };

// Check the queue every hour while Chrome is open. Each pass asks the server,
// which returns nothing unless the user turned auto-apply on.
chrome.runtime.onInstalled.addListener(() => {
  void chrome.alarms.create(ALARM, { periodInMinutes: 60, delayInMinutes: 5 });
});
chrome.runtime.onStartup.addListener(() => {
  void chrome.alarms.create(ALARM, { periodInMinutes: 60, delayInMinutes: 5 });
});
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM) void runAutoApply('alarm');
});

async function fetchAutoApplySettings(token: string): Promise<AutoApplySettings | null> {
  const res = await fetch(`${API_BASE_URL}/auto-apply/settings`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.ok ? ((await res.json()) as AutoApplySettings) : null;
}

async function getStoredToken(): Promise<string | null> {
  const data = await chrome.storage.local.get('autoapply_jwt');
  return typeof data.autoapply_jwt === 'string' ? data.autoapply_jwt : null;
}

async function fetchBillingStatus(token: string): Promise<SubscriptionStatus> {
  const res = await fetch(`${API_BASE_URL}/billing/status`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Billing status failed (${res.status})`);
  }
  return (await res.json()) as SubscriptionStatus;
}

async function fetchAutofillPayload(
  applicationId: string,
  token: string
): Promise<AutofillPayload> {
  const res = await fetch(
    `${API_BASE_URL}/applications/${encodeURIComponent(applicationId)}/autofill-payload`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  if (res.status === 402) {
    throw new Error('QUOTA_EXCEEDED');
  }
  if (!res.ok) {
    throw new Error(`Backend returned ${res.status}`);
  }
  return (await res.json()) as AutofillPayload;
}

chrome.runtime.onMessage.addListener((msg: ExtensionRequest, _sender, sendResponse) => {
  if (msg.type === 'SAVE_TOKEN') {
    chrome.storage.local.set({ autoapply_jwt: msg.token }).then(() => {
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg.type === 'GET_STATUS') {
    getStoredToken().then((token) => {
      sendResponse({ authenticated: Boolean(token) });
    });
    return true;
  }

  if (msg.type === 'GET_BILLING_STATUS') {
    (async () => {
      const token = await getStoredToken();
      if (!token) {
        sendResponse({ ok: false, billing: null });
        return;
      }
      const billing = await fetchBillingStatus(token);
      sendResponse({ ok: true, billing });
    })().catch(() => {
      sendResponse({ ok: false, billing: null });
    });
    return true;
  }

  if (msg.type === 'TRIGGER_AUTOFILL') {
    (async () => {
      const token = await getStoredToken();
      if (!token) {
        sendResponse({ ok: false, error: 'Not signed in. Sync session from AutoApply web app.' });
        return;
      }
      const payload = await fetchAutofillPayload(msg.applicationId, token);
      const fillResult = await chrome.tabs.sendMessage(msg.tabId, {
        type: 'AUTOAPPLY_FILL',
        payload,
        mode: 'review',
      });
      sendResponse({ ok: true, fillResult });
    })().catch((err: unknown) => {
      sendResponse({
        ok: false,
        error: err instanceof Error ? err.message : 'Autofill failed',
      });
    });
    return true;
  }

  if (msg.type === 'RUN_AUTO_APPLY') {
    // Answer at once; the popup follows progress through storage.
    void runAutoApply('manual');
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === 'STOP_AUTO_APPLY') {
    requestStop();
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === 'GET_AUTO_APPLY') {
    (async () => {
      const token = await getStoredToken();
      const settings = token ? await fetchAutoApplySettings(token).catch(() => null) : null;
      sendResponse({ run: await readRunState(), settings });
    })();
    return true;
  }

  return false;
});
