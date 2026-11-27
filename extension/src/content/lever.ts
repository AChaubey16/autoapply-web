import type { AutofillPayload } from '@shared/types/api';
import {
  attachResumePdf,
  fillFirstMatching,
  hasCaptchaPresent,
  registerAtsMessageListener,
  selectOptionByText,
  type FillResult,
} from '../lib/domFiller';

function fillLever(payload: AutofillPayload): FillResult {
  let filledFields = 0;

  if (fillFirstMatching(['input[name="name"]'], payload.resume.name)) filledFields += 1;
  if (fillFirstMatching(['input[name="email"]'], payload.resume.email)) filledFields += 1;
  if (fillFirstMatching(['input[name="phone"]'], payload.resume.phone)) filledFields += 1;
  if (fillFirstMatching(['input[name="urls[LinkedIn]"]'], payload.vault.linkedinUrl)) {
    filledFields += 1;
  }
  if (fillFirstMatching(['input[name="urls[GitHub]"]'], payload.vault.githubUrl)) {
    filledFields += 1;
  }
  if (fillFirstMatching(['input[name="urls[Portfolio]"]'], payload.vault.portfolioUrl)) {
    filledFields += 1;
  }

  selectOptionByText(['select[name="eeo[gender]"]'], payload.vault.eeoGender);
  selectOptionByText(['select[name="eeo[race]"]'], payload.vault.eeoEthnicity);
  selectOptionByText(['select[name="eeo[veteran]"]'], payload.vault.eeoVeteranStatus);

  const attachedResume = attachResumePdf(
    ['input[name="resume"]', 'input[type="file"]'],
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
      : 'Populated Lever form; review and submit manually.',
  };
}

registerAtsMessageListener(fillLever);
