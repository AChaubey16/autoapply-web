import type { AutofillPayload } from '@shared/types/api';
import {
  attachResumePdf,
  fillFirstMatching,
  hasCaptchaPresent,
  registerAtsMessageListener,
  splitFullName,
  type FillResult,
} from '../lib/domFiller';

function fillWorkday(payload: AutofillPayload): FillResult {
  const { firstName, lastName } = splitFullName(payload.resume.name);
  let filledFields = 0;

  if (
    fillFirstMatching(
      ['input[data-automation-id="legalNameSection_firstName"]', 'input[name*="firstName" i]'],
      firstName
    )
  ) {
    filledFields += 1;
  }
  if (
    fillFirstMatching(
      ['input[data-automation-id="legalNameSection_lastName"]', 'input[name*="lastName" i]'],
      lastName
    )
  ) {
    filledFields += 1;
  }
  if (
    fillFirstMatching(
      ['input[data-automation-id="email"]', 'input[type="email"]'],
      payload.resume.email
    )
  ) {
    filledFields += 1;
  }
  if (
    fillFirstMatching(
      ['input[data-automation-id="phone-number"]', 'input[type="tel"]'],
      payload.resume.phone
    )
  ) {
    filledFields += 1;
  }

  const attachedResume = attachResumePdf(
    ['input[data-automation-id="file-upload-input-ref"]', 'input[type="file"]'],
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
      : 'Populated Workday step; advance and submit manually.',
  };
}

registerAtsMessageListener(fillWorkday);
