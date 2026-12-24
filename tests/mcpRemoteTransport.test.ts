import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type IncomingHttpHeaders } from 'node:http';
import type { AddressInfo } from 'node:net';
import { remoteTransportOptions, resolveHeaders, toServerUrl } from '../void-src/src/vs/workbench/contrib/void/common/mcpRemoteTransport.ts';
import { SSEClientTransport } from '../void-src/node_modules/@modelcontextprotocol/sdk/dist/esm/client/sse.js';
import { StreamableHTTPClientTransport } from '../void-src/node_modules/@modelcontextprotocol/sdk/dist/esm/client/streamableHttp.js';

describe('mcpRemoteTransport', () => {
	test('toServerUrl turns an mcp.json string into a URL with href', () => {
		const url = toServerUrl(' https://mcp.example.com/sse\r\n');
		assert.ok(url instanceof URL);
		assert.equal(url.href, 'https://mcp.example.com/sse');
		const same = new URL('http://127.0.0.1:1/mcp');
		assert.equal(toServerUrl(same), same);
		assert.throws(() => toServerUrl('not a url'));
	});

	test('resolveHeaders expands ${env:NAME} and ${NAME}, blanks unknown names', () => {
		const out = resolveHeaders(
			{ Authorization: 'Bearer ${env:TOKEN_A}', 'X-B': '${TOKEN_B}', 'X-C': '${env:MISSING}', 'X-D': 'plain' },
			{ TOKEN_A: 'aaa', TOKEN_B: 'bbb' },
		);
		assert.deepEqual(out, { Authorization: 'Bearer aaa', 'X-B': 'bbb', 'X-C': '', 'X-D': 'plain' });
		assert.deepEqual(resolveHeaders(undefined, {}), {});
	});

	test('eventSourceInit.fetch merges configured headers over SDK headers', async () => {
		let seen: Headers | undefined;
		const fakeFetch = async (_url: string | URL, init?: RequestInit) => { seen = new Headers(init?.headers); return new Response(''); };
		const opts = remoteTransportOptions({ Authorization: 'Bearer x' }, fakeFetch);
		await opts.eventSourceInit.fetch('http://h/sse', { headers: { Accept: 'text/event-stream' } });
		assert.equal(seen?.get('authorization'), 'Bearer x');
		assert.equal(seen?.get('accept'), 'text/event-stream');
		assert.deepEqual(opts.requestInit.headers, { Authorization: 'Bearer x' });
	});

	test('real SDK transports send configured headers (SSE stream opens with a string url)', async () => {
		const seen: { method?: string; path?: string; headers: IncomingHttpHeaders }[] = [];
		const server = createServer((req, res) => {
			seen.push({ method: req.method, path: req.url, headers: req.headers });
			if (req.method === 'GET' && req.url === '/sse') {
				res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
				res.write('event: endpoint\ndata: /messages\n\n');
				return;
			}
			if (req.method === 'POST' && req.url === '/messages') { req.resume(); res.writeHead(202).end(); return; }
			req.resume();
			res.writeHead(401, { 'Content-Type': 'application/json' }).end('{"error":"unauthorized"}');
		});
		await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
		const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
		const headers = resolveHeaders({ Authorization: 'Bearer ${env:T}' }, { T: 'tok' });
		const opts = remoteTransportOptions(headers);
		try {
			const sse = new SSEClientTransport(toServerUrl(`${base}/sse`), opts);
			await sse.start();
			await sse.send({ jsonrpc: '2.0', id: 1, method: 'ping' });
			await sse.close();

			const http = new StreamableHTTPClientTransport(toServerUrl(`${base}/mcp`), { requestInit: opts.requestInit });
			await http.start();
			await assert.rejects(http.send({ jsonrpc: '2.0', id: 2, method: 'ping' }), /401/);
			await http.close();
		} finally {
			server.closeAllConnections();
			await new Promise(r => server.close(r));
		}
		const get = seen.find(s => s.method === 'GET' && s.path === '/sse');
		const post = seen.find(s => s.method === 'POST' && s.path === '/messages');
		const httpPost = seen.find(s => s.method === 'POST' && s.path === '/mcp');
		assert.equal(get?.headers.authorization, 'Bearer tok');
		assert.equal(post?.headers.authorization, 'Bearer tok');
		assert.equal(httpPost?.headers.authorization, 'Bearer tok');
	});
});
