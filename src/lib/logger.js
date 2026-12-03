const levels = { silent: 0, info: 1, debug: 2 };

export function createLogger(level = 'info') {
  const threshold = levels[level] ?? levels.info;
  return {
    info(message) {
      if (threshold >= levels.info) console.log(`[solana-auditor] ${message}`);
    },
    debug(message) {
      if (threshold >= levels.debug) console.error(`[debug] ${message}`);
    },
    error(message) {
      console.error(`[error] ${message}`);
    },
  };
}
