import type { Personagem } from './types';

export function formatarCoroas(valor: number): string {
  const inteiro = Math.max(0, Math.floor(valor));
  if (inteiro >= 1_000_000) {
    return `${(inteiro / 1_000_000).toFixed(1).replace('.', ',')} mi`;
  }
  return inteiro.toLocaleString('pt-BR');
}

export function estimarCustoProximoRefino(personagem: Personagem): {
  nomeMeta: string;
  custo: number;
  faltam: number;
} {
  const arma = personagem.equipamentos?.arma;
  if (arma && (arma.nivelRefino ?? 0) < 10) {
    const prox = (arma.nivelRefino ?? 0) + 1;
    const custo = 150 + prox * prox * 80;
    return {
      nomeMeta: `Refino +${prox} (${arma.nome})`,
      custo,
      faltam: Math.max(0, custo - personagem.coroas),
    };
  }
  const custoPocao = 500;
  return {
    nomeMeta: 'Pacote de Poções',
    custo: custoPocao,
    faltam: Math.max(0, custoPocao - personagem.coroas),
  };
}
