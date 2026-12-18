import {
  atualizarSenhaReset,
  cadastrarComEmail,
  entrarComEmail,
  entrarComGoogle,
  entrarComoConvidado,
  reenviarConfirmacaoEmail,
  solicitarResetSenha,
  supabaseConfigurado,
} from './supabase';

export type AbaLogin = 'entrar' | 'criar' | 'visitante';

export interface EstadoLoginUi {
  aba: AbaLogin;
  email: string;
  senha: string;
  confirmarSenha: string;
  aceitouTermos: boolean;
  modoEsqueciSenha: boolean;
  emailConfirmacaoPendente: string | null;
  cooldownReenvioSeg: number;
  carregando: boolean;
  mensagem: string;
  erro: boolean;
  novaSenhaReset: string;
  confirmarNovaSenhaReset: string;
}

export function criarEstadoLoginUi(): EstadoLoginUi {
  return {
    aba: 'entrar',
    email: '',
    senha: '',
    confirmarSenha: '',
    aceitouTermos: false,
    modoEsqueciSenha: false,
    emailConfirmacaoPendente: null,
    cooldownReenvioSeg: 0,
    carregando: false,
    mensagem: '',
    erro: false,
    novaSenhaReset: '',
    confirmarNovaSenhaReset: '',
  };
}

export function validarEmailFormato(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function calcularForcaSenha(senha: string): {
  pontos: number;
  rotulo: string;
  cor: string;
} {
  if (!senha) {
    return { pontos: 0, rotulo: 'Digite uma senha', cor: 'var(--text-muted)' };
  }
  let pontos = 0;
  if (senha.length >= 8) pontos += 1;
  if (/[A-Z]/.test(senha) && /[a-z]/.test(senha)) pontos += 1;
  if (/\d/.test(senha)) pontos += 1;
  if (/[^A-Za-z0-9]/.test(senha) || senha.length >= 12) pontos += 1;

  if (senha.length < 8 || pontos <= 1) {
    return { pontos: 1, rotulo: 'Fraca', cor: 'var(--danger)' };
  }
  if (pontos === 2) {
    return { pontos: 2, rotulo: 'Média', cor: 'var(--warning)' };
  }
  if (pontos === 3) {
    return { pontos: 3, rotulo: 'Forte', cor: 'var(--success)' };
  }
  return { pontos: 4, rotulo: 'Muito forte', cor: 'var(--accent)' };
}

let timerReenvioId: number | null = null;

function iniciarCooldownReenvio(ui: EstadoLoginUi, aoAtualizar: () => void): void {
  if (timerReenvioId !== null) {
    window.clearInterval(timerReenvioId);
    timerReenvioId = null;
  }
  ui.cooldownReenvioSeg = 60;
  timerReenvioId = window.setInterval(() => {
    ui.cooldownReenvioSeg = Math.max(0, ui.cooldownReenvioSeg - 1);
    if (ui.cooldownReenvioSeg <= 0 && timerReenvioId !== null) {
      window.clearInterval(timerReenvioId);
      timerReenvioId = null;
    }
    const btn = document.getElementById('btn-login-reenviar') as HTMLButtonElement | null;
    if (btn) {
      btn.disabled = ui.cooldownReenvioSeg > 0 || ui.carregando;
      btn.textContent =
        ui.cooldownReenvioSeg > 0
          ? `Reenviar (${ui.cooldownReenvioSeg}s)`
          : 'Reenviar e-mail';
    } else {
      aoAtualizar();
    }
  }, 1000);
}

export function renderizarTelaLogin(
  viewport: HTMLElement,
  ui: EstadoLoginUi,
  aoAtualizar: () => void,
  callbacks: {
    aoAutenticar: () => Promise<void> | void;
    aoEntrarVisitanteLocal: () => void;
    aoVoltarTitulo?: () => void;
  }
): void {
  const modal = document.createElement('section');
  modal.className = 'game-window';
  modal.id = 'janela-login';
  modal.style.maxWidth = '430px';
  modal.style.top = '50%';
  modal.style.left = '50%';
  modal.style.transform = 'translate(-50%, -50%)';
  modal.style.zIndex = '60';

  const header = document.createElement('div');
  header.className = 'game-window-header';
  header.innerHTML = '<strong>Bem-vindo a Aurora</strong>';
  if (callbacks.aoVoltarTitulo) {
    const btnVoltar = document.createElement('button');
    btnVoltar.type = 'button';
    btnVoltar.className = 'btn';
    btnVoltar.textContent = 'Voltar';
    btnVoltar.addEventListener('click', callbacks.aoVoltarTitulo);
    header.appendChild(btnVoltar);
  }
  modal.appendChild(header);

  const body = document.createElement('div');
  body.className = 'game-window-body';
  body.style.display = 'flex';
  body.style.flexDirection = 'column';
  body.style.gap = '10px';

  // Confirmação de e-mail pendente
  if (ui.emailConfirmacaoPendente) {
    const box = document.createElement('div');
    box.className = 'tooltip-box';
    box.style.display = 'flex';
    box.style.flexDirection = 'column';
    box.style.gap = '10px';
    box.innerHTML = `
      <div class="tooltip-title">Confira seu e-mail</div>
      <div style="font-size:13px;color:#cbd5f0">
        Enviamos um link de confirmação para <strong>${ui.emailConfirmacaoPendente}</strong>.
        Clique no link para ativar sua conta e depois volte para entrar.
      </div>
    `;

    const btns = document.createElement('div');
    btns.className = 'slot-buttons';

    const btnReenviar = document.createElement('button');
    btnReenviar.type = 'button';
    btnReenviar.id = 'btn-login-reenviar';
    btnReenviar.className = 'btn btn-tab active';
    btnReenviar.disabled = ui.cooldownReenvioSeg > 0 || ui.carregando;
    btnReenviar.textContent =
      ui.cooldownReenvioSeg > 0
        ? `Reenviar (${ui.cooldownReenvioSeg}s)`
        : 'Reenviar e-mail';
    btnReenviar.addEventListener('click', async () => {
      if (!ui.emailConfirmacaoPendente || ui.cooldownReenvioSeg > 0) return;
      ui.carregando = true;
      aoAtualizar();
      const res = await reenviarConfirmacaoEmail(ui.emailConfirmacaoPendente);
      ui.carregando = false;
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      if (res.sucesso) {
        iniciarCooldownReenvio(ui, aoAtualizar);
      }
      aoAtualizar();
    });

    const btnVoltarLogin = document.createElement('button');
    btnVoltarLogin.type = 'button';
    btnVoltarLogin.className = 'btn';
    btnVoltarLogin.textContent = 'Voltar ao login';
    btnVoltarLogin.addEventListener('click', () => {
      ui.emailConfirmacaoPendente = null;
      ui.aba = 'entrar';
      ui.mensagem = '';
      ui.erro = false;
      aoAtualizar();
    });

    btns.append(btnReenviar, btnVoltarLogin);
    box.appendChild(btns);
    body.appendChild(box);
  } else {
    // 3 abas
    const tabs = document.createElement('div');
    tabs.className = 'tabs-row';
    const listaAbas: Array<{ id: AbaLogin; label: string }> = [
      { id: 'entrar', label: 'Entrar' },
      { id: 'criar', label: 'Criar conta' },
      { id: 'visitante', label: 'Jogar como visitante' },
    ];
    for (const aba of listaAbas) {
      const b = document.createElement('button');
      b.type = 'button';
      b.id = `tab-login-${aba.id}`;
      b.className = ui.aba === aba.id ? 'btn btn-tab active' : 'btn btn-tab';
      b.textContent = aba.label;
      b.addEventListener('click', () => {
        ui.aba = aba.id;
        ui.modoEsqueciSenha = false;
        ui.mensagem = '';
        ui.erro = false;
        aoAtualizar();
      });
      tabs.appendChild(b);
    }
    body.appendChild(tabs);

    const googleAtivo = import.meta.env.VITE_LOGIN_GOOGLE === '1';

    if (ui.aba === 'entrar' && ui.modoEsqueciSenha) {
      const box = document.createElement('div');
      box.className = 'bot-checklist';
      box.style.display = 'flex';
      box.style.flexDirection = 'column';
      box.style.gap = '8px';

      const titulo = document.createElement('div');
      titulo.style.fontSize = '13px';
      titulo.style.color = '#cbd5f0';
      titulo.textContent =
        'Informe seu e-mail para receber o link de redefinição de senha:';

      const inpEmail = document.createElement('input');
      inpEmail.id = 'login-reset-email';
      inpEmail.type = 'email';
      inpEmail.className = 'name-input';
      inpEmail.style.width = '100%';
      inpEmail.placeholder = 'seu@email.com';
      inpEmail.value = ui.email;
      inpEmail.addEventListener('input', () => {
        ui.email = inpEmail.value;
      });

      const btns = document.createElement('div');
      btns.className = 'slot-buttons';

      const btnEnviar = document.createElement('button');
      btnEnviar.type = 'button';
      btnEnviar.id = 'btn-enviar-reset';
      btnEnviar.className = 'btn btn-tab active';
      btnEnviar.disabled = ui.carregando;
      btnEnviar.textContent = ui.carregando ? 'Enviando...' : 'Enviar link';
      btnEnviar.addEventListener('click', async () => {
        if (!validarEmailFormato(ui.email)) {
          ui.mensagem = 'Digite um e-mail válido.';
          ui.erro = true;
          aoAtualizar();
          return;
        }
        ui.carregando = true;
        aoAtualizar();
        const res = await solicitarResetSenha(ui.email);
        ui.carregando = false;
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      });

      const btnVoltar = document.createElement('button');
      btnVoltar.type = 'button';
      btnVoltar.className = 'btn';
      btnVoltar.textContent = 'Voltar';
      btnVoltar.addEventListener('click', () => {
        ui.modoEsqueciSenha = false;
        ui.mensagem = '';
        ui.erro = false;
        aoAtualizar();
      });

      btns.append(btnEnviar, btnVoltar);
      box.append(titulo, inpEmail, btns);
      body.appendChild(box);
    } else if (ui.aba === 'entrar') {
      const form = document.createElement('form');
      form.className = 'bot-checklist';
      form.style.display = 'flex';
      form.style.flexDirection = 'column';
      form.style.gap = '8px';

      const inpEmail = document.createElement('input');
      inpEmail.id = 'login-email';
      inpEmail.type = 'email';
      inpEmail.className = 'name-input';
      inpEmail.style.width = '100%';
      inpEmail.placeholder = 'E-mail';
      inpEmail.value = ui.email;
      inpEmail.addEventListener('input', () => {
        ui.email = inpEmail.value;
      });

      const senhaWrap = document.createElement('div');
      senhaWrap.style.cssText = 'display:flex;gap:6px;align-items:center';
      const inpSenha = document.createElement('input');
      inpSenha.id = 'login-senha';
      inpSenha.type = 'password';
      inpSenha.className = 'name-input';
      inpSenha.style.flex = '1';
      inpSenha.placeholder = 'Senha';
      inpSenha.value = ui.senha;
      inpSenha.addEventListener('input', () => {
        ui.senha = inpSenha.value;
      });
      const btnVerSenha = document.createElement('button');
      btnVerSenha.type = 'button';
      btnVerSenha.className = 'btn btn-plus';
      btnVerSenha.setAttribute('aria-label', 'Mostrar senha');
      btnVerSenha.textContent = '👁';
      btnVerSenha.addEventListener('click', () => {
        const oculto = inpSenha.type === 'password';
        inpSenha.type = oculto ? 'text' : 'password';
        btnVerSenha.setAttribute(
          'aria-label',
          oculto ? 'Ocultar senha' : 'Mostrar senha'
        );
      });
      senhaWrap.append(inpSenha, btnVerSenha);

      const btnEntrar = document.createElement('button');
      btnEntrar.type = 'submit';
      btnEntrar.id = 'btn-login-entrar';
      btnEntrar.className = 'btn btn-tab active';
      btnEntrar.disabled = ui.carregando;
      btnEntrar.textContent = ui.carregando ? 'Entrando...' : 'Entrar';

      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        if (!validarEmailFormato(ui.email)) {
          ui.mensagem = 'Digite um e-mail válido.';
          ui.erro = true;
          aoAtualizar();
          return;
        }
        if (!ui.senha) {
          ui.mensagem = 'Digite sua senha.';
          ui.erro = true;
          aoAtualizar();
          return;
        }
        ui.carregando = true;
        ui.mensagem = '';
        ui.erro = false;
        aoAtualizar();
        const res = await entrarComEmail(ui.email.trim(), ui.senha);
        ui.carregando = false;
        if (!res.sucesso) {
          ui.mensagem = res.mensagem;
          ui.erro = true;
          aoAtualizar();
          return;
        }
        await callbacks.aoAutenticar();
      });

      const linkRow = document.createElement('div');
      linkRow.style.display = 'flex';
      linkRow.style.justifyContent = 'space-between';
      linkRow.style.alignItems = 'center';

      const btnEsqueci = document.createElement('button');
      btnEsqueci.type = 'button';
      btnEsqueci.id = 'btn-esqueci-senha';
      btnEsqueci.className = 'btn';
      btnEsqueci.style.fontSize = '12px';
      btnEsqueci.textContent = 'Esqueci minha senha';
      btnEsqueci.addEventListener('click', () => {
        ui.modoEsqueciSenha = true;
        ui.mensagem = '';
        ui.erro = false;
        aoAtualizar();
      });
      linkRow.appendChild(btnEsqueci);

      form.append(inpEmail, senhaWrap, btnEntrar, linkRow);

      if (googleAtivo) {
        const btnGoogle = document.createElement('button');
        btnGoogle.type = 'button';
        btnGoogle.id = 'btn-login-google';
        btnGoogle.className = 'btn';
        btnGoogle.textContent = 'Entrar com Google';
        btnGoogle.addEventListener('click', async () => {
          ui.carregando = true;
          aoAtualizar();
          const res = await entrarComGoogle();
          ui.carregando = false;
          ui.mensagem = res.mensagem;
          ui.erro = !res.sucesso;
          aoAtualizar();
        });
        form.appendChild(btnGoogle);
      }

      body.appendChild(form);
    } else if (ui.aba === 'criar') {
      const form = document.createElement('form');
      form.className = 'bot-checklist';
      form.style.display = 'flex';
      form.style.flexDirection = 'column';
      form.style.gap = '8px';

      const inpEmail = document.createElement('input');
      inpEmail.id = 'signup-email';
      inpEmail.type = 'email';
      inpEmail.className = 'name-input';
      inpEmail.style.width = '100%';
      inpEmail.placeholder = 'E-mail';
      inpEmail.value = ui.email;

      const emailHint = document.createElement('div');
      emailHint.style.fontSize = '11px';

      const inpSenha = document.createElement('input');
      inpSenha.id = 'signup-senha';
      inpSenha.type = 'password';
      inpSenha.className = 'name-input';
      inpSenha.style.width = '100%';
      inpSenha.placeholder = 'Senha (mín. 8 caracteres)';
      inpSenha.value = ui.senha;

      const forcaWrap = document.createElement('div');
      forcaWrap.style.display = 'flex';
      forcaWrap.style.flexDirection = 'column';
      forcaWrap.style.gap = '3px';
      const forcaBarraBg = document.createElement('div');
      forcaBarraBg.style.height = '6px';
      forcaBarraBg.style.borderRadius = '4px';
      forcaBarraBg.style.background = 'rgba(255,255,255,0.1)';
      forcaBarraBg.style.overflow = 'hidden';
      const forcaBarraFill = document.createElement('div');
      forcaBarraFill.style.height = '100%';
      forcaBarraFill.style.transition = 'width 0.15s, background-color 0.15s';
      forcaBarraBg.appendChild(forcaBarraFill);
      const forcaLabel = document.createElement('div');
      forcaLabel.id = 'signup-forca-label';
      forcaLabel.style.fontSize = '11px';
      forcaWrap.append(forcaBarraBg, forcaLabel);

      const inpConf = document.createElement('input');
      inpConf.id = 'signup-confirmar';
      inpConf.type = 'password';
      inpConf.className = 'name-input';
      inpConf.style.width = '100%';
      inpConf.placeholder = 'Confirmar senha';
      inpConf.value = ui.confirmarSenha;

      const confHint = document.createElement('div');
      confHint.style.fontSize = '11px';

      const termosLabel = document.createElement('label');
      termosLabel.style.display = 'flex';
      termosLabel.style.alignItems = 'center';
      termosLabel.style.gap = '8px';
      termosLabel.style.fontSize = '12px';
      termosLabel.style.color = '#cbd5f0';
      const chkTermos = document.createElement('input');
      chkTermos.id = 'signup-termos';
      chkTermos.type = 'checkbox';
      chkTermos.checked = ui.aceitouTermos;
      termosLabel.append(
        chkTermos,
        document.createTextNode('Aceito os Termos de Uso e Política de Privacidade')
      );

      const btnCriar = document.createElement('button');
      btnCriar.type = 'submit';
      btnCriar.id = 'btn-signup-criar';
      btnCriar.className = 'btn btn-tab active';
      btnCriar.textContent = ui.carregando ? 'Criando...' : 'Criar conta';

      const atualizarValidacaoTempoReal = () => {
        const emailValido = validarEmailFormato(ui.email);
        if (!ui.email) {
          emailHint.textContent = '';
        } else if (emailValido) {
          emailHint.style.color = '#4ade80';
          emailHint.textContent = 'E-mail válido';
        } else {
          emailHint.style.color = '#ff8f8f';
          emailHint.textContent = 'Formato de e-mail inválido';
        }

        const f = calcularForcaSenha(ui.senha);
        forcaBarraFill.style.width = `${(f.pontos / 4) * 100}%`;
        forcaBarraFill.style.backgroundColor = f.cor;
        forcaLabel.style.color = f.cor;
        forcaLabel.textContent =
          ui.senha.length > 0 && ui.senha.length < 8
            ? `Força: ${f.rotulo} (mínimo 8 caracteres)`
            : `Força da senha: ${f.rotulo}`;

        const senhasBatem =
          ui.confirmarSenha.length > 0 && ui.senha === ui.confirmarSenha;
        if (!ui.confirmarSenha) {
          confHint.textContent = '';
        } else if (senhasBatem) {
          confHint.style.color = '#4ade80';
          confHint.textContent = 'As senhas coincidem';
        } else {
          confHint.style.color = '#ff8f8f';
          confHint.textContent = 'As senhas não coincidem';
        }

        btnCriar.disabled =
          ui.carregando ||
          !emailValido ||
          ui.senha.length < 8 ||
          !senhasBatem ||
          !ui.aceitouTermos;
      };

      inpEmail.addEventListener('input', () => {
        ui.email = inpEmail.value;
        atualizarValidacaoTempoReal();
      });
      inpSenha.addEventListener('input', () => {
        ui.senha = inpSenha.value;
        atualizarValidacaoTempoReal();
      });
      inpConf.addEventListener('input', () => {
        ui.confirmarSenha = inpConf.value;
        atualizarValidacaoTempoReal();
      });
      chkTermos.addEventListener('change', () => {
        ui.aceitouTermos = chkTermos.checked;
        atualizarValidacaoTempoReal();
      });
      atualizarValidacaoTempoReal();

      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        if (btnCriar.disabled) return;
        ui.carregando = true;
        ui.mensagem = '';
        ui.erro = false;
        aoAtualizar();

        const res = await cadastrarComEmail(ui.email.trim(), ui.senha);
        ui.carregando = false;
        if (!res.sucesso) {
          ui.mensagem = res.mensagem;
          ui.erro = true;
          aoAtualizar();
          return;
        }
        if (res.requerConfirmacao) {
          ui.emailConfirmacaoPendente = ui.email.trim();
          ui.mensagem = res.mensagem;
          ui.erro = false;
          iniciarCooldownReenvio(ui, aoAtualizar);
          aoAtualizar();
          return;
        }
        await callbacks.aoAutenticar();
      });

      form.append(
        inpEmail,
        emailHint,
        inpSenha,
        forcaWrap,
        inpConf,
        confHint,
        termosLabel,
        btnCriar
      );

      if (googleAtivo) {
        const btnGoogle = document.createElement('button');
        btnGoogle.type = 'button';
        btnGoogle.id = 'btn-signup-google';
        btnGoogle.className = 'btn';
        btnGoogle.textContent = 'Entrar com Google';
        btnGoogle.addEventListener('click', async () => {
          ui.carregando = true;
          aoAtualizar();
          const res = await entrarComGoogle();
          ui.carregando = false;
          ui.mensagem = res.mensagem;
          ui.erro = !res.sucesso;
          aoAtualizar();
        });
        form.appendChild(btnGoogle);
      }

      body.appendChild(form);
    } else {
      // Jogar como visitante
      const box = document.createElement('div');
      box.className = 'tooltip-box';
      box.style.display = 'flex';
      box.style.flexDirection = 'column';
      box.style.gap = '10px';
      box.innerHTML = `
        <div class="tooltip-title">Jogar como visitante</div>
        <div style="font-size:13px;color:#cbd5f0">
          Você pode começar agora mesmo sem cadastro. Seu progresso fica só neste navegador até você vincular um e-mail na sua conta.
        </div>
      `;

      const btnVisitante = document.createElement('button');
      btnVisitante.type = 'button';
      btnVisitante.id = 'btn-login-visitante';
      btnVisitante.className = 'btn btn-tab active';
      btnVisitante.disabled = ui.carregando;
      btnVisitante.textContent = ui.carregando
        ? 'Conectando...'
        : 'Entrar como visitante';
      btnVisitante.addEventListener('click', async () => {
        if (supabaseConfigurado()) {
          ui.carregando = true;
          aoAtualizar();
          const res = await entrarComoConvidado();
          ui.carregando = false;
          if (res.sucesso) {
            await callbacks.aoAutenticar();
            return;
          }
        }
        callbacks.aoEntrarVisitanteLocal();
      });

      box.appendChild(btnVisitante);
      body.appendChild(box);
    }
  }

  if (ui.mensagem) {
    const fb = document.createElement('div');
    fb.id = 'login-feedback';
    fb.className = ui.erro ? 'feedback error' : 'feedback ok';
    fb.textContent = ui.mensagem;
    body.appendChild(fb);
  }

  modal.appendChild(body);
  viewport.appendChild(modal);
}

export function renderizarTelaResetSenha(
  viewport: HTMLElement,
  ui: EstadoLoginUi,
  aoAtualizar: () => void,
  aoConcluir: () => void
): void {
  const modal = document.createElement('section');
  modal.className = 'game-window';
  modal.id = 'janela-reset-senha';
  modal.style.maxWidth = '400px';
  modal.style.top = '50%';
  modal.style.left = '50%';
  modal.style.transform = 'translate(-50%, -50%)';
  modal.style.zIndex = '60';
  modal.innerHTML = `<div class="game-window-header"><strong>Definir nova senha</strong></div>`;

  const body = document.createElement('div');
  body.className = 'game-window-body';
  body.style.display = 'flex';
  body.style.flexDirection = 'column';
  body.style.gap = '8px';

  const inpNova = document.createElement('input');
  inpNova.id = 'reset-nova-senha';
  inpNova.type = 'password';
  inpNova.className = 'name-input';
  inpNova.style.width = '100%';
  inpNova.placeholder = 'Nova senha (mín. 8 caracteres)';
  inpNova.value = ui.novaSenhaReset;

  const inpConf = document.createElement('input');
  inpConf.id = 'reset-confirmar-senha';
  inpConf.type = 'password';
  inpConf.className = 'name-input';
  inpConf.style.width = '100%';
  inpConf.placeholder = 'Confirmar nova senha';
  inpConf.value = ui.confirmarNovaSenhaReset;

  const forcaLabel = document.createElement('div');
  forcaLabel.style.fontSize = '11px';

  const btnSalvar = document.createElement('button');
  btnSalvar.type = 'button';
  btnSalvar.id = 'btn-salvar-nova-senha';
  btnSalvar.className = 'btn btn-tab active';
  btnSalvar.textContent = ui.carregando ? 'Salvando...' : 'Salvar nova senha';

  const atualizarEstado = () => {
    const f = calcularForcaSenha(ui.novaSenhaReset);
    forcaLabel.style.color = f.cor;
    forcaLabel.textContent = `Força: ${f.rotulo}`;
    btnSalvar.disabled =
      ui.carregando ||
      ui.novaSenhaReset.length < 8 ||
      ui.novaSenhaReset !== ui.confirmarNovaSenhaReset;
  };

  inpNova.addEventListener('input', () => {
    ui.novaSenhaReset = inpNova.value;
    atualizarEstado();
  });
  inpConf.addEventListener('input', () => {
    ui.confirmarNovaSenhaReset = inpConf.value;
    atualizarEstado();
  });
  atualizarEstado();

  btnSalvar.addEventListener('click', async () => {
    if (btnSalvar.disabled) return;
    ui.carregando = true;
    aoAtualizar();
    const res = await atualizarSenhaReset(ui.novaSenhaReset);
    ui.carregando = false;
    ui.mensagem = res.mensagem;
    ui.erro = !res.sucesso;
    if (res.sucesso) {
      ui.novaSenhaReset = '';
      ui.confirmarNovaSenhaReset = '';
      aoConcluir();
      return;
    }
    aoAtualizar();
  });

  body.append(inpNova, forcaLabel, inpConf, btnSalvar);
  if (ui.mensagem) {
    const fb = document.createElement('div');
    fb.className = ui.erro ? 'feedback error' : 'feedback ok';
    fb.textContent = ui.mensagem;
    body.appendChild(fb);
  }
  modal.appendChild(body);
  viewport.appendChild(modal);
}
