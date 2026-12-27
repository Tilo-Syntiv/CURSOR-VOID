// PLAN §8 — list MCP tools for the Phase 1 required servers in ~/.cursor/mcp.json.
// Does not print env values or secrets.
// Owner 2026-12-27: Phase 1 closes on the servers that already list tools.
// Deferred: slack, airtable, klaviyo, stripe, resend, mc-iclone8-mcp.
//
//   node --experimental-strip-types tests/mcpListToolsGate.ts
//   node --experimental-strip-types tests/mcpListToolsGate.ts --config-only

import { readFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, sep } from 'node:path';
import { Client } from '../void-src/node_modules/@modelcontextprotocol/sdk/dist/esm/client/index.js';
import { StreamableHTTPClientTransport } from '../void-src/node_modules/@modelcontextprotocol/sdk/dist/esm/client/streamableHttp.js';
import { SSEClientTransport } from '../void-src/node_modules/@modelcontextprotocol/sdk/dist/esm/client/sse.js';
import { remoteTransportOptions, resolveHeaders, toServerUrl } from '../void-src/src/vs/workbench/contrib/void/common/mcpRemoteTransport.ts';
import { connectStdioClient } from '../void-src/src/vs/workbench/contrib/void/common/mcpStdioTransport.ts';
import { createMcpOAuthProvider, ensureMcpOAuth } from '../void-src/src/vs/workbench/contrib/void/common/mcpOAuth.ts';
import { spawn } from 'node:child_process';

const CONFIG_ONLY = process.argv.includes('--config-only');
const MCP_PATH = join(homedir(), '.cursor', 'mcp.json');
const TIMEOUT_MS = process.argv.includes('--oauth') ? 200_000 : 45_000;
const PHASE1_REQUIRED = ['voicestudio', 'Squarespace', 'gemini-docs', 'figma', 'sketchfab', 'constant-contact', 'unlayer'];
const PHASE1_DEFERRED = ['slack', 'airtable', 'klaviyo', 'stripe', 'resend', 'mc-iclone8-mcp'];

function interpolate<T>(value: T, ctx: { userHome: string }): T {
	if (typeof value === 'string') {
		return value.replace(/\$\{([^}]+)\}/g, (_m, key: string) => {
			if (key.startsWith('env:')) {
				return process.env[key.slice(4)] ?? '';
			}
			if (key === 'userHome') {
				return ctx.userHome;
			}
			if (key === '/') {
				return sep;
			}
			return _m;
		}) as T;
	}
	if (Array.isArray(value)) {
		return value.map(v => interpolate(v, ctx)) as T;
	}
	if (value && typeof value === 'object') {
		const out: Record<string, unknown> = {};
		for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
			out[k] = interpolate(v, ctx);
		}
		return out as T;
	}
	return value;
}

function loadEnvFile(filePath: string): Record<string, string> {
	try {
		const out: Record<string, string> = {};
		for (const line of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
			const trimmed = line.trim();
			if (!trimmed || trimmed.startsWith('#')) {
				continue;
			}
			const eq = trimmed.indexOf('=');
			if (eq === -1) {
				continue;
			}
			const key = trimmed.slice(0, eq).trim();
			let val = trimmed.slice(eq + 1).trim();
			if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith('\'') && val.endsWith('\''))) {
				val = val.slice(1, -1);
			}
			out[key] = val;
		}
		return out;
	} catch {
		return {};
	}
}

async function listToolsForServer(name: string, server: Record<string, unknown>): Promise<{ ok: boolean; toolCount: number; detail: string }> {
	let client = new Client({ name: `${name}-gate`, version: '0.0.1' });
	const abort = AbortSignal.timeout(TIMEOUT_MS);
	try {
		if (server.url) {
			const url = toServerUrl(String(server.url));
			const headers = resolveHeaders(server.headers as Record<string, string> | undefined, process.env);
			const transportOptions = remoteTransportOptions(headers);
			const auth = server.auth as { CLIENT_ID?: string } | undefined;
			const oauth = createMcpOAuthProvider({
				serverKey: url.toString(),
				clientId: auth?.CLIENT_ID,
				openUrl: href => { spawn('powershell', ['-NoProfile', '-Command', 'Start-Process -FilePath $args[0]', href], { detached: true, stdio: 'ignore' }).unref(); },
			});
			try {
				const saved = Object.keys(headers).length ? undefined : await oauth.tokens();
				const transport = new StreamableHTTPClientTransport(url, { requestInit: transportOptions.requestInit, authProvider: saved ? oauth : undefined });
				await client.connect(transport);
			} catch (httpErr) {
				const unauthorized = /401|Unauthorized|invalid_token/i.test(String(httpErr));
				if (unauthorized && process.argv.includes('--oauth')) {
					const ok = await ensureMcpOAuth({
						serverUrl: url.toString(),
						clientId: auth?.CLIENT_ID,
						interactive: true,
						openUrl: href => { spawn('powershell', ['-NoProfile', '-Command', 'Start-Process -FilePath $args[0]', href], { detached: true, stdio: 'ignore' }).unref(); },
					});
					if (ok) {
						client = new Client({ name: `${name}-gate`, version: '0.0.1' });
						const retry = new StreamableHTTPClientTransport(url, { requestInit: transportOptions.requestInit, authProvider: oauth });
						await client.connect(retry);
						const listed = await client.listTools();
						await client.close().catch(() => {});
						return { ok: true, toolCount: listed.tools.length, detail: `tools=${listed.tools.length}` };
					}
				}
				const transport = new SSEClientTransport(url, transportOptions);
				try {
					await client.connect(transport);
				} catch (sseErr) {
					throw new Error(`HTTP: ${httpErr instanceof Error ? httpErr.message : String(httpErr)} | SSE: ${sseErr instanceof Error ? sseErr.message : String(sseErr)}`);
				}
			}
		} else if (server.command) {
			const envFromFile = typeof server.envFile === 'string' ? loadEnvFile(server.envFile) : {};
			let command = server.command as string;
			if (process.platform === 'win32' && command.toLowerCase() === 'npx') {
				command = 'npx.cmd';
			}
			const connected = await connectStdioClient(
				() => new Client({ name: `${name}-gate`, version: '0.0.1' }),
				{
					command,
					args: server.args as string[] | undefined,
					env: { ...process.env, ...envFromFile, ...(server.env as Record<string, string> | undefined) } as Record<string, string>,
				},
			);
			client = connected.client as Client;
		} else {
			return { ok: false, toolCount: 0, detail: 'no url or command' };
		}
		const { tools } = await Promise.race([
			client.listTools(),
			new Promise<never>((_, reject) => {
				abort.addEventListener('abort', () => reject(new Error('timeout')));
			}),
		]);
		await client.close().catch(() => {});
		return { ok: true, toolCount: tools.length, detail: `tools=${tools.length}` };
	} catch (e) {
		await client.close().catch(() => {});
		return { ok: false, toolCount: 0, detail: String(e).slice(0, 200) };
	}
}

async function main() {
	if (!existsSync(MCP_PATH)) {
		console.error('Missing MCP config at ~/.cursor/mcp.json');
		process.exit(2);
	}
	const cfg = JSON.parse(readFileSync(MCP_PATH, 'utf8'));
	const ctx = { userHome: homedir() };
	const names = Object.keys(cfg.mcpServers ?? {});
	console.log(`MCP config: ${names.length} servers`);
	if (CONFIG_ONLY) {
		console.log(names.join(', '));
		process.exit(names.length === 13 ? 0 : 1);
	}

	let passed = 0;
	let requiredPassed = 0;
	for (const name of names) {
		const entry = interpolate(cfg.mcpServers[name], ctx);
		const result = await listToolsForServer(name, entry);
		const deferred = PHASE1_DEFERRED.includes(name);
		const label = result.ok ? 'PASS' : deferred ? 'DEFER' : 'FAIL';
		console.log(`${label}\t${name}\t${result.detail}`);
		if (result.ok) {
			passed++;
			if (PHASE1_REQUIRED.includes(name)) {
				requiredPassed++;
			}
		}
	}
	const missingRequired = PHASE1_REQUIRED.filter(name => !names.includes(name));
	if (missingRequired.length) {
		console.log(`MISSING required Phase 1 servers: ${missingRequired.join(', ')}`);
	}
	console.log(`\n${passed}/${names.length} servers listed tools`);
	console.log(`Phase 1 required: ${requiredPassed}/${PHASE1_REQUIRED.length}`);
	process.exit(requiredPassed === PHASE1_REQUIRED.length && missingRequired.length === 0 ? 0 : 1);
}

main().catch(e => {
	console.error(e);
	process.exit(1);
});