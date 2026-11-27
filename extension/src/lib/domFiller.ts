import type { AutofillPayload } from '@shared/types/api';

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
  const bytes = base64Pdf
    ? Uint8Array.from(atob(base64Pdf), (c) => c.charCodeAt(0))
    : new TextEncoder().encode('%PDF-1.4\n% AutoApply tailored resume placeholder\n');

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

export function registerAtsMessageListener(
  handler: (payload: AutofillPayload) => FillResult
): void {
  chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
    if (
      typeof message === 'object' &&
      message !== null &&
      'type' in message &&
      (message as { type: string }).type === 'AUTOAPPLY_FILL' &&
      'payload' in message
    ) {
      const result = handler((message as { payload: AutofillPayload }).payload);
      sendResponse(result);
      return true;
    }
    return false;
  });
}
