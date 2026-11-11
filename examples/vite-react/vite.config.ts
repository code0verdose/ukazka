import react from '@vitejs/plugin-react';
import { ukazka } from 'ukazka/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [ukazka(), react()],
  server: { port: 5180, strictPort: true },
});
