import { DurableObject } from 'cloudflare:workers';
import relay from 'iroh-relay/src/cloudflare.ts';
import license from './NOTICE.txt';
import { keyFromId, lifetime, maxSize, timestamp, verify } from './pkarr.mjs';

export { RelayDirectory, RelayShard } from 'iroh-relay/src/cloudflare.ts';

function status(code) {
  return new Response(null, { status: code, headers: { 'Cache-Control': 'no-store' } });
}

export default {
  async fetch(request, env, ctx) {
    const { origin, pathname: path } = new URL(request.url);
    if (path === '/license') return new Response(license);
    // The unconfigured upstream relay allows everyone. Fail closed here and
    // prevent a legacy token binding from bypassing the device allowlist.
    const allow = env.RELAY_ALLOWLIST?.split(',').map(id => id.trim());
    if (!allow?.length || !allow.every(id => /^[0-9a-f]{64}$/.test(id)) || env.RELAY_AUTH_TOKENS) {
      return path === '/'
        ? new Response('Set RELAY_ALLOWLIST to comma-separated Locall device IDs in Worker secrets.', {
            status: 503, headers: { 'Cache-Control': 'no-store' },
          })
        : status(503);
    }
    if (request.method === 'GET' && (path === '/' || path === '/network.json')) {
      const headers = new Headers({ 'Cache-Control': 'no-store' });
      if (path === '/network.json') headers.set('Content-Disposition', 'attachment; filename="network.json"');
      return Response.json({
        infrastructure_mode: 'hybrid', relay_urls: [origin], discovery_urls: [origin + '/pkarr'],
      }, { headers });
    }
    if (!path.startsWith('/pkarr/')) return relay.fetch(request, env, ctx);
    if (request.method !== 'GET' && request.method !== 'PUT') return status(405);
    const name = path.slice('/pkarr/'.length);
    const id = allow.find(id => keyFromId(id).name === name);
    if (!id) return status(404);
    const record = env.DISCOVERY.getByName(id);
    if (request.method === 'GET') {
      const body = await record.read();
      return body ? new Response(body, { headers: { 'Cache-Control': 'no-store' } }) : status(404);
    }
    const length = Number(request.headers.get('content-length'));
    if (!length) return status(411);
    if (length > maxSize) return status(413);
    const packet = new Uint8Array(await request.arrayBuffer());
    if (!await verify(keyFromId(id).key, packet)) return status(403);
    return status(await record.publish(packet) ? 200 : 409);
  },
};

export class Discovery extends DurableObject {
  async read() {
    const packet = await this.ctx.storage.get('packet');
    return packet && timestamp(packet) >= BigInt(Date.now() - lifetime) * 1000n ? packet : null;
  }

  async publish(packet) {
    return this.ctx.storage.transaction(async tx => {
      const previous = await tx.get('packet');
      if (previous && timestamp(previous) > timestamp(packet)) return false;
      await tx.put('packet', packet);
      return true;
    });
  }
}
