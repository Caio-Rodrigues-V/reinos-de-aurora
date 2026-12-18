import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('screens');
fs.mkdirSync(OUT_DIR, { recursive: true });

const PORT = 4174;
const BASE_URL = `http://127.0.0.1:${PORT}`;

const server = spawn(
  process.execPath,
  [path.resolve('node_modules/vite/bin/vite.js'), '--port', String(PORT), '--host', '127.0.0.1'],
  {
    stdio: 'ignore',
    env: {
      ...process.env,
      VITE_SUPABASE_URL: '',
      VITE_SUPABASE_ANON_KEY: '',
    },
  }
);

async function esperarServidor() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const r = await fetch(BASE_URL);
      if (r.ok) return;
    } catch {
      // ignore
    }
    await new Promise((res) => setTimeout(res, 250));
  }
  throw new Error('Servidor Vite não respondeu a tempo.');
}

async function capturarViewport(browser, nomeDir, width, height) {
  const dir = path.join(OUT_DIR, nomeDir);
  fs.mkdirSync(dir, { recursive: true });

  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });

  // 1. Título
  await page.screenshot({ path: path.join(dir, '01_titulo.png') });

  // 2. Login
  const btnEntrar = page.locator('#btn-titulo-entrar');
  if (await btnEntrar.count()) {
    await btnEntrar.click();
    await page.screenshot({ path: path.join(dir, '02_login.png') });

    // Entrar como visitante
    const tabVis = page.locator('#tab-login-visitante');
    if (await tabVis.count()) {
      await tabVis.click();
      await page.locator('#btn-login-visitante').click();
    }
  }

  // 3. Criação (se não houver save)
  const btnProx = page.locator('#btn-cr-prox');
  if (await btnProx.count()) {
    await page.screenshot({ path: path.join(dir, '03_criacao.png') });
    await btnProx.click();
    await page.locator('#inp-cr-nick').fill('AuroraHero');
    await page.locator('#btn-cr-prox').click();
    await page.locator('#btn-cr-final').click();
  }

  // Fecha modal de trilha se aparecer
  const btnDireto = page.getByRole('button', { name: /Direto ao ponto/i });
  if (await btnDireto.count()) {
    await btnDireto.click();
  }
  const btnPularTut = page.getByRole('button', { name: /Pular/i });
  if (await btnPularTut.count()) {
    await btnPularTut.click();
  }

  // 4. HUD (Cidade e Mapa de Caça com monstros)
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(dir, '04_hud_cidade.png') });

  const btnVoltarCaca = page.locator('#btn-ir-cidade');
  if ((await btnVoltarCaca.count()) && (await btnVoltarCaca.isVisible())) {
    await btnVoltarCaca.click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(dir, '04_hud_caca.png') });
  }

  // 5. Janelas principais
  const janelas = ['ficha', 'habilidades', 'mochila', 'cartas', 'mapas', 'mercado', 'social', 'mais'];
  for (const j of janelas) {
    const btn = page.locator(`#hud-btn-${j}`);
    if ((await btn.count()) && (await btn.isVisible())) {
      await btn.click();
      await page.waitForTimeout(260);
      await page.screenshot({ path: path.join(dir, `05_janela_${j}.png`) });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(120);
    }
  }

  await context.close();
}

try {
  await esperarServidor();
  const browser = await chromium.launch({ headless: true });
  await capturarViewport(browser, 'desktop_1366x768', 1366, 768);
  await capturarViewport(browser, 'mobile_390x844', 390, 844);
  await browser.close();
  console.log(`Screenshots salvas em ${OUT_DIR}`);
} finally {
  server.kill();
}
