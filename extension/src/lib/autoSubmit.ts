import type { AutofillPayload, ScreeningQuestionAnswer } from '@shared/types/api';
import { hasCaptchaPresent, setNativeValue, type FillResult } from './domFiller';

/** What the content script tells the background after an auto-apply fill. */
export type AutoFillResponse =
  | { stage: 'clicked'; filledFields: number; answeredQuestions: number }
  | { stage: 'stopped'; outcome: 'NEEDS_ATTENTION' | 'FAILED'; reason: string; filledFields: number; missing?: string[] };

const SUBMIT_TEXT = /^\s*(submit( your)? application|submit|send application|apply( now)?)\s*$/i;

function isVisible(el: Element): boolean {
  const html = el as HTMLElement;
  if (html.hidden || html.closest('[hidden], [aria-hidden="true"]')) return false;
  const style = getComputedStyle(html);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  const rect = html.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

/** The application form: the one holding the resume upload, else the one with the most fields. */
export function findApplicationForm(root: ParentNode = document): HTMLFormElement | null {
  const forms = Array.from(root.querySelectorAll('form'));
  const withFile = forms.find((f) => f.querySelector('input[type="file"]'));
  if (withFile) return withFile;
  return forms.sort((a, b) => b.elements.length - a.elements.length)[0] ?? null;
}

/** A readable name for a field, for the "needs you" list. */
export function labelFor(el: Element): string {
  const id = el.getAttribute('id');
  const doc = el.ownerDocument;
  const byFor = id ? doc.querySelector(`label[for="${CSS.escape(id)}"]`) : null;
  const text =
    byFor?.textContent ||
    el.closest('label')?.textContent ||
    el.getAttribute('aria-label') ||
    (el.getAttribute('aria-labelledby') &&
      doc.getElementById(el.getAttribute('aria-labelledby') ?? '')?.textContent) ||
    el.closest('fieldset')?.querySelector('legend')?.textContent ||
    el.getAttribute('placeholder') ||
    el.getAttribute('name') ||
    'Unnamed field';
  return text.replace(/\s+/g, ' ').replace(/\*/g, '').trim().slice(0, 120);
}

function isRequired(el: Element): boolean {
  return (
    (el as HTMLInputElement).required === true ||
    el.getAttribute('aria-required') === 'true'
  );
}

/** Required fields that are still empty. An empty list means the form is complete. */
export function missingRequiredFields(form: HTMLFormElement): string[] {
  const missing: string[] = [];
  const seenRadioGroups = new Set<string>();
  const fields = form.querySelectorAll('input, select, textarea');

  for (const el of Array.from(fields)) {
    if (!isRequired(el)) continue;
    if (el instanceof HTMLInputElement) {
      if (['hidden', 'submit', 'button'].includes(el.type) || el.disabled) continue;
      if (el.type === 'radio') {
        if (seenRadioGroups.has(el.name)) continue;
        seenRadioGroups.add(el.name);
        const group = form.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${CSS.escape(el.name)}"]`);
        if (!Array.from(group).some((r) => r.checked)) missing.push(labelFor(el));
        continue;
      }
      if (el.type === 'checkbox') {
        if (!el.checked) missing.push(labelFor(el));
        continue;
      }
      if (el.type === 'file') {
        if (!el.files || el.files.length === 0) missing.push(labelFor(el));
        continue;
      }
      if (!isVisible(el)) continue;
      if (!el.value.trim()) missing.push(labelFor(el));
    } else if (el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) {
      if (el.disabled || !isVisible(el)) continue;
      if (!el.value.trim()) missing.push(labelFor(el));
    }
  }
  return Array.from(new Set(missing));
}

/** The form's submit control, preferring an explicit submit button. */
export function findSubmitButton(form: HTMLFormElement): HTMLElement | null {
  const explicit = Array.from(
    form.querySelectorAll<HTMLElement>('button[type="submit"], input[type="submit"], #submit_app, #btn-submit')
  ).find((b) => isVisible(b) && !(b as HTMLButtonElement).disabled);
  if (explicit) return explicit;

  const scope: ParentNode = form.ownerDocument;
  return (
    Array.from(scope.querySelectorAll<HTMLElement>('button, [role="button"]')).find(
      (b) => isVisible(b) && !(b as HTMLButtonElement).disabled && SUBMIT_TEXT.test(b.textContent ?? '')
    ) ?? null
  );
}

/** Fills free-text screening questions whose label matches a saved question. */
export function fillScreeningAnswers(form: HTMLFormElement, answers: ScreeningQuestionAnswer[]): number {
  if (!answers.length) return 0;
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  const saved = answers
    .filter((a) => a.question && a.answer)
    .map((a) => ({ q: norm(a.question), answer: a.answer }));
  let filled = 0;

  for (const el of Array.from(form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    'textarea, input[type="text"], input:not([type])'
  ))) {
    if (el.value.trim() || el.disabled || el.readOnly) continue;
    const label = norm(labelFor(el));
    if (label.length < 6) continue;
    const match = saved.find((s) => s.q.length >= 6 && (label.includes(s.q) || s.q.includes(label)));
    if (match) {
      setNativeValue(el, match.answer);
      filled += 1;
    }
  }
  return filled;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Auto-apply: fill, check everything a careful person would check, and only then
 * press submit. Any doubt stops the attempt and leaves it for the user.
 */
export async function fillAndSubmit(
  fill: (payload: AutofillPayload) => FillResult,
  payload: AutofillPayload
): Promise<AutoFillResponse> {
  if (!payload.pdfBase64) {
    return { stage: 'stopped', outcome: 'NEEDS_ATTENTION', reason: 'No tailored resume PDF to attach yet', filledFields: 0 };
  }
  if (hasCaptchaPresent()) {
    return { stage: 'stopped', outcome: 'NEEDS_ATTENTION', reason: 'The form has a CAPTCHA', filledFields: 0 };
  }

  const result = fill(payload);
  const form = findApplicationForm();
  if (!form) {
    return { stage: 'stopped', outcome: 'FAILED', reason: 'Could not find the application form on the page', filledFields: result.filledFields };
  }
  const answeredQuestions = fillScreeningAnswers(form, payload.screeningAnswers ?? []);

  // Let the site's own scripts react to the new values before checking.
  await wait(1200);

  if (hasCaptchaPresent()) {
    return { stage: 'stopped', outcome: 'NEEDS_ATTENTION', reason: 'The form has a CAPTCHA', filledFields: result.filledFields };
  }
  if (!result.attachedResume) {
    return { stage: 'stopped', outcome: 'NEEDS_ATTENTION', reason: 'Could not attach the resume', filledFields: result.filledFields };
  }
  const missing = missingRequiredFields(form);
  if (missing.length) {
    return {
      stage: 'stopped',
      outcome: 'NEEDS_ATTENTION',
      reason: `Needs your answer: ${missing.slice(0, 5).join('; ')}${missing.length > 5 ? ` and ${missing.length - 5} more` : ''}`,
      filledFields: result.filledFields,
      missing,
    };
  }
  const submit = findSubmitButton(form);
  if (!submit) {
    return { stage: 'stopped', outcome: 'FAILED', reason: 'Could not find the submit button', filledFields: result.filledFields };
  }

  submit.click();
  return { stage: 'clicked', filledFields: result.filledFields + answeredQuestions, answeredQuestions };
}
