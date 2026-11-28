let startupChecked = false;

export function logError(context, error) {
  console.error(`[Campus Ride] ${context}`, {
    message: error?.message || String(error),
    code: error?.code,
    details: error?.details,
    hint: error?.hint,
    name: error?.name
  });
}

export function validateRequiredEnv() {
  if (startupChecked) return;
  startupChecked = true;
  const required = [
    'SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY',
    'JWT_SECRET',
    'SMTP_HOST',
    'SMTP_PORT',
    'SMTP_USER',
    'SMTP_PASS'
  ];
  const missing = required.filter((name) => !process.env[name]?.trim());
  if (missing.length) {
    console.error(`[Campus Ride] Startup configuration error: missing required environment variables: ${missing.join(', ')}`);
  }
}
