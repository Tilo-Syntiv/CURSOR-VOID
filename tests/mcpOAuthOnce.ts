// One-shot interactive OAuth for a public MCP URL. Does not print tokens.
//   node --experimental-strip-types tests/mcpOAuthOnce.ts https://mcp.resend.com/mcp

import { spawn } from 'node:child_process';
import { ensureMcpOAuth } from '../void-src/src/vs/workbench/contrib/void/common/mcpOAuth.ts';

const url = process.argv[2];
if (!url) {
	console.error('usage: mcpOAuthOnce.ts <mcp-url>');
	process.exit(2);
}

const ok = await ensureMcpOAuth({
	serverUrl: url,
	clientId: process.argv[3],
	interactive: true,
	openUrl: href => {
		const parsed = new URL(href);
		console.log('authorize host', parsed.host, 'has client_id', parsed.searchParams.has('client_id'));
		spawn('powershell', ['-NoProfile', '-Command', 'Start-Process -FilePath $args[0]', href], { detached: true, stdio: 'ignore' }).unref();
	},
});
console.log(ok ? 'oauth ok' : 'oauth failed');
process.exit(ok ? 0 : 1);
