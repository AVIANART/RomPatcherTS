import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
    root: fileURLToPath(new URL('.', import.meta.url)),
    resolve: {
        alias: {
            '@avianart/rom-patcher-ts': fileURLToPath(new URL('../src/index.ts', import.meta.url)),
        },
    },
    server: {
        port: 5174,
    },
});
