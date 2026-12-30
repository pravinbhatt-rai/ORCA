import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const server = new McpServer({ name: 'orchestra-test-fixture', version: '1.0.0' });
server.registerTool('echo', {
  description: 'Echo a message for MCP integration tests.',
  inputSchema: { message: z.string() },
}, async ({ message }) => ({ content: [{ type: 'text', text: message }] }));
server.registerTool('wait', {
  description: 'Waits for a bounded time and observes cancellation.',
  inputSchema: { wait_ms: z.number().int().min(1).max(5000) },
}, async ({ wait_ms }, { signal }) => {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, wait_ms);
    signal?.addEventListener('abort', () => { clearTimeout(timer); reject(new Error('cancelled')); }, { once: true });
  });
  return { content: [{ type: 'text', text: 'finished' }] };
});
await server.connect(new StdioServerTransport());
