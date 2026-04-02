import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		cloudflareTest({
			main: './src/index.js',
			miniflare: {
				compatibilityDate: '2025-11-01',
				compatibilityFlags: ['nodejs_compat'],
				serviceBindings: {
					assets(request) {
						const { pathname, search } = new URL(request.url);
						return new Response(`<title>Cloud Mail</title>${pathname}${search}`, {
							headers: { 'content-type': 'text/html' },
						});
					},
				},
			},
		}),
	],
});
