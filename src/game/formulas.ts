import { DEFINICOES_CLASSES } from './data/attributes';
import type { EstatisticasDerivadas, Personagem } from './types';

export function calcularAtaqueFisico(personagem: Personagem): number {
  const { forca, destreza, sorte } = personagem.atributos;
  return (
    12 +
    personagem.nivelBase * 2 +
    forca * 3 +
    Math.floor((forca * forca) / 45) +
    Math.floor(destreza * 0.7) +
    Math.floor(sorte * 0.35)
  );
}

export function calcularAtaqueMagico(personagem: Personagem): number {
  const { inteligencia, destreza, sorte } = personagem.atributos;
  return (
    10 +
    personagem.nivelBase * 2 +
    inteligencia * 3 +
    Math.floor((inteligencia * inteligencia) / 42) +
    Math.floor(destreza * 0.4) +
    Math.floor(sorte * 0.25)
  );
}

export function calcularPrecisao(personagem: Personagem): number {
  const { destreza, sorte } = personagem.atributos;
  return (
    75 +
    Math.floor(personagem.nivelBase * 1.4) +
    destreza * 2 +
    Math.floor(sorte * 0.5)
  );
}

export function calcularEsquiva(personagem: Personagem): number {
  const { agilidade, sorte } = personagem.atributos;
  return (
    18 +
    Math.floor(personagem.nivelBase * 1.3) +
    agilidade * 2 +
    Math.floor(sorte * 0.4)
  );
}

export function calcularCritico(personagem: Personagem): number {
  const { sorte, destreza } = personagem.atributos;
  const bruto = 2 + sorte * 0.45 + destreza * 0.08;
  return Math.min(85, Math.round(bruto * 10) / 10);
}

export function calcularDefesaFisica(personagem: Personagem): number {
  const { vitalidade, forca } = personagem.atributos;
  return (
    4 +
    Math.floor(personagem.nivelBase * 0.6) +
    Math.floor(vitalidade * 1.35) +
    Math.floor(forca * 0.25)
  );
}

export function calcularDefesaMagica(personagem: Personagem): number {
  const { inteligencia, vitalidade } = personagem.atributos;
  return (
    4 +
    Math.floor(personagem.nivelBase * 0.55) +
    Math.floor(inteligencia * 1.35) +
    Math.floor(vitalidade * 0.35)
  );
}

export function calcularVelocidadeAtaque(personagem: Personagem): number {
  const { agilidade, destreza } = personagem.atributos;
  const velocidade =
    1.0 + agilidade * 0.022 + destreza * 0.01 + personagem.nivelBase * 0.003;
  return Math.min(4.5, Math.round(velocidade * 100) / 100);
}

export function calcularHpMaximo(personagem: Personagem): number {
  const { vitalidade } = personagem.atributos;
  const classe = DEFINICOES_CLASSES[personagem.classe];
  const base =
    65 +
    personagem.nivelBase * 18 +
    Math.floor(Math.pow(personagem.nivelBase, 1.35) * 1.8) +
    vitalidade * 14;
  return Math.floor(base * (1 + vitalidade * 0.012) * classe.multiplicadorHp);
}

export function calcularSpMaximo(personagem: Personagem): number {
  const { inteligencia } = personagem.atributos;
  const classe = DEFINICOES_CLASSES[personagem.classe];
  const base =
    25 +
    personagem.nivelBase * 4 +
    personagem.nivelClasse * 3 +
    inteligencia * 5;
  return Math.floor(base * (1 + inteligencia * 0.01) * classe.multiplicadorSp);
}

export function calcularEstatisticas(
  personagem: Personagem
): EstatisticasDerivadas {
  return {
    ataqueFisico: calcularAtaqueFisico(personagem),
    ataqueMagico: calcularAtaqueMagico(personagem),
    precisao: calcularPrecisao(personagem),
    esquiva: calcularEsquiva(personagem),
    critico: calcularCritico(personagem),
    defesaFisica: calcularDefesaFisica(personagem),
    defesaMagica: calcularDefesaMagica(personagem),
    velocidadeAtaque: calcularVelocidadeAtaque(personagem),
    hpMaximo: calcularHpMaximo(personagem),
    spMaximo: calcularSpMaximo(personagem),
  };
}
