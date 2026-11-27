const authStateEl = document.getElementById('auth-state');
const tabInfoEl = document.getElementById('tab-info');
const appIdInput = document.getElementById('app-id') as HTMLInputElement | null;
const fillBtn = document.getElementById('fill-btn');
const syncBtn = document.getElementById('sync-btn');
const statusEl = document.getElementById('status');

function setStatus(text: string): void {
  if (statusEl) statusEl.textContent = text;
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
  } else {
    setStatus(res.error ?? 'Autofill failed.');
  }
});

void refreshSession();
void inspectCurrentTab();
