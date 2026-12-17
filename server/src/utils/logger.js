const format = (level, message, meta) => {
  const ts = new Date().toISOString();
  const suffix = meta ? ` ${JSON.stringify(meta)}` : '';
  return `[${ts}] [${level}] ${message}${suffix}`;
};

export const logger = {
  info: (msg, meta) => {
    if (process.env.NODE_ENV !== 'test') console.log(format('INFO', msg, meta));
  },
  warn: (msg, meta) => {
    if (process.env.NODE_ENV !== 'test') console.warn(format('WARN', msg, meta));
  },
  error: (msg, meta) => {
    console.error(format('ERROR', msg, meta));
  }
};
