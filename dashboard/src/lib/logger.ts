/** Console wrapper that stays silent in production builds. Never pass tokens or personal data. */
export const logger = {
  warn(message: string, detail?: unknown): void {
    if (import.meta.env.DEV) console.warn(message, detail);
  },
  error(message: string, detail?: unknown): void {
    if (import.meta.env.DEV) console.error(message, detail);
  },
};
