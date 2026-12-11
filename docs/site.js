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
  const docs = document.getElementById('documentacao');
  const overview = docs.querySelector('[data-doc-overview]');
  const topics = [...docs.querySelectorAll('.docs-content > section[id]')];
  const topicsById = new Map(topics.map(topic => [topic.id, topic]));
  const index = docs.querySelector('.docs-index');
  const links = [...index.querySelectorAll('nav a')];
  const pagination = docs.querySelector('.docs-pagination');
  const previous = pagination.querySelector('[data-doc-prev]');
  const next = pagination.querySelector('[data-doc-next]');
  const compactDocs = matchMedia('(max-width: 650px)');
  let activeTopic = null;

  function updatePagination() {
    const current = links.findIndex(link => link.hash === '#' + activeTopic?.id);
    const back = current > 0 ? links[current - 1] : docs.querySelector('.docs-tabs a');
    const forward = links[current + 1];
    previous.href = back.hash;
    previous.querySelector('strong').textContent = back.textContent.trim();
    next.hidden = !forward;
    if (forward) {
      next.href = forward.hash;
      next.querySelector('strong').textContent = forward.textContent.trim();
    }
    pagination.hidden = !activeTopic;
  }

  function showDocs(target, keepTopic) {
    if (!keepTopic) activeTopic = topicsById.get(target?.closest('.docs-content > section[id]')?.id) ?? null;
    overview.hidden = Boolean(activeTopic);
    for (const topic of topics) topic.hidden = topic !== activeTopic;
    for (const link of [...links, ...docs.querySelectorAll('.docs-tabs a')]) {
      if (link.hash === '#' + (activeTopic?.id ?? docs.id)) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    if (!keepTopic) index.open = !compactDocs.matches || !activeTopic;
    updatePagination();
  }

  compactDocs.addEventListener('change', () => {
    index.open = !compactDocs.matches || !activeTopic;
  });

  function updateTitle() {
    const view = views.find(section => !section.hidden);
    const heading = view === docs && activeTopic ? activeTopic.querySelector('h2') : view?.querySelector('h1');
    if (heading) document.title = heading.textContent.trim() + ' · PortStack';
  }
  addEventListener('portstack:language-change', () => {
    updateTitle();
    updatePagination();
  });

  function renderRoute() {
    const hash = location.hash.slice(1);
    const target = document.getElementById(aliases[hash] || hash);
    const view = target?.closest('[data-view]') ||
      (hash === 'conteudo' ? views.find(section => !section.hidden) :
        hash ? document.getElementById('nao-encontrado') : views[0]);

    for (const section of views) section.hidden = section !== view;
    if (view === docs) showDocs(target, hash === 'conteudo');
    for (const link of nav) {
      if (link.hash === '#' + view.id) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    updateTitle();
    if (target && target !== view && target !== activeTopic) target.scrollIntoView();
    else window.scrollTo(0, 0);
    return view === docs && activeTopic ? activeTopic.querySelector('h2') : target;
  }

  function accept() {
    root.removeAttribute('data-terms-gate');
    fallback.hidden = true;
    renderRoute();
    addEventListener('hashchange', () => {
      const target = renderRoute();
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
