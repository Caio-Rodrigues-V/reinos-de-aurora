import {
  executarAcaoServidor,
  type AcaoJogo,
  type RespostaAcaoServidor,
} from './actions';
import type { SaveJogo } from './save';

export interface FilaAcoesDeps {
  obterSave: () => SaveJogo;
  definirSave: (save: SaveJogo) => void;
  estaLogado: () => boolean;
  enviarServidor: (acao: AcaoJogo) => Promise<RespostaAcaoServidor | null>;
  aoErroServidor: (mensagem: string) => void;
  aoSyncTexto: () => void;
  aoAtualizarUi: () => void;
}

export interface FilaAcoesController {
  executarAcaoJogo: (acao: AcaoJogo) => RespostaAcaoServidor;
  temAcoesPendentes: () => boolean;
  tamanhoFila: () => number;
}

export function criarFilaAcoesController(
  deps: FilaAcoesDeps
): FilaAcoesController {
  const filaAcoes: AcaoJogo[] = [];
  let enviando = false;

  async function processarFila(): Promise<void> {
    if (enviando) return;
    enviando = true;
    try {
      while (filaAcoes.length > 0 && deps.estaLogado()) {
        const acaoAtual = filaAcoes[0];
        let resp: RespostaAcaoServidor | null = null;
        try {
          resp = await deps.enviarServidor(acaoAtual);
        } catch {
          resp = null;
        }
        filaAcoes.shift();

        if (resp) {
          let reconciliado = resp.save;
          for (const pendente of filaAcoes) {
            reconciliado = executarAcaoServidor(reconciliado, pendente).save;
          }
          deps.definirSave(reconciliado);
          if (!resp.sucesso && resp.mensagem) {
            deps.aoErroServidor(resp.mensagem);
          }
          deps.aoSyncTexto();
          deps.aoAtualizarUi();
        }
      }
    } finally {
      enviando = false;
    }
  }

  return {
    executarAcaoJogo(acao: AcaoJogo): RespostaAcaoServidor {
      const respLocal = executarAcaoServidor(deps.obterSave(), acao);
      deps.definirSave(respLocal.save);
      deps.aoAtualizarUi();

      if (deps.estaLogado()) {
        filaAcoes.push(acao);
        void processarFila();
      }
      return respLocal;
    },
    temAcoesPendentes(): boolean {
      return enviando || filaAcoes.length > 0;
    },
    tamanhoFila(): number {
      return filaAcoes.length;
    },
  };
}
