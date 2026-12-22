/** Dev-only logger: silent in production builds. Never pass tokens or personal data. */
export const logger = {
  warn(message: string, meta?: unknown): void {
    if (__DEV__) console.warn(`[time-tracker] ${message}`, meta ?? '');
  },
  error(message: string, meta?: unknown): void {
    if (__DEV__) console.error(`[time-tracker] ${message}`, meta ?? '');
  },
};
