(() => {
  'use strict';
  const root = document.documentElement;
  const main = document.getElementById('conteudo');
  const views = [...main.querySelectorAll('[data-view]')];
  const nav = [...document.querySelectorAll('.site-header nav a')];
  const aliases = { versao: 'atualizacoes', arquivos: 'downloads', conta: 'dispositivos' };
  const termsVersion = 'apollo-beta-12-2026-12-04';
  const key = 'portstack-site-terms';
  const fallback = document.getElementById('terms-fallback');

  function updateTitle() {
    const heading = views.find(section => !section.hidden)?.querySelector('h1');
    if (heading) document.title = heading.textContent.trim() + ' · PortStack';
  }
  addEventListener('portstack:language-change', updateTitle);

  function renderRoute() {
    const hash = location.hash.slice(1);
    const target = document.getElementById(aliases[hash] || hash);
    const view = target?.closest('[data-view]') ||
      (hash === 'conteudo' ? views.find(section => !section.hidden) :
        hash ? document.getElementById('nao-encontrado') : views[0]);

    for (const section of views) section.hidden = section !== view;
    for (const link of nav) {
      if (link.hash === '#' + view.id) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    updateTitle();
    if (target && target !== view) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }

  function accept() {
    root.removeAttribute('data-terms-gate');
    fallback.hidden = true;
    renderRoute();
    addEventListener('hashchange', () => {
      renderRoute();
      const target = document.getElementById(location.hash.slice(1));
      const focusTarget = target?.closest('[data-view]') ? target : main;
      focusTarget.tabIndex = -1;
      focusTarget.focus({ preventScroll: true });
    });
  }

  try {
    if (localStorage.getItem(key) === termsVersion) { accept(); return; }
  } catch { /* The current tab can still record acceptance in memory. */ }

  const dialog = document.createElement('dialog');
  dialog.className = 'terms-dialog';
  dialog.setAttribute('aria-labelledby', 'termsTitle');
  dialog.innerHTML = `<form>
    <img src="assets/portstack-mark.png" width="42" height="42" alt="">
    <h1 id="termsTitle">Termos de uso</h1>
    <p>Leia os termos antes de acessar o site. Eles explicam como usar o app, importar seus jogos e entender o que fica salvo no aparelho.</p>
    <details><summary>Ler os termos completos</summary><div class="terms-full"></div></details>
    <label class="terms-check"><input type="checkbox" required> Li e aceito os termos de uso.</label>
    <button class="button primary" type="submit">Aceitar e acessar</button>
  </form>`;
  const terms = document.getElementById('termos');
  dialog.querySelector('.terms-full').append(...Array.from(terms.children, child => child.cloneNode(true)));
  document.body.append(dialog);
  fallback.hidden = true;
  dialog.addEventListener('cancel', event => event.preventDefault());
  dialog.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    try { localStorage.setItem(key, termsVersion); } catch { /* Apply the acceptance to this tab. */ }
    dialog.close();
    dialog.remove();
    accept();
    main.focus({ preventScroll: true });
  });
  dialog.showModal();
})();
