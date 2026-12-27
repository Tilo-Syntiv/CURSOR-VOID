import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from '../void-src/node_modules/@modelcontextprotocol/sdk/dist/esm/client/index.js';
import {
	ContentLengthStdioClientTransport,
	readStdioMessages,
	serializeStdioMessage,
} from '../void-src/src/vs/workbench/contrib/void/common/mcpStdioTransport.ts';

describe('mcpStdioTransport', () => {
	test('reads newline JSON and Content-Length frames, including CRLF', () => {
		const newline = Buffer.from('{"jsonrpc":"2.0","id":1,"result":{}}\r\n');
		const framed = Buffer.from(serializeStdioMessage({ jsonrpc: '2.0', id: 2, result: { ok: true } }, 'content-length'));
		const mixed = Buffer.concat([newline, framed, Buffer.from('{"jsonrpc":"2.0"')]);
		const { messages, rest } = readStdioMessages(mixed);
		assert.equal(messages.length, 2);
		assert.equal(messages[0].id, 1);
		assert.equal(messages[1].id, 2);
		assert.equal(rest.toString('utf8'), '{"jsonrpc":"2.0"');
	});

	test('Content-Length client lists tools from a server that ignores newline JSON', async () => {
		const dir = mkdtempSync(join(tmpdir(), 'cv-mcp-'));
		const server = join(dir, 'server.mjs');
		writeFileSync(server, `
import { stdin, stdout } from 'node:process';
let buffer = Buffer.alloc(0);
function send(obj) {
  const json = JSON.stringify(obj);
  stdout.write('Content-Length: ' + Buffer.byteLength(json) + '\\r\\n\\r\\n' + json);
}
stdin.on('data', chunk => {
  buffer = Buffer.concat([buffer, chunk]);
  while (true) {
    const headerEnd = buffer.indexOf('\\r\\n\\r\\n');
    if (headerEnd === -1) return;
    const header = buffer.slice(0, headerEnd).toString('utf8');
    const match = header.match(/Content-Length:\\s*(\\d+)/i);
    if (!match) { buffer = buffer.slice(headerEnd + 4); continue; }
    const length = Number(match[1]);
    const start = headerEnd + 4;
    if (buffer.length < start + length) return;
    const message = JSON.parse(buffer.slice(start, start + length).toString('utf8'));
    buffer = buffer.slice(start + length);
    if (message.method === 'initialize') {
      send({ jsonrpc:'2.0', id: message.id, result: { protocolVersion:'2024-11-05', capabilities:{ tools:{} }, serverInfo:{ name:'fixture', version:'0' } } });
    } else if (message.method === 'tools/list') {
      send({ jsonrpc:'2.0', id: message.id, result: { tools: [{ name:'ping', description:'p', inputSchema:{ type:'object', properties:{} } }] } });
    }
  }
});
`);
		const client = new Client({ name: 'fixture', version: '0' });
		const transport = new ContentLengthStdioClientTransport({ command: process.execPath, args: [server] });
		await client.connect(transport);
		const { tools } = await client.listTools();
		assert.equal(tools.length, 1);
		assert.equal(tools[0].name, 'ping');
		await client.close();
	});

	test('newline initialize gets no reply from a Content-Length-only server', async () => {
		const dir = mkdtempSync(join(tmpdir(), 'cv-mcp-nl-'));
		const server = join(dir, 'server.mjs');
		writeFileSync(server, `
let buffer = Buffer.alloc(0);
process.stdin.on('data', chunk => {
  buffer = Buffer.concat([buffer, chunk]);
  const headerEnd = buffer.indexOf('\\r\\n\\r\\n');
  if (headerEnd === -1) return;
  process.stdout.write('Content-Length: 2\\r\\n\\r\\n{}');
});
`);
		const child = spawn(process.execPath, [server], { stdio: ['pipe', 'pipe', 'pipe'] });
		child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' }) + '\n');
		const got = await new Promise<string>(resolve => {
			const t = setTimeout(() => resolve(''), 400);
			child.stdout.on('data', d => { clearTimeout(t); resolve(d.toString()); });
		});
		child.kill();
		assert.equal(got, '');
	});
});
