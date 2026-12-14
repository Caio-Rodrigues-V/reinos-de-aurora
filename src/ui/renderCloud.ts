import type { User } from '@supabase/supabase-js';
import type { SaveJogo } from '../game/save';
import { salvarJogoLocal } from './storage';
import {
  cadastrarComEmail,
  criarPersonagemNuvem,
  entrarComEmail,
  entrarComoConvidado,
  excluirPersonagemNuvem,
  listarPersonagensNuvem,
  obterUsuarioAtual,
  sairDaConta,
  sincronizarPersonagemNuvem,
  supabaseConfigurado,
  vincularConvidadoComEmail,
  type PersonagemNuvem,
} from './supabase';

export interface EstadoNuvemUi {
  usuario: User | null;
  personagens: PersonagemNuvem[];
  personagemAtivoId: string | null;
  ultimoSyncTexto: string;
  email: string;
  senha: string;
  carregando: boolean;
  mensagem: string;
  erro: boolean;
}

export function criarEstadoNuvemUi(): EstadoNuvemUi {
  return {
    usuario: null,
    personagens: [],
    personagemAtivoId: null,
    ultimoSyncTexto: 'Ainda não sincronizado',
    email: '',
    senha: '',
    carregando: false,
    mensagem: supabaseConfigurado()
      ? 'Entre com e-mail/senha ou como convidado para salvar na nuvem.'
      : 'Supabase não configurado no .env (o jogo continua salvando localmente).',
    erro: false,
  };
}

export async function atualizarEstadoNuvem(
  ui: EstadoNuvemUi,
  aoAtualizar: () => void
): Promise<void> {
  ui.usuario = await obterUsuarioAtual();
  if (ui.usuario) {
    const lista = await listarPersonagensNuvem();
    ui.personagens = lista.itens;
  } else {
    ui.personagens = [];
    ui.personagemAtivoId = null;
  }
  aoAtualizar();
}

export function renderizarContaNuvem(
  container: HTMLElement,
  save: SaveJogo,
  ui: EstadoNuvemUi,
  aoAtualizar: () => void,
  aoCarregarSaveNuvem: (novoSave: SaveJogo, characterId: string) => void
): void {
  container.innerHTML = '';

  const grid = document.createElement('div');
  grid.className = 'sheet-grid';

  // Esquerda: Autenticação e vínculo de convidado
  const authPanel = document.createElement('section');
  authPanel.className = 'panel';
  authPanel.innerHTML = `
    <div class="panel-header">
      <h2>Conta na Nuvem (Supabase)</h2>
      <span class="points-pill">${
        ui.usuario
          ? ui.usuario.is_anonymous
            ? 'Convidado'
            : ui.usuario.email ?? 'Conectado'
          : 'Desconectado'
      }</span>
    </div>
  `;

  if (!supabaseConfigurado()) {
    const aviso = document.createElement('div');
    aviso.className = 'tooltip-box';
    aviso.innerHTML = `
      <div class="tooltip-title">Configure o .env para ativar a nuvem</div>
      <div>Preencha <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> no arquivo <code>.env</code> (veja <code>.env.example</code>) e execute o SQL de <code>supabase/schema.sql</code> no Supabase.</div>
    `;
    authPanel.appendChild(aviso);
  } else if (!ui.usuario) {
    const form = document.createElement('div');
    form.className = 'bot-checklist';

    const inpEmail = document.createElement('input');
    inpEmail.id = 'nuvem-email';
    inpEmail.type = 'email';
    inpEmail.className = 'name-input';
    inpEmail.style.width = '100%';
    inpEmail.placeholder = 'E-mail';
    inpEmail.value = ui.email;
    inpEmail.addEventListener('input', () => {
      ui.email = inpEmail.value;
    });

    const inpSenha = document.createElement('input');
    inpSenha.id = 'nuvem-senha';
    inpSenha.type = 'password';
    inpSenha.className = 'name-input';
    inpSenha.style.width = '100%';
    inpSenha.placeholder = 'Senha (mín. 6 caracteres)';
    inpSenha.value = ui.senha;
    inpSenha.addEventListener('input', () => {
      ui.senha = inpSenha.value;
    });

    const btns = document.createElement('div');
    btns.className = 'slot-buttons';

    const btnEntrar = document.createElement('button');
    btnEntrar.type = 'button';
    btnEntrar.className = 'btn btn-tab active';
    btnEntrar.textContent = 'Entrar';
    btnEntrar.addEventListener('click', async () => {
      const res = await entrarComEmail(ui.email, ui.senha);
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      await atualizarEstadoNuvem(ui, aoAtualizar);
    });

    const btnCadastrar = document.createElement('button');
    btnCadastrar.type = 'button';
    btnCadastrar.className = 'btn';
    btnCadastrar.textContent = 'Criar conta';
    btnCadastrar.addEventListener('click', async () => {
      const res = await cadastrarComEmail(ui.email, ui.senha);
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      await atualizarEstadoNuvem(ui, aoAtualizar);
    });

    const btnConvidado = document.createElement('button');
    btnConvidado.type = 'button';
    btnConvidado.className = 'btn';
    btnConvidado.textContent = 'Entrar como convidado';
    btnConvidado.addEventListener('click', async () => {
      const res = await entrarComoConvidado();
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      await atualizarEstadoNuvem(ui, aoAtualizar);
    });

    btns.append(btnEntrar, btnCadastrar, btnConvidado);
    form.append(inpEmail, inpSenha, btns);
    authPanel.appendChild(form);
  } else {
    if (ui.usuario.is_anonymous) {
      const vincBox = document.createElement('div');
      vincBox.className = 'bot-checklist';
      vincBox.innerHTML = `<div class="bot-hint">Você entrou como convidado. Vincule um e-mail e senha para não perder sua conta:</div>`;

      const inpEmail = document.createElement('input');
      inpEmail.id = 'nuvem-vinc-email';
      inpEmail.type = 'email';
      inpEmail.className = 'name-input';
      inpEmail.style.width = '100%';
      inpEmail.placeholder = 'Seu e-mail';
      inpEmail.value = ui.email;
      inpEmail.addEventListener('input', () => {
        ui.email = inpEmail.value;
      });

      const inpSenha = document.createElement('input');
      inpSenha.id = 'nuvem-vinc-senha';
      inpSenha.type = 'password';
      inpSenha.className = 'name-input';
      inpSenha.style.width = '100%';
      inpSenha.placeholder = 'Nova senha';
      inpSenha.value = ui.senha;
      inpSenha.addEventListener('input', () => {
        ui.senha = inpSenha.value;
      });

      const btnVincular = document.createElement('button');
      btnVincular.type = 'button';
      btnVincular.className = 'btn btn-tab active';
      btnVincular.textContent = 'Vincular e-mail e senha';
      btnVincular.addEventListener('click', async () => {
        const res = await vincularConvidadoComEmail(ui.email, ui.senha);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        await atualizarEstadoNuvem(ui, aoAtualizar);
      });

      vincBox.append(inpEmail, inpSenha, btnVincular);
      authPanel.appendChild(vincBox);
    }

    const btnSair = document.createElement('button');
    btnSair.type = 'button';
    btnSair.className = 'btn';
    btnSair.textContent = 'Sair da conta';
    btnSair.addEventListener('click', async () => {
      await sairDaConta();
      ui.mensagem = 'Você saiu da conta.';
      ui.erro = false;
      await atualizarEstadoNuvem(ui, aoAtualizar);
    });
    authPanel.appendChild(btnSair);
  }

  const msg = document.createElement('div');
  msg.className = ui.erro ? 'feedback error' : 'feedback';
  msg.textContent = ui.mensagem;
  authPanel.appendChild(msg);
  grid.appendChild(authPanel);

  // Direita: Até 4 personagens na nuvem + Sync 60s
  const charsPanel = document.createElement('section');
  charsPanel.className = 'panel';
  charsPanel.innerHTML = `
    <div class="panel-header">
      <h2>Personagens na Nuvem (${ui.personagens.length}/4)</h2>
      <span class="points-pill">${ui.ultimoSyncTexto}</span>
    </div>
  `;

  if (ui.usuario) {
    const topActions = document.createElement('div');
    topActions.className = 'slot-buttons';

    const btnCriarNuvem = document.createElement('button');
    btnCriarNuvem.type = 'button';
    btnCriarNuvem.className = 'btn btn-tab active';
    btnCriarNuvem.disabled = ui.personagens.length >= 4;
    btnCriarNuvem.textContent =
      ui.personagens.length >= 4
        ? 'Limite de 4 atingido'
        : `Salvar "${save.personagem.nome}" como novo na nuvem`;
    btnCriarNuvem.addEventListener('click', async () => {
      const res = await criarPersonagemNuvem(save);
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      if (res.saveServidor) {
        Object.assign(save, res.saveServidor);
        salvarJogoLocal(save);
      }
      if (res.id) {
        ui.personagemAtivoId = res.id;
        ui.ultimoSyncTexto = `Sync: ${new Date().toLocaleTimeString('pt-BR')}`;
      }
      await atualizarEstadoNuvem(ui, aoAtualizar);
    });

    const btnSyncAgora = document.createElement('button');
    btnSyncAgora.type = 'button';
    btnSyncAgora.className = 'btn';
    btnSyncAgora.disabled = !ui.personagemAtivoId;
    btnSyncAgora.textContent = 'Sincronizar agora';
    btnSyncAgora.addEventListener('click', async () => {
      if (!ui.personagemAtivoId) return;
      const res = await sincronizarPersonagemNuvem(ui.personagemAtivoId, save);
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      if (res.sucesso) {
        ui.ultimoSyncTexto = `Sync: ${new Date().toLocaleTimeString('pt-BR')}`;
      }
      await atualizarEstadoNuvem(ui, aoAtualizar);
    });

    topActions.append(btnCriarNuvem, btnSyncAgora);
    charsPanel.appendChild(topActions);

    const list = document.createElement('div');
    list.className = 'slots-list';
    for (const ch of ui.personagens) {
      const ativo = ch.id === ui.personagemAtivoId;
      const row = document.createElement('div');
      row.className = ativo ? 'map-card selected' : 'slot-row';
      row.innerHTML = `
        <div class="slot-meta">
          <strong>${ch.nome} (Base Nv. ${ch.data.personagem.nivelBase})</strong>
          <span>Atualizado: ${new Date(ch.updated_at).toLocaleString('pt-BR')}</span>
        </div>
      `;

      const btns = document.createElement('div');
      btns.className = 'slot-buttons';

      const btnCarregar = document.createElement('button');
      btnCarregar.type = 'button';
      btnCarregar.className = 'btn';
      btnCarregar.textContent = ativo ? 'Em uso' : 'Carregar';
      btnCarregar.disabled = ativo;
      btnCarregar.addEventListener('click', () => {
        aoCarregarSaveNuvem(ch.data, ch.id);
      });

      const btnExcluir = document.createElement('button');
      btnExcluir.type = 'button';
      btnExcluir.className = 'btn';
      btnExcluir.textContent = 'Excluir';
      btnExcluir.addEventListener('click', async () => {
        const res = await excluirPersonagemNuvem(ch.id);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        if (ui.personagemAtivoId === ch.id) {
          ui.personagemAtivoId = null;
        }
        await atualizarEstadoNuvem(ui, aoAtualizar);
      });

      btns.append(btnCarregar, btnExcluir);
      row.appendChild(btns);
      list.appendChild(row);
    }
    charsPanel.appendChild(list);
  } else {
    const hint = document.createElement('div');
    hint.className = 'bot-hint';
    hint.textContent =
      'Sincronização automática a cada 60 segundos após login e seleção do personagem.';
    charsPanel.appendChild(hint);
  }

  grid.appendChild(charsPanel);
  container.appendChild(grid);
}
