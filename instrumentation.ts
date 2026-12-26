/**
 * Runs once when the Node.js server starts (Next.js instrumentation hook).
 * Ensures the MySQL tables exist and are up to date, so a deploy that only
 * runs `npm run build` still gets the schema. Never fatal: write routes call
 * the same memoised check again before their first query.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  try {
    const { ensureSchemaOnce } = await import('./lib/database');
    const status = await ensureSchemaOnce();
    console.log(status.ok ? 'Database schema verified at start-up.' : `Database schema check failed at start-up: ${status.error}`);
    if (status.ok) {
      const { tidy } = await import('./lib/housekeeping');
      await tidy();
      setInterval(() => void tidy(), 86_400_000).unref();
    }
  } catch (error) {
    console.error('Database schema check could not run:', error instanceof Error ? error.message : error);
  }
}
