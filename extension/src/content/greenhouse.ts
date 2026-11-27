import type { AutofillPayload } from '@shared/types/api';
import {
  attachResumePdf,
  fillFirstMatching,
  hasCaptchaPresent,
  registerAtsMessageListener,
  selectOptionByText,
  splitFullName,
  type FillResult,
} from '../lib/domFiller';

function fillGreenhouse(payload: AutofillPayload): FillResult {
  const { firstName, lastName } = splitFullName(payload.resume.name);
  let filledFields = 0;

  if (fillFirstMatching(['#first_name', 'input[name="job_application[first_name]"]'], firstName)) {
    filledFields += 1;
  }
  if (fillFirstMatching(['#last_name', 'input[name="job_application[last_name]"]'], lastName)) {
    filledFields += 1;
  }
  if (fillFirstMatching(['#email', 'input[name="job_application[email]"]'], payload.resume.email)) {
    filledFields += 1;
  }
  if (fillFirstMatching(['#phone', 'input[name="job_application[phone]"]'], payload.resume.phone)) {
    filledFields += 1;
  }
  if (
    fillFirstMatching(
      ['input[autocomplete="url"]', 'input[name*="linkedin" i]', 'input[id*="linkedin" i]'],
      payload.vault.linkedinUrl
    )
  ) {
    filledFields += 1;
  }
  if (
    fillFirstMatching(
      ['input[name*="github" i]', 'input[id*="github" i]'],
      payload.vault.githubUrl
    )
  ) {
    filledFields += 1;
  }

  selectOptionByText(['select[id*="gender" i]'], payload.vault.eeoGender);
  selectOptionByText(['select[id*="hispanic" i]', 'select[id*="race" i]'], payload.vault.eeoEthnicity);
  selectOptionByText(['select[id*="veteran" i]'], payload.vault.eeoVeteranStatus);
  selectOptionByText(['select[id*="disability" i]'], payload.vault.eeoDisabilityStatus);

  const attachedResume = attachResumePdf(
    ['input#resume', 'input[type="file"][name*="resume" i]', 'input[type="file"]'],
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
      : 'Populated fields; review and submit manually.',
  };
}

registerAtsMessageListener(fillGreenhouse);
