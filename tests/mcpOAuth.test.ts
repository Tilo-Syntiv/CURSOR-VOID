import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { createMcpOAuthProvider, mcpOAuthStorePath, oauthServerUrl } from '../void-src/src/vs/workbench/contrib/void/common/mcpOAuth.ts';

describe('mcpOAuth', () => {
	test('store path is under the user .cursor-void folder, including a Windows home', () => {
		const path = mcpOAuthStorePath('C:\\Users\\lazar');
		assert.match(path, /cursor-void/);
		assert.match(path, /mcp-oauth\.json$/);
	});

	test('provider saves and reloads tokens without printing them', async () => {
		const dir = mkdtempSync(join(tmpdir(), 'cv-oauth-'));
		const storePath = join(dir, 'mcp-oauth.json');
		const provider = createMcpOAuthProvider({
			serverKey: 'https://mcp.example.com/mcp',
			storePath,
			openUrl: () => {},
		});
		await provider.saveTokens({ access_token: 'tok', token_type: 'Bearer' });
		await provider.saveCodeVerifier('verifier');
		const again = createMcpOAuthProvider({
			serverKey: 'https://mcp.example.com/mcp',
			storePath,
			openUrl: () => {},
		});
		assert.equal((await again.tokens())?.access_token, 'tok');
		assert.equal(await again.codeVerifier(), 'verifier');
		const raw = readFileSync(storePath, 'utf8');
		assert.match(raw, /mcp\.example\.com/);
	});

	test('keeps the MCP URL when that origin already publishes OAuth metadata', async () => {
		const server = createServer((req, res) => {
			if (req.url === '/.well-known/oauth-authorization-server') {
				res.writeHead(200, { 'content-type': 'application/json' });
				res.end(JSON.stringify({ issuer: 'http://mcp.test' }));
				return;
			}
			if (req.url === '/.well-known/oauth-protected-resource') {
				res.writeHead(200, { 'content-type': 'application/json' });
				res.end(JSON.stringify({ authorization_servers: ['http://auth.test'] }));
				return;
			}
			res.writeHead(404);
			res.end();
		});
		await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
		const address = server.address();
		const port = typeof address === 'object' && address ? address.port : 0;
		try {
			assert.equal(await oauthServerUrl(`http://127.0.0.1:${port}/mcp`), `http://127.0.0.1:${port}/mcp`);
		} finally {
			server.close();
		}
	});

	test('follows the protected-resource authorization server when the MCP origin has no metadata', async () => {
		const authServer = createServer((req, res) => {
			res.writeHead(404);
			res.end();
		});
		const mcpServer = createServer((req, res) => {
			if (req.url === '/.well-known/oauth-protected-resource') {
				const address = authServer.address();
				const port = typeof address === 'object' && address ? address.port : 0;
				res.writeHead(200, { 'content-type': 'application/json' });
				res.end(JSON.stringify({ authorization_servers: [`http://127.0.0.1:${port}`] }));
				return;
			}
			res.writeHead(404);
			res.end();
		});
		await new Promise<void>(resolve => authServer.listen(0, '127.0.0.1', resolve));
		await new Promise<void>(resolve => mcpServer.listen(0, '127.0.0.1', resolve));
		const mcpAddress = mcpServer.address();
		const authAddress = authServer.address();
		const mcpPort = typeof mcpAddress === 'object' && mcpAddress ? mcpAddress.port : 0;
		const authPort = typeof authAddress === 'object' && authAddress ? authAddress.port : 0;
		try {
			assert.equal(await oauthServerUrl(`http://127.0.0.1:${mcpPort}/mcp`), `http://127.0.0.1:${authPort}`);
		} finally {
			mcpServer.close();
			authServer.close();
		}
	});
});
