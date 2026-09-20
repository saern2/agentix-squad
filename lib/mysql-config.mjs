export function mysqlConfig(env = process.env) {
  if (!env.MYSQL_HOST || !env.MYSQL_DATABASE || !env.MYSQL_USER || !env.MYSQL_PASSWORD) {
    throw new Error('Configure MYSQL_HOST, MYSQL_DATABASE, MYSQL_USER and MYSQL_PASSWORD.');
  }
  return {
    host: env.MYSQL_HOST, port: Number(env.MYSQL_PORT || 3306),
    database: env.MYSQL_DATABASE, user: env.MYSQL_USER, password: env.MYSQL_PASSWORD,
    charset: 'utf8mb4', connectTimeout: 10000,
    supportBigNumbers: true, bigNumberStrings: false, decimalNumbers: true,
    ...(env.MYSQL_SSL === 'true' ? { ssl: { rejectUnauthorized: true } } : {}),
  };
}
