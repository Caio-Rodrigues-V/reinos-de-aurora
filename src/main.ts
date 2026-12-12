import './ui/styles.css';
import './ui/theme.css';
import { montarAplicacao } from './ui/renderApp';
import { carregarSaveLocal } from './ui/storage';

const app = document.querySelector<HTMLElement>('#app');

if (app) {
  const save = carregarSaveLocal();
  montarAplicacao(app, save);
}
