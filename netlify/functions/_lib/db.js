import { createClient } from '@supabase/supabase-js';
import { logError, validateRequiredEnv } from './env.js';

export function getDb() {
  validateRequiredEnv();
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const error = new Error('Supabase environment variables are not configured');
    logError('getDb: missing Supabase configuration', error);
    throw error;
  }
  try {
    return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
  } catch (error) {
    logError('getDb: could not create Supabase client', error);
    throw error;
  }
}
