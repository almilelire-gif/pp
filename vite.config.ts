import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // El chunk de Firebase (~620 kB, ~190 kB gzip) solo se descarga en modo Firebase y
    // con import() dinámico, nunca en la carga inicial ni en modo demo.
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // Firebase es la dependencia más pesada: en su propio chunk se cachea entre despliegues.
        manualChunks: { firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'] },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
