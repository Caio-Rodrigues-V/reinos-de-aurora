import './ui/styles.css';
import { criarPersonagem } from './game/character';
import { criarEstadoCaca } from './game/combat';
import { montarAplicacao } from './ui/renderApp';

const app = document.querySelector<HTMLElement>('#app');

if (app) {
  const personagem = criarPersonagem('Viajante');
  const estadoCaca = criarEstadoCaca();
  montarAplicacao(app, personagem, estadoCaca);
}
