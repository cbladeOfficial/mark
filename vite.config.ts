import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const pkg = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version?: string;
};
const appVersion = pkg.version || '1.0.0';
const buildTimestamp = new Date().toISOString();

// https://vite.dev/config/
export default defineConfig({
  base: './',
  define: {
    __MARK_APP_VERSION__: JSON.stringify(appVersion),
    __MARK_BUILD_TIMESTAMP__: JSON.stringify(buildTimestamp),
  },
  plugins: [
    react(),
    {
      name: 'mark-write-build-info',
      closeBundle() {
        const distDir = path.resolve(process.cwd(), 'dist');
        if (fs.existsSync(distDir)) {
          fs.writeFileSync(
            path.join(distDir, 'build-info.json'),
            JSON.stringify({ version: appVersion, builtAt: buildTimestamp }, null, 2)
          );
        }
      },
    },
  ],
});
