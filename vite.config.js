import { defineConfig } from 'vite';

export default defineConfig({
    base: '/experiment-comparator-frontend/',

    server: {
        host: '127.0.0.1',
        port: 5173,
        strictPort: true,
    },

    preview: {
        host: '127.0.0.1',
        port: 4173,
        strictPort: true,
    },
});
