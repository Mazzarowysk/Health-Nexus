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
  console.log('\n====================================================================');
  console.log('  HEALTH NEXUS — LIMPEZA TOTAL DE USUÁRIOS (RBAC 100% PRESERVADO)');
  console.log('====================================================================\n');

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  let tursoUrl = (process.env.TURSO_DATABASE_URL || '').replace(/['"\r\n\s]/g, '');
  let tursoToken = (process.env.TURSO_AUTH_TOKEN || '').replace(/['"\r\n\s]/g, '');

  if (!tursoUrl) {
    tursoUrl = (await askQuestion(rl, 'TURSO_DATABASE_URL (ex: libsql://...turso.io): ')).replace(/['"\r\n\s]/g, '');
  }
  if (!tursoToken) {
    tursoToken = (await askQuestion(rl, 'TURSO_AUTH_TOKEN: ')).replace(/['"\r\n\s]/g, '');
  }

  const argUser = (process.argv[2] || '').replace('@', '').toLowerCase().trim();
  const masterUsername = argUser || (await askQuestion(rl, 'Login do novo usuário Master [mazzarowysk]: ')).replace('@', '').toLowerCase().trim() || 'mazzarowysk';
  const masterName = (await askQuestion(rl, `Nome completo [${masterUsername === 'mazzarowysk' ? 'Marcelo Mazaro' : 'Administrador Master'}]: `)) || (masterUsername === 'mazzarowysk' ? 'Marcelo Mazaro' : 'Administrador Master');
  rl.close();

  if (!tursoUrl || !tursoToken) {
    console.error('\n❌ TURSO_DATABASE_URL e TURSO_AUTH_TOKEN são obrigatórios (recomendado colocar no .env).');
    process.exit(1);
  }
  if (!/^libsql:\/\//i.test(tursoUrl) && !/^https:\/\//i.test(tursoUrl)) {
    tursoUrl = 'libsql://' + tursoUrl.replace(/^\/+/, '');
  }
  if (tursoToken.split('.').length !== 3 || tursoToken.length < 100) {
    console.error(`\n❌ TURSO_AUTH_TOKEN parece incompleto (${tursoToken.length} caracteres). Coloque-o no arquivo .env e rode novamente.`);
    process.exit(1);
  }

  const newPass = await askHidden(`\nNova senha forte para @${masterUsername} (mín. 8 caracteres): `);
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
    sql: 'SELECT dados_json FROM ocz_sync WHERE id = ?',
    args: ['main']
  });

  const row = res?.rows?.[0];
  if (!row || !row.dados_json) {
    console.error('❌ Registro principal (ocz_sync id="main") não encontrado no Turso.');
    process.exit(1);
  }

  const parsed = JSON.parse(row.dados_json);
  const oldCount = Array.isArray(parsed.users) ? parsed.users.length : 0;
  const hashedPassword = await bcrypt.hash(newPass, 10);

  // Substitui TODOS os usuários antigos por apenas o novo usuário Master (RBAC intacto no código)
  parsed.users = [
    {
      id: `USR-${masterUsername.toUpperCase()}`,
      name: masterName,
      username: masterUsername,
      role: 'Master',
      password: hashedPassword,
      status: 'Ativo',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ];

  // Limpa sessões antigas se existirem
  if (Array.isArray(parsed.user_sessions)) {
    parsed.user_sessions = [];
  }

  const updatedAt = Date.now();
  await client.execute({
    sql: 'UPDATE ocz_sync SET dados_json = ?, updated_at = ? WHERE id = ?',
    args: [JSON.stringify(parsed), updatedAt, 'main']
  });

  console.log(`\n✅ Limpeza concluída no Turso Cloud!`);
  console.log(`   • ${oldCount} usuário(s) antigo(s) removido(s)`);
  console.log(`   • 1 novo usuário Master ativo: @${masterUsername} (${masterName})`);
  console.log(`   • Regras RBAC de todos os níveis (Master, Admin, Médico, Enfermeiro, Recepção, Farmácia, Faturamento, Biomédico) 100% preservadas.`);
  console.log('   • Todos os pacientes, atendimentos, leitos e exames foram mantidos.\n');
  process.exit(0);
}

main().catch(err => {
  console.error('\n❌ Erro ao limpar usuários:', err?.message || err);
  process.exit(1);
});
