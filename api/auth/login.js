import { createClient } from '@libsql/client';
import { verifyUserPassword, signAuthToken } from '../_auth.js';

export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ success: false, message: 'Método não permitido.' });
  }

  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url || !authToken) {
    return res.status(503).json({
      success: false,
      offline: true,
      message: 'Servidor de autenticação em nuvem não configurado.'
    });
  }

  const { username, password } = req.body || {};
  let cleanInput = String(username || '').replace('@', '').toLowerCase().trim();
  if (cleanInput === 'mazzarowyk') cleanInput = 'mazzarowysk';
  const providedPassword = String(password || '').trim();

  if (!cleanInput || !providedPassword) {
    return res.status(400).json({ success: false, message: 'Informe usuário e senha.' });
  }

  try {
    const client = createClient({ url, authToken });
    const result = await client.execute({
      sql: 'SELECT dados_json FROM ocz_sync WHERE id = ?',
      args: ['main']
    });
    const row = result?.rows?.[0];
    if (!row || !row.dados_json) {
      return res.status(401).json({ success: false, message: 'Credenciais inválidas.' });
    }

    const parsed = JSON.parse(row.dados_json);
    const users = Array.isArray(parsed?.users) ? parsed.users : [];
    const user = users.find(u => (u?.username || '').replace('@', '').toLowerCase().trim() === cleanInput);

    if (!user) {
      return res.status(401).json({ success: false, message: 'Usuário ou senha inválidos.' });
    }

    if (user.status === 'Pendente') {
      return res.status(403).json({
        success: false,
        message: 'Cadastro pendente de aprovação pelo Usuário Master.'
      });
    }

    const isValid = await verifyUserPassword(providedPassword, user.password || user.password_hash);
    if (!isValid) {
      return res.status(401).json({ success: false, message: 'Usuário ou senha inválidos.' });
    }

    const { password: _p, password_hash: _ph, ...safeUser } = user;
    const token = signAuthToken(safeUser);

    return res.status(200).json({
      success: true,
      token,
      user: safeUser
    });
  } catch (err) {
    console.error('[API Auth Login] Erro:', err?.message || err);
    return res.status(500).json({ success: false, message: 'Erro interno ao autenticar.' });
  }
}
