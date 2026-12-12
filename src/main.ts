import './ui/styles.css';
import { criarPersonagem } from './game/character';
import { montarFichaPersonagem } from './ui/renderCharacterSheet';

const app = document.querySelector<HTMLElement>('#app');

if (app) {
  const personagem = criarPersonagem('Viajante');
  montarFichaPersonagem(app, personagem);
}
