import { renderTitleScreen } from './ui/renderTitle';

const app = document.querySelector<HTMLElement>('#app');

if (app) {
  renderTitleScreen(app);
}
