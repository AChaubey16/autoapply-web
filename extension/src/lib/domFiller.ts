import type { AutofillPayload } from '@shared/types/api';
import { fillAndSubmit } from './autoSubmit';

export interface FillResult {
  filledFields: number;
  attachedResume: boolean;
  captchaDetected: boolean;
  haltedReason?: string;
}

export function setNativeValue(
  el: HTMLInputElement | HTMLTextAreaElement,
  value: string
): void {
  const proto =
    el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  if (descriptor?.set) {
    descriptor.set.call(el, value);
  } else {
    el.value = value;
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new Event('blur', { bubbles: true }));
}

export function fillFirstMatching(selectors: string[], value: string | undefined): boolean {
  if (!value) return false;
  for (const selector of selectors) {
    const el = document.querySelector(selector);
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
      if (el.disabled || el.readOnly) continue;
      setNativeValue(el, value);
      return true;
    }
  }
  return false;
}

export function selectOptionByText(selectors: string[], targetText: string | undefined): boolean {
  if (!targetText) return false;
  const needle = targetText.toLowerCase();
  for (const selector of selectors) {
    const el = document.querySelector(selector);
    if (el instanceof HTMLSelectElement) {
      const match = Array.from(el.options).find(
        (opt) =>
          opt.text.toLowerCase().includes(needle) ||
          opt.value.toLowerCase().includes(needle)
      );
      if (match) {
        el.value = match.value;
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
    }
  }
  return false;
}

export function attachResumePdf(
  selectors: string[],
  filename: string,
  base64Pdf?: string
): boolean {
  // Never attach a stand-in file: without the real PDF the user attaches one.
  if (!base64Pdf) return false;
  const bytes = Uint8Array.from(atob(base64Pdf), (c) => c.charCodeAt(0));

  const file = new File([bytes], filename, { type: 'application/pdf' });
  const dt = new DataTransfer();
  dt.items.add(file);

  for (const selector of selectors) {
    const el = document.querySelector(selector);
    if (el instanceof HTMLInputElement && el.type === 'file') {
      el.files = dt.files;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
  }
  return false;
}

export function hasCaptchaPresent(): boolean {
  return Boolean(
    document.querySelector(
      'iframe[src*="recaptcha"], iframe[src*="hcaptcha"], .cf-turnstile, [data-sitekey]'
    )
  );
}

export function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/);
  const firstName = parts[0] ?? '';
  const lastName = parts.slice(1).join(' ');
  return { firstName, lastName };
}

type ContentMessage =
  | { type: 'AUTOAPPLY_PING' }
  | { type: 'AUTOAPPLY_FILL'; payload: AutofillPayload; mode?: 'review' | 'auto' };

/**
 * Listens for the background script. "review" fills the form and stops, so the
 * user checks and submits. "auto" fills, runs every safety check, and submits.
 */
export function registerAtsMessageListener(
  handler: (payload: AutofillPayload) => FillResult
): void {
  chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
    if (typeof message !== 'object' || message === null || !('type' in message)) return false;
    const msg = message as ContentMessage;

    if (msg.type === 'AUTOAPPLY_PING') {
      sendResponse({ ready: true });
      return false;
    }
    if (msg.type !== 'AUTOAPPLY_FILL') return false;

    if (msg.mode === 'auto') {
      fillAndSubmit(handler, msg.payload)
        .then(sendResponse)
        .catch((err: unknown) =>
          sendResponse({
            stage: 'stopped',
            outcome: 'FAILED',
            reason: err instanceof Error ? err.message : 'The page script failed',
            filledFields: 0,
          })
        );
      return true;
    }

    sendResponse(handler(msg.payload));
    return false;
  });
}
