const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const LINK = /\b(?:https?:\/\/|www\.)\S+/gi;
const PROFILE_LINK = /\b(?:linkedin\.com|github\.com|gitlab\.com)\/\S+/gi;
const PHONE = /\+\d{9,15}\b|(?<![\w+])\+?\(?\d{1,4}\)?(?:[\s.-]\(?\d{2,4}\)?){2,}(?!\w)/g;

const MIN_PHONE_DIGITS = 9;

function redactPhone(match: string): string {
  const digits = match.replace(/\D/g, "");
  if (digits.length < MIN_PHONE_DIGITS) {
    return match;
  }
  return "[phone]";
}

export function redact(text: string): string {
  const withoutEmails = text.replace(EMAIL, "[email]");
  const withoutLinks = withoutEmails.replace(LINK, "[link]").replace(PROFILE_LINK, "[link]");
  const withoutPhones = withoutLinks.replace(PHONE, redactPhone);
  return withoutPhones;
}
