/**
 * Runs once when the Node.js server starts (Next.js instrumentation hook).
 * Ensures the MySQL tables exist and are up to date, so a deploy that only
 * runs `npm run build` still gets the schema. Errors are logged, never fatal:
 * the site keeps serving and reports "temporarily unavailable" on writes.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  try {
    const { ensureSchemaFromEnv } = await import('./lib/schema.mjs');
    await ensureSchemaFromEnv();
    console.log('Database schema verified at start-up.');
  } catch (error) {
    console.error('Database schema check failed at start-up:', error instanceof Error ? error.message : error);
  }
}
