/**
 * MySQL connection settings from the environment.
 * Accepts our MYSQL_* names, Hostinger's DB_* names, or a DATABASE_URL
 * (mysql://user:password@host:3306/database), whichever is present.
 */
export function mysqlConfig(env = process.env) {
  const url = parseUrl(env.DATABASE_URL);
  const host = env.MYSQL_HOST || env.DB_HOST || url.host;
  const database = env.MYSQL_DATABASE || env.DB_NAME || url.database;
  const user = env.MYSQL_USER || env.DB_USER || url.user;
  const password = env.MYSQL_PASSWORD ?? env.DB_PASSWORD ?? url.password;
  if (!host || !database || !user || password === undefined) {
    throw new Error('Configure MYSQL_HOST, MYSQL_DATABASE, MYSQL_USER and MYSQL_PASSWORD.');
  }
  const ssl = (env.MYSQL_SSL || env.DB_SSL || '').toLowerCase() === 'true';
  return {
    host: host.trim(), port: Number(env.MYSQL_PORT || env.DB_PORT || url.port || 3306),
    database: database.trim(), user: user.trim(), password,
    charset: 'utf8mb4', connectTimeout: 10000,
    supportBigNumbers: true, bigNumberStrings: false, decimalNumbers: true,
    ...(ssl ? { ssl: { rejectUnauthorized: true } } : {}),
  };
}

function parseUrl(value) {
  if (!value) return {};
  try {
    const u = new URL(value);
    if (!/^mysql2?:$/.test(u.protocol)) return {};
    return { host: u.hostname, port: u.port, user: decodeURIComponent(u.username), password: decodeURIComponent(u.password), database: u.pathname.replace(/^\//, '') };
  } catch { return {}; }
}
