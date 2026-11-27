import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { renderPage } from './src/render/page.ts';

// Renders the whole page at build time from data/resume.json and data/blog.json
// (both refreshed by `npm run fetch-data`), so the HTML is complete without JavaScript.
function portfolio(): Plugin {
  return {
    name: 'portfolio-render',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const resume = JSON.parse(readFileSync('data/resume.json', 'utf8'));
        const blog = JSON.parse(readFileSync('data/blog.json', 'utf8'));
        const page = renderPage({
          resume,
          posts: blog.posts ?? [],
          build: {
            sha: process.env.GIT_SHA ?? '',
            date: process.env.BUILD_DATE ? new Date(process.env.BUILD_DATE) : new Date(),
          },
        });
        return html.replace('<!--head-->', page.head).replace('<!--body-->', page.body);
      },
    },
    configureServer(server) {
      server.watcher.add(['data/resume.json', 'data/blog.json']);
      server.watcher.on('change', (file) => {
        if (file.includes('/data/')) server.ws.send({ type: 'full-reload' });
      });
    },
  };
}

export default defineConfig({
  plugins: [portfolio()],
  build: {
    target: 'es2022',
    modulePreload: { polyfill: false },
    assetsInlineLimit: 0, // no data: URIs, keeps the CSP simple
  },
});
