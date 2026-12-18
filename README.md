# Reinos de Aurora

RPG idle para navegador no estilo dos MMORPGs clássicos de anime, com lógica pura em `src/game/` e interface em `src/ui/`.

## Scripts principais

- `npm run dev` — inicia o servidor de desenvolvimento Vite
- `npm run build` — compila TypeScript e gera `dist/`
- `npm run build:server` — compila o servidor WebSocket autoritativo (`dist-server/index.mjs`)
- `npm test` — executa os testes unitários com Vitest
- `npm run test:e2e` — executa os testes ponta-a-ponta com Playwright

## Variáveis de ambiente (`.env`)

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-anon-key
VITE_LOGIN_GOOGLE=1
```

## Como ativar o Login com Google (`VITE_LOGIN_GOOGLE=1`)

1. No painel do **Supabase**, abra **Authentication → Providers → Google** e ative o provider.
2. No **Google Cloud Console**, crie um Client ID OAuth 2.0 (Aplicativo da Web) e adicione como URI de redirecionamento autorizada a URL de callback mostrada no Supabase (`https://<seu-projeto>.supabase.co/auth/v1/callback`).
3. Cole o **Client ID** e o **Client Secret** no painel do Supabase e salve.
4. Em **Authentication → URL Configuration**, adicione a URL do jogo (ex.: `http://localhost:5173` e a URL de produção no Railway) em **Redirect URLs**.
5. Defina `VITE_LOGIN_GOOGLE=1` no `.env` (ou nas variáveis de ambiente do deploy) para exibir o botão **Entrar com Google** na tela de login.
