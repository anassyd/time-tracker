import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Vite requires a default export for its config file.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // shadcn/ui convention: `@/…` → `src/…` (mirrors `paths` in tsconfig.json).
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 5173 },
});
