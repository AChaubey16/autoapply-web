import type { AutoApplySettings, SubscriptionStatus } from '@shared/types/api';
import type { RunState } from './autoApply';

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

const autoStateEl = document.getElementById('auto-state');
const autoCountsEl = document.getElementById('auto-counts');
const autoProgressEl = document.getElementById('auto-progress');
const autoRunBtn = document.getElementById('auto-run') as HTMLButtonElement | null;
const autoStopBtn = document.getElementById('auto-stop') as HTMLButtonElement | null;

function renderAutoApply(run: RunState, settings: AutoApplySettings | null): void {
  if (autoStateEl) {
    autoStateEl.textContent = !settings
      ? '· sign in to use'
      : settings.enabled
        ? `· on, ${Math.round(settings.minScore * 100)}%+ matches`
        : '· off (turn it on in your dashboard)';
  }
  if (autoCountsEl) {
    autoCountsEl.textContent = settings
      ? `Applied today: ${settings.appliedToday} of ${settings.dailyLimit} · Need you: ${settings.needsAttention}`
      : '';
  }
  if (autoProgressEl) {
    autoProgressEl.textContent = run.running
      ? `${run.message}${run.current ? ` · ${run.current}` : ''} · ${run.submitted} submitted, ${run.needsYou} need you`
      : run.message;
  }
  if (autoRunBtn) {
    autoRunBtn.hidden = run.running;
    autoRunBtn.disabled = !settings?.enabled || settings.remainingToday <= 0;
  }
  if (autoStopBtn) autoStopBtn.hidden = !run.running;
}

async function refreshAutoApply(): Promise<void> {
  const res = (await chrome.runtime.sendMessage({ type: 'GET_AUTO_APPLY' })) as {
    run: RunState;
    settings: AutoApplySettings | null;
  };
  renderAutoApply(res.run, res.settings);
}

autoRunBtn?.addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ type: 'RUN_AUTO_APPLY' });
  setTimeout(() => void refreshAutoApply(), 300);
});

autoStopBtn?.addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ type: 'STOP_AUTO_APPLY' });
  void refreshAutoApply();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.autoapply_run) void refreshAutoApply();
});

void refreshSession();
void inspectCurrentTab();
void refreshAutoApply();
