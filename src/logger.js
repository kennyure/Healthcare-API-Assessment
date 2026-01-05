const serialize = (level, message, meta) => {
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString()
  };
  if (meta && Object.keys(meta).length > 0) {
    entry.meta = meta;
  }
  return JSON.stringify(entry);
};

const log = (level, message, meta) => {
  const line = serialize(level, message, meta);
  if (level === 'error') {
    console.error(line);
  } else {
    console.log(line);
  }
};

export const logger = {
  info: (message, meta) => log('info', message, meta),
  warn: (message, meta) => log('warn', message, meta),
  error: (message, meta) => log('error', message, meta)
};

