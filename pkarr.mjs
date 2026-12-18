// iroh-dns Pkarr relay payload: Ed25519 signature, big-endian timestamp
// in microseconds, then at most 1,000 bytes of DNS data.
const alphabet = 'ybndrfg8ejkmcpqxot1uwisza345h769';
export const maxSize = 64 + 8 + 1000;
export const lifetime = 15 * 60 * 1000;

export function keyFromId(id) {
  if (!/^[0-9a-f]{64}$/.test(id)) throw new Error('Invalid endpoint ID');
  const key = Uint8Array.from(id.match(/../g), hex => parseInt(hex, 16));
  let value = 0, bits = 0, name = '';
  for (const byte of key) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      name += alphabet[(value >>> bits) & 31];
    }
  }
  if (bits) name += alphabet[(value << (5 - bits)) & 31];
  return { key, name };
}

export function timestamp(packet) {
  return new DataView(packet.buffer, packet.byteOffset, packet.byteLength).getBigUint64(64);
}

export async function verify(key, packet, now = Date.now()) {
  if (packet.length < 72 + 12 || packet.length > maxSize) return false;
  const seq = timestamp(packet);
  if (seq < BigInt(now - lifetime) * 1000n || seq > BigInt(now + 5 * 60 * 1000) * 1000n) return false;
  const dns = packet.subarray(72);
  const header = new TextEncoder().encode(`3:seqi${seq}e1:v${dns.length}:`);
  const message = new Uint8Array(header.length + dns.length);
  message.set(header);
  message.set(dns, header.length);
  try {
    const pk = await crypto.subtle.importKey('raw', key, 'Ed25519', false, ['verify']);
    return await crypto.subtle.verify('Ed25519', pk, packet.subarray(0, 64), message);
  } catch {
    return false;
  }
}
