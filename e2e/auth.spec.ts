import { expect, test } from '@playwright/test';
import { criarSavePadrao } from '../src/game/save';

test('criar conta -> criar personagem -> recarregar -> continua logado', async ({
  page,
}) => {
  const mockUser = {
    id: 'user-e2e-1',
    aud: 'authenticated',
    role: 'authenticated',
    email: 'heroi.e2e@aurora.com',
    is_anonymous: false,
    app_metadata: { provider: 'email' },
    user_metadata: {},
    created_at: new Date().toISOString(),
  };

  let createdChar: {
    id: string;
    user_id: string;
    nome: string;
    data: Record<string, unknown>;
    updated_at: string;
  } | null = null;

  await page.route('https://mock-aurora.supabase.co/**', async (route) => {
    const req = route.request();
    const url = req.url();
    const method = req.method();

    if (url.includes('/auth/v1/signup') && method === 'POST') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'mock-access-token',
          token_type: 'bearer',
          expires_in: 3600,
          refresh_token: 'mock-refresh-token',
          user: mockUser,
        }),
      });
      return;
    }

    if (url.includes('/auth/v1/user') && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockUser),
      });
      return;
    }

    if (url.includes('/rest/v1/rpc/nick_disponivel')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(true),
      });
      return;
    }

    if (url.includes('/rest/v1/rpc/criar_personagem')) {
      const body = req.postDataJSON() as { p_nome?: string; p_visual?: Record<string, string> };
      const nome = body.p_nome ?? 'HeroiE2E';
      const saveBase = criarSavePadrao();
      saveBase.personagem.nome = nome;
      saveBase.personagem.visualAprendizId = body.p_visual?.visualAprendizId ?? 'aprendiz_1';
      saveBase.personagem.paletaCabelo = body.p_visual?.paletaCabelo ?? 'padrao';
      saveBase.personagem.paletaRoupa = body.p_visual?.paletaRoupa ?? 'padrao';
      createdChar = {
        id: 'char-e2e-1',
        user_id: mockUser.id,
        nome,
        updated_at: new Date().toISOString(),
        data: saveBase as unknown as Record<string, unknown>,
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(createdChar),
      });
      return;
    }

    if (url.includes('/rest/v1/characters') && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(createdChar ? [createdChar] : []),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });

  await page.goto('/');

  // 1. Tela de título -> Entrar / Jogar
  await page.getByRole('button', { name: 'Entrar / Jogar' }).click();

  // 2. Aba Criar conta
  await page.locator('#tab-login-criar').click();
  await page.locator('#signup-email').fill('heroi.e2e@aurora.com');
  await page.locator('#signup-senha').fill('SenhaForte123!');
  await page.locator('#signup-confirmar').fill('SenhaForte123!');
  await page.locator('#signup-termos').check();
  await page.locator('#btn-signup-criar').click();

  // 3. Vai para Seus Personagens -> Criar Personagem
  await expect(page.getByText('Seus Personagens (0/4)')).toBeVisible();
  await page.locator('#btn-sel-criar').click();

  // 4. Criação em 3 passos
  await page.locator('#btn-cr-prox').click();
  await page.locator('#inp-cr-nick').fill('HeroiE2E');
  await expect(page.locator('#cr-nick-status')).toContainText(/disponível/i);
  await page.locator('#btn-cr-prox').click();
  await Promise.all([
    page.waitForResponse((r) => r.url().includes('/rest/v1/rpc/criar_personagem')),
    page.locator('#btn-cr-final').click(),
  ]);

  // 5. Entrou no jogo
  await expect(page.locator('#banner-visitante')).toHaveCount(0);

  // 6. Recarregar e verificar que continua logado (vai direto para Seus Personagens com o personagem criado)
  await page.reload();
  await expect(page.getByText('Seus Personagens (1/4)')).toBeVisible();
  await expect(page.getByText('HeroiE2E')).toBeVisible();
});
