export const PUBLIC_DOMAINS = new Set([
  'gmail.com','yahoo.com','outlook.com','hotmail.com','hotmail.co.uk','icloud.com','proton.me','protonmail.com','aol.com'
]);

export function validateCollegeEmail(email) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return 'Enter a valid email address';
  const domain = normalized.split('@')[1];
  if (PUBLIC_DOMAINS.has(domain)) return 'Public email addresses are not allowed';
  const allowed = (process.env.ALLOWED_EMAIL_DOMAINS || '').split(',').map(v => v.trim().toLowerCase()).filter(Boolean);
  if (!allowed.length) return 'The college email domain is not configured';
  if (!allowed.includes(domain)) return `Use an institutional email ending in ${allowed.map(v => `@${v}`).join(' or ')}`;
  return null;
}
