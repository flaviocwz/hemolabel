// Preferência visual independente da impressão e das configurações do setor.
(() => {
  'use strict';
  const key = 'hemolabel.theme.v1';
  const page = document.documentElement;
  function display(dark) {
    page.dataset.theme = dark ? 'dark' : 'light';
    const button = document.getElementById('themeSwitch');
    if (!button) return;
    const label = dark ? 'Modo claro' : 'Modo escuro';
    document.getElementById('themeLabel').textContent = label;
    button.title = 'Ativar ' + label.toLowerCase();
    button.setAttribute('aria-label',button.title);
  }
  let saved = false;
  try { saved = localStorage.getItem(key) === 'dark'; } catch {}
  display(saved);
  document.addEventListener('DOMContentLoaded', () => {
    display(page.dataset.theme === 'dark');
    document.getElementById('themeSwitch').addEventListener('click', () => {
      display(page.dataset.theme !== 'dark');
      try { localStorage.setItem(key, page.dataset.theme); }
      catch {
        const status = document.getElementById('status');
        status.className = 'error';
        status.textContent = 'O tema mudou só nesta aba. O navegador não permitiu salvar a escolha.';
      }
    });
  });
  window.addEventListener('storage', e => {
    if (e.key === key) display(e.newValue === 'dark');
  });
})();
