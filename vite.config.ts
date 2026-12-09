import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

const sourceRoot = fileURLToPath(new URL('./src', import.meta.url));
const entries = Object.fromEntries(
    readdirSync(sourceRoot, { recursive: true, encoding: 'utf8' })
        .filter(file => file.endsWith('.ts') && !file.endsWith('.d.ts'))
        .map(file => [
            file.replace(/\\/g, '/').slice(0, -3),
            resolve(sourceRoot, file)
        ])
);

export default defineConfig({
    plugins: [dts({
        tsconfigPath: './tsconfig.build.json',
        copyDtsFiles: true
    })],

    build: {
        target: 'es2022',
        lib: {
            entry: entries,
            formats: ['es'],
            fileName: (_format, entryName) => `${entryName}.js`
        },
        rollupOptions: {
            external: ['ofetch', 'vue', /^@vue\//, /^@gtatunes\//, 'eventemitter3']
        },
        sourcemap: true,
        minify: true
    }
});
