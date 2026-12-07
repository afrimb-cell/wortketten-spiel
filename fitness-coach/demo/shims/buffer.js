// Kleiner Buffer-Ersatz (nur was der Server nutzt: from, byteLength, toString mit utf8/base64/base64url/hex)
const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (bytes) => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); };
export class Buffer extends Uint8Array {
  static from(v, encoding = 'utf8') {
    if (typeof v === 'string') {
      if (encoding === 'base64' || encoding === 'base64url') {
        const s = atob(v.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(v.length / 4) * 4, '='));
        return Buffer.of(...Array.from(s, (c) => c.charCodeAt(0)));
      }
      if (encoding === 'hex') return Buffer.of(...(v.match(/../g) || []).map((h) => parseInt(h, 16)));
      const u = enc.encode(v); const b = new Buffer(u.length); b.set(u); return b;
    }
    const src = v instanceof ArrayBuffer ? new Uint8Array(v) : v;
    const b = new Buffer(src.length); b.set(src); return b;
  }
  static byteLength(s) { return enc.encode(String(s)).length; }
  static isBuffer(x) { return x instanceof Buffer; }
  toString(encoding = 'utf8') {
    if (encoding === 'base64') return b64(this);
    if (encoding === 'base64url') return b64(this).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    if (encoding === 'hex') return Array.from(this, (x) => x.toString(16).padStart(2, '0')).join('');
    return dec.decode(this);
  }
}
export default { Buffer };
