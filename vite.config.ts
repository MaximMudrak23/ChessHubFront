import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { resolveApiOrigin } from './src/api/apiOrigin'

function securityHeaders(apiOrigin: string) {
  const socketOrigin = apiOrigin.replace(/^http/, 'ws');
  const mediaOrigins = `${apiOrigin} https://res.cloudinary.com`;
  const otherSideFrame = 'https://shared.fastly.steamstatic.com/community_assets/images/items/251110/6e7e7168dc57947b87333038e60b397af824b0bf.png';

  return {
    'Content-Security-Policy': [
      "default-src 'none'",
      "script-src 'self'",
      "style-src 'self' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      `img-src 'self' data: blob: ${mediaOrigins} ${otherSideFrame}`,
      `media-src 'self' ${mediaOrigins}`,
      `connect-src 'self' ${apiOrigin} ${socketOrigin}`,
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; '),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  };
}

export default defineConfig(({ mode }) => {
  const { VITE_API_URL } = loadEnv(mode, process.cwd(), 'VITE_');
  const headers = securityHeaders(resolveApiOrigin(VITE_API_URL));

  return {
    plugins: [
      react(),
      {
        name: 'chesshub-security-headers',
        apply: 'build',
        generateBundle() {
          const lines = Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`);
          this.emitFile({ type: 'asset', fileName: '_headers', source: ['/*', ...lines, ''].join('\n') });
        },
      },
    ],
    preview: { headers },
    resolve: {
      alias: [
        { find: '@', replacement: path.resolve(__dirname, './src') },
        { find: /^lottie-web$/, replacement: 'lottie-web/build/player/lottie_light.js' },
      ],
    },
  };
})
