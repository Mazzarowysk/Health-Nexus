import 'dotenv/config';
import readline from 'readline';
import bcrypt from 'bcrypt';
import { createClient } from '@libsql/client';

function askQuestion(rl, query) {
  return new Promise(resolve => rl.question(query, ans => resolve(ans.trim())));
}

function askHidden(query) {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const onData = char => {
      char = char + '';
      switch (char) {
        case '\n':
        case '\r':
        case '\u0004':
          process.stdout.write('\n');
          break;
        default:
          process.stdout.clearLine(0);
          readline.cursorTo(process.stdout, 0);
          process.stdout.write(query + '*'.repeat(rl.line.length));
          break;
      }
    };
    process.stdin.on('data', onData);
    rl.question(query, value => {
      process.stdin.removeListener('data', onData);
      rl.close();
      resolve(value.trim());
    });
  });
}

async function main() {
  console.log('\n==============================================================');
  console.log('  HEALTH NEXUS — REDEFINIÇÃO SEGURA DE SENHA (TURSO CLOUD)');
  console.log('==============================================================\n');

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  let tursoUrl = (process.env.TURSO_DATABASE_URL || '').replace(/['"\r\n\s]/g, '');
  let tursoToken = (process.env.TURSO_AUTH_TOKEN || '').replace(/['"\r\n\s]/g, '');

  if (!tursoUrl) {
    tursoUrl = (await askQuestion(rl, 'TURSO_DATABASE_URL (ex: libsql://...turso.io): ')).replace(/['"\r\n\s]/g, '');
  }
  if (!tursoToken) {
    tursoToken = (await askQuestion(rl, 'TURSO_AUTH_TOKEN (cole o token atual da Vercel/Turso): ')).replace(/['"\r\n\s]/g, '');
  }

  const argUser = (process.argv[2] || '').replace('@', '').toLowerCase().trim();
  let targetUser = argUser;
  if (!targetUser) {
    targetUser = (await askQuestion(rl, 'Usuário a redefinir [mazzarowysk]: ')).replace('@', '').toLowerCase().trim() || 'mazzarowysk';
  }
  rl.close();

  if (!tursoUrl || !tursoToken) {
    console.error('\n❌ TURSO_DATABASE_URL e TURSO_AUTH_TOKEN são obrigatórios.');
    process.exit(1);
  }

  if (!/^libsql:\/\//i.test(tursoUrl) && !/^https:\/\//i.test(tursoUrl)) {
    tursoUrl = 'libsql://' + tursoUrl.replace(/^\/+/, '');
  }

  if (tursoToken.split('.').length !== 3 || tursoToken.length < 100) {
    console.error(`\n❌ O TURSO_AUTH_TOKEN parece incompleto ou truncado (${tursoToken.length} caracteres).`);
    console.error('   Dica: no PowerShell, colar tokens muito longos pode cortar o texto.');
    console.error('   Crie o arquivo .env na raiz (c:\\Health Nexus\\.env) com TURSO_DATABASE_URL e TURSO_AUTH_TOKEN e rode o script novamente.');
    process.exit(1);
  }

  const newPass = await askHidden(`\nNova senha para @${targetUser} (mín. 8 caracteres): `);
  if (newPass.length < 8) {
    console.error('❌ A senha deve ter pelo menos 8 caracteres.');
    process.exit(1);
  }
  const confirmPass = await askHidden('Confirme a nova senha: ');
  if (newPass !== confirmPass) {
    console.error('❌ As senhas não coincidem. Operação cancelada.');
    process.exit(1);
  }

  console.log('\n⏳ Conectando ao Turso Cloud...');
  const client = createClient({ url: tursoUrl, authToken: tursoToken });

  const res = await client.execute({
    sql: 'SELECT dados_json, config_json FROM ocz_sync WHERE id = ?',
    args: ['main']
  });

  const row = res?.rows?.[0];
  if (!row || !row.dados_json) {
    console.error('❌ Registro principal (ocz_sync id="main") não encontrado no Turso.');
    process.exit(1);
  }

  const parsed = JSON.parse(row.dados_json);
  if (!Array.isArray(parsed.users)) parsed.users = [];

  const hashedPassword = await bcrypt.hash(newPass, 10);
  const existingIdx = parsed.users.findIndex(
    u => (u?.username || '').replace('@', '').toLowerCase().trim() === targetUser
  );

  if (existingIdx >= 0) {
    parsed.users[existingIdx].password = hashedPassword;
    delete parsed.users[existingIdx].password_hash;
    parsed.users[existingIdx].status = 'Ativo';
    parsed.users[existingIdx].updated_at = new Date().toISOString();
    console.log(`✓ Usuário @${targetUser} localizado (perfil: ${parsed.users[existingIdx].role}). Hash bcrypt atualizado.`);
  } else {
    parsed.users.push({
      id: `USR-${targetUser.toUpperCase()}`,
      name: targetUser === 'mazzarowysk' ? 'Marcelo Mazaro' : targetUser,
      username: targetUser,
      role: targetUser === 'mazzarowysk' ? 'Master' : 'Administrador',
      password: hashedPassword,
      status: 'Ativo',
      created_at: new Date().toISOString()
    });
    console.log(`✓ Usuário @${targetUser} criado como Master com hash bcrypt.`);
  }

  const updatedAt = Date.now();
  await client.execute({
    sql: 'UPDATE ocz_sync SET dados_json = ?, updated_at = ? WHERE id = ?',
    args: [JSON.stringify(parsed), updatedAt, 'main']
  });

  console.log(`\n✅ Senha de @${targetUser} redefinida com sucesso no Turso Cloud!`);
  console.log('   Você já pode fazer login imediatamente em https://health-nexus-beryl.vercel.app\n');
  process.exit(0);
}

main().catch(err => {
  console.error('\n❌ Erro ao redefinir senha:', err?.message || err);
  process.exit(1);
});
