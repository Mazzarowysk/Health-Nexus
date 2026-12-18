import crypto from 'crypto';
import jwt from 'jsonwebtoken';

/**
 * Obtém a chave de assinatura JWT do servidor.
 * Prioriza process.env.JWT_SECRET; se ainda não configurada, deriva chave
 * determinística via SHA-256 de TURSO_AUTH_TOKEN (nunca exposta ao cliente).
 */
export function getJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16) {
    return process.env.JWT_SECRET.trim();
  }
  if (process.env.TURSO_AUTH_TOKEN && process.env.TURSO_AUTH_TOKEN.trim().length >= 16) {
    return crypto
      .createHash('sha256')
      .update(`health-nexus-jwt::${process.env.TURSO_AUTH_TOKEN.trim()}`)
      .digest('hex');
  }
  return null;
}

/**
 * Hash legado compatível com localDB.js (hn$v1$) para validação de usuários já gravados no Turso.
 */
export function hashLegacyPassword(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (trimmed.startsWith('hn$v1$')) return trimmed;
  let h1 = 0xdeadbeef ^ trimmed.length;
  let h2 = 0x41c6ce57 ^ trimmed.length;
  const salted = `HN_SALT_2026::${trimmed}::SEC`;
  for (let i = 0; i < salted.length; i++) {
    const ch = salted.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 'hn$v1$' + (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifica senha informada contra hash bcrypt ($2a$/$2b$/$2y$) ou hash hn$v1$.
 */
export async function verifyUserPassword(providedPassword, storedPassword) {
  const provided = String(providedPassword || '').trim();
  const stored = String(storedPassword || '').trim();
  if (!provided || !stored) return false;

  if (/^\$2[aby]\$/.test(stored)) {
    try {
      const bcryptModule = await import('bcrypt');
      const bcrypt = bcryptModule.default || bcryptModule;
      return await bcrypt.compare(provided, stored);
    } catch (_) {
      return false;
    }
  }

  if (stored.startsWith('hn$v1$')) {
    return safeEqual(hashLegacyPassword(provided), stored);
  }

  return safeEqual(provided, stored);
}

/**
 * Assina um JWT real HS256 válido por 12h.
 */
export function signAuthToken(user) {
  const secret = getJwtSecret();
  if (!secret) {
    throw new Error('JWT_SECRET não configurado no servidor.');
  }
  return jwt.sign(
    {
      sub: user.id || user.username,
      username: user.username,
      role: user.role || 'Recepcionista',
      name: user.name || user.username
    },
    secret,
    { algorithm: 'HS256', expiresIn: '12h' }
  );
}

/**
 * Extrai e valida o token Bearer JWT do cabeçalho Authorization.
 */
export function verifyBearerRequest(req) {
  const secret = getJwtSecret();
  if (!secret) return null;

  const authHeader = req.headers?.authorization || req.headers?.Authorization || '';
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;

  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    return jwt.verify(token, secret, { algorithms: ['HS256'] });
  } catch (_) {
    return null;
  }
}
