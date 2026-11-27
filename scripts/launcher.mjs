import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

console.log('===================================================');
console.log('   HEALTH NEXUS - SISTEMA DE GESTAO HOSPITALAR');
console.log('===================================================');
console.log('[1/2] Iniciando servidores (Vite + Backend)...');

// 1. Inicia o backend
const backendProcess = spawn('node', ['backend/server.js'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, NODE_ENV: 'development' }
});

// 2. Inicia o frontend (Vite)
const viteProcess = spawn('node', ['node_modules/vite/bin/vite.js'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, HN_NO_OPEN: '1' }
});

const cleanupAndExit = () => {
  console.log('\n[Health Nexus] Janela do sistema fechada. Finalizando todos os processos...');
  try {
    if (process.platform === 'win32') {
      import('child_process').then(({ exec }) => {
        exec('taskkill /f /im node.exe', () => {
          process.exit(0);
        });
      });
      return;
    }
  } catch (_) {}
  try { backendProcess.kill(); } catch (_) {}
  try { viteProcess.kill(); } catch (_) {}
  process.exit(0);
};

// Encerramento se o processo pai for cancelado
process.on('SIGINT', cleanupAndExit);
process.on('SIGTERM', cleanupAndExit);

// 3. Aguarda o servidor Vite responder e abre a janela do aplicativo
const checkServerReady = (url, callback) => {
  const interval = setInterval(() => {
    http.get(url, (res) => {
      clearInterval(interval);
      callback();
    }).on('error', () => {});
  }, 300);
};

checkServerReady('http://localhost:5173', () => {
  console.log('[2/2] Servidor pronto! Abrindo Health Nexus no navegador...');

  // Prioridade absoluta: Google Chrome
  const chromePaths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe')
  ];
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

  let browserExe = chromePaths.find(p => fs.existsSync(p));
  if (!browserExe && fs.existsSync(edgePath)) {
    browserExe = edgePath;
  }

  if (browserExe) {
    // Abre em modo aplicação (--app=...) com perfil de usuário dedicado para que o Windows vincule o processo exatamente à janela
    const profileDir = path.join(process.env.TEMP || 'C:\\Windows\\Temp', 'hn_browser_session');
    const browserProcess = spawn(browserExe, [
      `--app=http://localhost:5173`,
      `--user-data-dir=${profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--start-maximized'
    ], {
      detached: false,
      stdio: 'ignore'
    });

    console.log('[INFO] Janela do aplicativo aberta. Ao fechar a janela, o servidor se encerrara sozinho.');

    browserProcess.on('close', () => {
      console.log('[INFO] Janela do aplicativo fechada pelo usuário.');
      cleanupAndExit();
    });

    browserProcess.on('exit', () => {
      cleanupAndExit();
    });
  } else {
    // Fallback padrão se não encontrar Edge/Chrome
    import('child_process').then(({ exec }) => {
      exec('start http://localhost:5173');
    });
  }
});
