import { exports } from 'cloudflare:workers';
import { describe, it, expect, vi } from 'vitest';
import worker from '../src';

describe('mail worker', () => {
	it('passes the original root request and asset response through unchanged', async () => {
		const request = new Request('https://example.test/');
		const response = new Response(null, { status: 304 });
		const assets = { fetch: vi.fn(async () => response) };

		expect(await worker.fetch(request, { assets })).toBe(response);
		expect(assets.fetch).toHaveBeenCalledWith(request);
	});

	it('serves frontend HTML through the assets binding with the root query intact', async () => {
		const response = await exports.default.fetch('https://example.test/?lang=en');
		expect(response.status).toBe(200);
		expect(response.headers.get('content-type')).toContain('text/html');
		expect(await response.text()).toBe('<title>Cloud Mail</title>/?lang=en');
	});
});
