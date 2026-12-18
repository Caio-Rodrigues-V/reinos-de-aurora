import type { User } from '@supabase/supabase-js';
import type { SaveJogo } from '../game/save';
import {
  alterarSenhaNuvem,
  excluirContaEDadosNuvem,
  listarPersonagensNuvem,
  obterUsuarioAtual,
  sairDaConta,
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
    mensagem: '',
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
  _save: SaveJogo,
  ui: EstadoNuvemUi,
  aoAtualizar: () => void,
  _aoCarregarSaveNuvem?: (novoSave: SaveJogo, characterId: string) => void,
  callbacks?: {
    aoSairDaConta?: () => void;
    aoExcluirConta?: () => void;
    aoIrParaLogin?: () => void;
  }
): void {
  container.innerHTML = '';

  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.innerHTML = `
    <div class="panel-header">
      <h2>Conta</h2>
      <span class="points-pill">${
        ui.usuario
          ? ui.usuario.is_anonymous
            ? 'Visitante'
            : ui.usuario.email ?? 'Conectado'
          : 'Visitante local'
      }</span>
    </div>
  `;

  if (!supabaseConfigurado()) {
    const aviso = document.createElement('div');
    aviso.className = 'tooltip-box';
    aviso.innerHTML = `
      <div class="tooltip-title">Modo local</div>
      <div>O servidor de contas não está configurado neste ambiente. Seu progresso fica salvo neste navegador.</div>
    `;
    panel.appendChild(aviso);
  } else if (!ui.usuario) {
    const aviso = document.createElement('div');
    aviso.className = 'tooltip-box';
    aviso.style.display = 'flex';
    aviso.style.flexDirection = 'column';
    aviso.style.gap = '8px';
    aviso.innerHTML = `
      <div class="tooltip-title">Visitante (somente neste navegador)</div>
      <div>Entre ou crie uma conta para salvar seu progresso na nuvem e jogar em outros dispositivos.</div>
    `;
    if (callbacks?.aoIrParaLogin) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-tab active';
      btn.textContent = 'Entrar / Criar conta';
      btn.addEventListener('click', callbacks.aoIrParaLogin);
      aviso.appendChild(btn);
    }
    panel.appendChild(aviso);
  } else {
    const list = document.createElement('div');
    list.className = 'slot-list';
    list.style.display = 'flex';
    list.style.flexDirection = 'column';
    list.style.gap = '10px';

    if (ui.usuario.is_anonymous) {
      const vincBox = document.createElement('div');
      vincBox.className = 'bot-checklist';
      vincBox.innerHTML = `<div class="bot-hint">Você está jogando como visitante. Vincule um e-mail e senha para salvar sua conta:</div>`;

      const inpEmail = document.createElement('input');
      inpEmail.id = 'conta-vinc-email';
      inpEmail.type = 'email';
      inpEmail.className = 'name-input';
      inpEmail.style.width = '100%';
      inpEmail.placeholder = 'Seu e-mail';
      inpEmail.value = ui.email;
      inpEmail.addEventListener('input', () => {
        ui.email = inpEmail.value;
      });

      const inpSenha = document.createElement('input');
      inpSenha.id = 'conta-vinc-senha';
      inpSenha.type = 'password';
      inpSenha.className = 'name-input';
      inpSenha.style.width = '100%';
      inpSenha.placeholder = 'Senha (mín. 8 caracteres)';
      inpSenha.value = ui.senha;
      inpSenha.addEventListener('input', () => {
        ui.senha = inpSenha.value;
      });

      const btnVincular = document.createElement('button');
      btnVincular.type = 'button';
      btnVincular.className = 'btn btn-tab active';
      btnVincular.textContent = 'Salvar minha conta';
      btnVincular.addEventListener('click', async () => {
        if (ui.senha.length < 8) {
          ui.mensagem = 'A senha precisa ter pelo menos 8 caracteres.';
          ui.erro = true;
          aoAtualizar();
          return;
        }
        const res = await vincularConvidadoComEmail(ui.email.trim(), ui.senha);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        await atualizarEstadoNuvem(ui, aoAtualizar);
      });

      vincBox.append(inpEmail, inpSenha, btnVincular);
      list.appendChild(vincBox);
    } else {
      const emailRow = document.createElement('div');
      emailRow.className = 'slot-row';
      emailRow.innerHTML = `<span>E-mail</span><strong>${ui.usuario.email ?? '—'}</strong>`;
      list.appendChild(emailRow);

      const syncRow = document.createElement('div');
      syncRow.className = 'slot-row';
      syncRow.innerHTML = `<span>Sincronização</span><span>${ui.ultimoSyncTexto}</span>`;
      list.appendChild(syncRow);

      const senhaRow = document.createElement('div');
      senhaRow.className = 'slot-row';
      senhaRow.innerHTML = `
        <span>Trocar senha</span>
        <div class="slot-buttons">
          <input id="conta-nova-senha" type="password" class="name-input" placeholder="Nova senha (8+ chars)" />
          <button type="button" class="btn" id="btn-conta-alterar-senha">Alterar</button>
        </div>
      `;
      senhaRow
        .querySelector('#btn-conta-alterar-senha')
        ?.addEventListener('click', async () => {
          const inp = senhaRow.querySelector('#conta-nova-senha') as HTMLInputElement;
          if (inp.value.length < 8) {
            ui.mensagem = 'A nova senha precisa ter pelo menos 8 caracteres.';
            ui.erro = true;
            aoAtualizar();
            return;
          }
          const res = await alterarSenhaNuvem(inp.value);
          ui.mensagem = res.mensagem;
          ui.erro = !res.sucesso;
          aoAtualizar();
        });
      list.appendChild(senhaRow);
    }

    const acoesRow = document.createElement('div');
    acoesRow.className = 'slot-buttons';
    acoesRow.style.justifyContent = 'space-between';

    const btnSair = document.createElement('button');
    btnSair.type = 'button';
    btnSair.id = 'btn-conta-sair';
    btnSair.className = 'btn';
    btnSair.textContent = 'Sair da conta';
    btnSair.addEventListener('click', async () => {
      await sairDaConta();
      ui.usuario = null;
      ui.personagens = [];
      ui.personagemAtivoId = null;
      ui.mensagem = 'Você saiu da conta.';
      ui.erro = false;
      if (callbacks?.aoSairDaConta) {
        callbacks.aoSairDaConta();
      } else {
        aoAtualizar();
      }
    });

    const btnExcluir = document.createElement('button');
    btnExcluir.type = 'button';
    btnExcluir.id = 'btn-conta-excluir';
    btnExcluir.className = 'btn';
    btnExcluir.style.borderColor = '#e8505b';
    btnExcluir.style.color = '#ff8f8f';
    btnExcluir.textContent = 'Excluir conta';
    btnExcluir.addEventListener('click', async () => {
      if (
        !window.confirm(
          'Tem certeza que deseja excluir sua conta e todos os seus personagens? Essa ação não pode ser desfeita.'
        )
      ) {
        return;
      }
      const res = await excluirContaEDadosNuvem();
      ui.usuario = null;
      ui.personagens = [];
      ui.personagemAtivoId = null;
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      if (callbacks?.aoExcluirConta) {
        callbacks.aoExcluirConta();
      } else {
        aoAtualizar();
      }
    });

    acoesRow.append(btnSair, btnExcluir);
    list.appendChild(acoesRow);
    panel.appendChild(list);
  }

  if (ui.mensagem) {
    const msg = document.createElement('div');
    msg.className = ui.erro ? 'feedback error' : 'feedback ok';
    msg.textContent = ui.mensagem;
    panel.appendChild(msg);
  }

  container.appendChild(panel);
}
