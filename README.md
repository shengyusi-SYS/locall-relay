# Locall Relay

[简体中文](README.zh-CN.md)

Run a WebSocket relay and signed Pkarr discovery on one Cloudflare Worker. Deploy once for all participating devices. Use **Hybrid** to add a path alongside public iroh services, or **Private** to use only your configured services.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/shengyusi-SYS/locall-relay)

## Deploy

1. In Locall, open **Settings → Network → Cloudflare relay**. Select the paired devices that should have access and copy the allowlist. This device is included. Alternatively, copy each full **Device ID** from **Settings → Advanced** or `node.device_id` from `locall --json status`.
2. Click **Deploy to Cloudflare**, sign in, connect a Git provider and choose a new Worker name. If the repository name already exists, choose another name.
3. Paste the list into the **`RELAY_ALLOWLIST` secret**. Use comma-separated device IDs, each exactly 64 lowercase hexadecimal characters. Include both ends of every connection. Never enter private keys, invitations or login tokens. Confirm deployment. [Cloudflare provisions the Durable Objects](https://developers.cloudflare.com/workers/platform/deploy-buttons/).
4. On each device, paste the resulting `https://…workers.dev` address into **Cloudflare relay**, fill in the network settings and save. To enter them manually, use the Worker origin as the relay and append `/pkarr` for discovery.

## Manage access

To add or remove a device, replace `RELAY_ALLOWLIST` with the complete updated list in the Worker's **Settings → Variables and Secrets**. Use the **Secret** type. Do not commit IDs to Git. A missing or malformed list disables relay and discovery with HTTP 503. The Worker also refuses a conflicting `RELAY_AUTH_TOKENS` binding. There is no public fallback inside this Worker.

Only allowlisted devices can establish relay sessions or publish records signed with their own key. Anyone who knows a device ID can read its discovery record, which may include network addresses. Records older than 15 minutes are no longer served. Hybrid mode retains public iroh services. Changing the Worker allowlist does not change Locall pairing or service permissions.

## Optional CLI setup

Open the Worker root to inspect a configuration without device IDs. Download `/network.json` from your own Worker, review it and run these commands on each device.

```sh
locall settings set --file network.json
locall forwarding restart
```

The file selects `hybrid` and replaces the relay and discovery lists. For private mode, change `infrastructure_mode` to `private` and review existing probe and proxy settings. Restarting forwarding interrupts active connections.

The Worker handles HTTPS and WebSocket traffic. It does not provide UDP, STUN or QAD. Relay connections can keep Durable Objects active. Check your [Cloudflare usage and pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) before deployment.

## Development and licensing

Use Node.js 26 and `npm ci`. Put a local allowlist in an ignored `.dev.vars` file using `.dev.vars.example` as the format. Run `npx wrangler dev --local` for local testing or `npx wrangler deploy --dry-run` to bundle.

[MIT](LICENSE). The WebSocket v2 relay comes from [thibmeu/iroh-relay](https://github.com/thibmeu/iroh-relay/tree/e4ae5e561b49d5fa461e766e984025968be8f5a5) under its [MIT license](NOTICE.txt), also served at `/license`.
