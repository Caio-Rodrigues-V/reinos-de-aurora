/**
 * Renders the initial title screen for Etapa 1.
 */
export function renderTitleScreen(container: HTMLElement): void {
  container.innerHTML = '';

  const wrapper = document.createElement('main');
  wrapper.style.minHeight = '100dvh';
  wrapper.style.display = 'flex';
  wrapper.style.alignItems = 'center';
  wrapper.style.justifyContent = 'center';
  wrapper.style.padding = '16px';
  wrapper.style.boxSizing = 'border-box';
  wrapper.style.fontFamily = 'system-ui, -apple-system, sans-serif';

  const title = document.createElement('h1');
  title.textContent = 'Reinos de Aurora';
  title.style.margin = '0';
  title.style.fontSize = 'clamp(1.75rem, 4vw, 3rem)';
  title.style.textAlign = 'center';

  wrapper.appendChild(title);
  container.appendChild(wrapper);
}
