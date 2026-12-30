// Login com Google: confere o token que o botão devolve, sem biblioteca. O servidor não
// guarda e-mail nem nome, só um resumo do identificador da conta.
const KEYS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];

const bytes = (text) =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const part = (text) => JSON.parse(new TextDecoder().decode(bytes(text)));

export const hex = (buffer) =>
  [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
export const digest = async (text) =>
  hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));

export async function googleKeys() {
  const response = await fetch(KEYS_URL);
  if (!response.ok) throw new Error('sem as chaves do Google');
  return (await response.json()).keys;
}

// Devolve o identificador da conta, ou null se o token não for válido para o jogo.
export async function verifyGoogle(token, clientId, keys = googleKeys, now = Date.now()) {
  try {
    const [head, body, signature, extra] = String(token).split('.');
    if (!signature || extra !== undefined) return null;
    const header = part(head);
    const claims = part(body);
    if (header.alg !== 'RS256') return null;
    if (claims.aud !== clientId || !ISSUERS.includes(claims.iss)) return null;
    if (!(claims.exp * 1000 > now) || typeof claims.sub !== 'string') return null;
    const jwk = (await keys()).find((k) => k.kid === header.kid);
    if (!jwk) return null;
    const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const key = await crypto.subtle.importKey('jwk', jwk, algorithm, false, ['verify']);
    const signed = new TextEncoder().encode(`${head}.${body}`);
    const valid = await crypto.subtle.verify(algorithm, key, bytes(signature), signed);
    return valid ? claims.sub : null;
  } catch {
    return null;
  }
}
