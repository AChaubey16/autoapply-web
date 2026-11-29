import type { SubscriptionStatus } from '@shared/types/api';

const authStateEl = document.getElementById('auth-state');
const planStateEl = document.getElementById('plan-state');
const quotaCardEl = document.getElementById('quota-card');
const tabInfoEl = document.getElementById('tab-info');
const appIdInput = document.getElementById('app-id') as HTMLInputElement | null;
const fillBtn = document.getElementById('fill-btn') as HTMLButtonElement | null;
const syncBtn = document.getElementById('sync-btn');
const statusEl = document.getElementById('status');

function setStatus(text: string): void {
  if (statusEl) statusEl.textContent = text;
}

function showQuotaExhausted(): void {
  if (quotaCardEl) quotaCardEl.style.display = 'block';
  if (fillBtn) fillBtn.disabled = true;
}

async function refreshSession(): Promise<void> {
  const res = (await chrome.runtime.sendMessage({ type: 'GET_STATUS' })) as {
    authenticated?: boolean;
  };
  if (authStateEl) {
    authStateEl.textContent = res.authenticated
      ? 'Session synced with AutoApply.'
      : 'Not signed in. Open AutoApply web app and click Sync JWT.';
  }

  if (res.authenticated) {
    const billingRes = (await chrome.runtime.sendMessage({
      type: 'GET_BILLING_STATUS',
    })) as { ok?: boolean; billing?: SubscriptionStatus | null };
    const billing = billingRes.billing;
    if (billing && planStateEl) {
      if (billing.planType === 'FREE') {
        const remaining = billing.remainingApplications ?? 0;
        planStateEl.textContent = `Free Plan: ${remaining}/1 monthly application remaining`;
        if (remaining <= 0) {
          showQuotaExhausted();
        }
      } else if (billing.planType === 'LIFETIME') {
        planStateEl.textContent = 'Lifetime Member · Unlimited';
      } else {
        planStateEl.textContent = 'Pro Yearly · Unlimited';
      }
    }
  }
}

async function inspectCurrentTab(): Promise<chrome.tabs.Tab | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tabInfoEl) {
    const url = tab?.url ?? '';
    const supported =
      url.includes('greenhouse.io') ||
      url.includes('lever.co') ||
      url.includes('ashbyhq.com') ||
      url.includes('myworkdayjobs.com');
    tabInfoEl.textContent = supported
      ? `ATS tab ready: ${new URL(url).hostname}`
      : 'Open a Greenhouse, Lever, Ashby, or Workday application page.';
  }
  return tab;
}

syncBtn?.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => localStorage.getItem('autoapply_jwt'),
    });
    const token = results[0]?.result ?? null;
    if (typeof token === 'string' && token.length > 0) {
      await chrome.runtime.sendMessage({ type: 'SAVE_TOKEN', token });
      await refreshSession();
      setStatus('JWT synced from web app.');
    } else {
      setStatus('No JWT found on this tab. Open AutoApply web app first.');
    }
  } catch {
    setStatus('Cannot read localStorage on this tab.');
  }
});

fillBtn?.addEventListener('click', async () => {
  const tab = await inspectCurrentTab();
  const applicationId = appIdInput?.value.trim() ?? '';
  if (!tab?.id) {
    setStatus('No active tab found.');
    return;
  }
  if (!applicationId) {
    setStatus('Enter an Application ID first.');
    return;
  }
  setStatus('Fetching tailored payload and filling form...');
  const res = (await chrome.runtime.sendMessage({
    type: 'TRIGGER_AUTOFILL',
    applicationId,
    tabId: tab.id,
  })) as { ok?: boolean; error?: string; fillResult?: { filledFields: number; haltedReason?: string } };

  if (res.ok && res.fillResult) {
    setStatus(
      `Filled ${res.fillResult.filledFields} fields. ${res.fillResult.haltedReason ?? ''}`
    );
  } else if (res.error === 'QUOTA_EXCEEDED') {
    showQuotaExhausted();
    setStatus('Monthly free limit reached.');
  } else {
    setStatus(res.error ?? 'Autofill failed.');
  }
});

void refreshSession();
void inspectCurrentTab();
