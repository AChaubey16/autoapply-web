import type { AutofillPayload } from '@shared/types/api';
import {
  attachResumePdf,
  fillFirstMatching,
  hasCaptchaPresent,
  registerAtsMessageListener,
  type FillResult,
} from '../lib/domFiller';

function fillAshby(payload: AutofillPayload): FillResult {
  let filledFields = 0;

  if (
    fillFirstMatching(
      ['input[name="_systemfield_name"]', 'input[placeholder*="Full name" i]'],
      payload.resume.name
    )
  ) {
    filledFields += 1;
  }
  if (
    fillFirstMatching(
      ['input[name="_systemfield_email"]', 'input[type="email"]'],
      payload.resume.email
    )
  ) {
    filledFields += 1;
  }
  if (fillFirstMatching(['input[type="tel"]', 'input[name*="phone" i]'], payload.resume.phone)) {
    filledFields += 1;
  }
  if (fillFirstMatching(['input[name*="linkedin" i]'], payload.vault.linkedinUrl)) {
    filledFields += 1;
  }
  if (fillFirstMatching(['input[name*="github" i]'], payload.vault.githubUrl)) {
    filledFields += 1;
  }

  const attachedResume = attachResumePdf(
    ['input[type="file"][accept*="pdf" i]', 'input[type="file"]'],
    payload.pdfFilename,
    payload.pdfBase64
  );

  const captchaDetected = hasCaptchaPresent();
  return {
    filledFields,
    attachedResume,
    captchaDetected,
    haltedReason: captchaDetected
      ? 'CAPTCHA detected — halted before final submission.'
      : 'Populated Ashby form; review and submit manually.',
  };
}

registerAtsMessageListener(fillAshby);
