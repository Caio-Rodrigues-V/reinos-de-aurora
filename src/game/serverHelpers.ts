import {
  PALETAS_CABELO,
  PALETAS_ROUPA,
  VISUAIS_APRENDIZ,
} from './data/arte';
import { criarSavePadrao, type SaveJogo } from './save';

export interface VisualPersonagemRpc {
  base?: string;
  cabelo?: string;
  roupa?: string;
}

export interface VisualPersonagemValidado {
  base: string;
  cabelo: string;
  roupa: string;
}

export function validarVisualPersonagem(
  visual?: VisualPersonagemRpc | null
): VisualPersonagemValidado {
  const baseValida = VISUAIS_APRENDIZ.some((v) => v.id === visual?.base)
    ? (visual!.base as string)
    : 'Boy';
  const cabeloValido = PALETAS_CABELO.some((p) => p.id === visual?.cabelo)
    ? (visual!.cabelo as string)
    : 'padrao';
  const roupaValida = PALETAS_ROUPA.some((p) => p.id === visual?.roupa)
    ? (visual!.roupa as string)
    : 'padrao';

  return {
    base: baseValida,
    cabelo: cabeloValido,
    roupa: roupaValida,
  };
}

export function montarSaveInicialServidor(
  nome: string,
  visual?: VisualPersonagemRpc | null,
  agoraMs = Date.now()
): SaveJogo {
  const save = criarSavePadrao(agoraMs);
  const nomeLimpo = nome.trim().replace(/\s+/g, ' ') || 'Viajante';
  const vis = validarVisualPersonagem(visual);

  save.personagem.nome = nomeLimpo.slice(0, 16);
  save.personagem.nivelBase = 1;
  save.personagem.coroas = 0;
  save.personagem.visualAprendizId = vis.base;
  save.personagem.paletaCabelo = vis.cabelo;
  save.personagem.paletaRoupa = vis.roupa;
  return save;
}
