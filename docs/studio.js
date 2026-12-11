(() => {
  const root = document.documentElement;
  const themeButton = document.querySelector('[data-theme-toggle]');
  const themeKey = 'portstack-site-theme';
  const languageKey = 'portstack-site-language';
  const languagePicker = document.getElementById('site-language');
  const languagePickers = [languagePicker];
  const termsForm = document.querySelector('.terms-dialog form');
  if (termsForm) {
    const label = languagePicker.closest('label').cloneNode(true);
    const picker = label.querySelector('select');
    picker.id = 'terms-language';
    termsForm.querySelector('h1').after(label);
    languagePickers.push(picker);
  }
  const dictionaries = window.PortStackTranslations ?? {};
  const originalText = new WeakMap();
  const originalAttributes = new WeakMap();
  let language = 'pt-BR';
  function read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Keep the current page usable. */ }
  }
  function theme(light) {
    root.dataset.theme = light ? 'light' : 'dark';
    themeButton?.setAttribute('aria-pressed', String(light));
    if (themeButton) {
      themeButton.textContent = light ? 'Tema escuro' : 'Tema claro';
      originalText.delete(themeButton.firstChild);
      translateSubtree(themeButton);
    }
  }
  function translate(source) {
    const key = source.trim();
    return key ? source.replace(key, () => dictionaries[language]?.[key] ?? key) : source;
  }
  function translateSubtree(element) {
    const nodes = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node; (node = nodes.nextNode());) {
      if (node.parentElement.closest('script,style,pre,code,select,svg')) continue;
      if (!originalText.has(node)) originalText.set(node, node.data);
      node.data = translate(originalText.get(node));
    }
    const selector = '[aria-label],[alt],[placeholder],[title]';
    for (const target of [...(element.matches(selector) ? [element] : []), ...element.querySelectorAll(selector)]) {
      if (!originalAttributes.has(target)) {
        originalAttributes.set(target, [...target.attributes].filter(attr =>
          ['aria-label', 'alt', 'placeholder', 'title'].includes(attr.name)
        ).map(attr => [attr.name, attr.value]));
      }
      for (const [name, value] of originalAttributes.get(target)) target.setAttribute(name, translate(value));
    }
  }
  function applyLanguage(value) {
    language = Object.hasOwn(dictionaries, value) ? value : 'pt-BR';
    root.lang = language;
    for (const picker of languagePickers) picker.value = language;
    translateSubtree(document.body);
    dispatchEvent(new Event('portstack:language-change'));
  }
  for (const picker of languagePickers) {
    picker.addEventListener('change', () => {
      applyLanguage(picker.value);
      save(languageKey, language);
    });
  }
  theme(read(themeKey) === 'light');
  themeButton?.addEventListener('click', () => {
    const light = root.dataset.theme !== 'light';
    theme(light);
    save(themeKey, root.dataset.theme);
  });

  const menuToggle = document.querySelector('.site-menu-toggle');
  const menu = document.getElementById('site-nav');
  function setMenu(open) {
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.closest('.top').classList.toggle('nav-open', open);
  }
  menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) setMenu(false);
  });
  menuToggle.closest('.top').addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuToggle.focus();
    }
  });

  const docs = document.getElementById('documentacao');
  const query = document.getElementById('docs-query');
  const topics = [...docs.querySelectorAll('aside nav a')];
  const empty = docs.querySelector('.docs-search-status');
  const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  function filterTopics() {
    const terms = normalize(query.value).split(/\s+/);
    let results = 0;
    for (const link of topics) {
      const topic = document.getElementById(link.hash.slice(1));
      const text = normalize(link.textContent + ' ' + (topic?.textContent ?? ''));
      link.hidden = !terms.every(term => text.includes(term));
      if (!link.hidden) results++;
    }
    empty.hidden = results > 0;
  }
  query.addEventListener('input', filterTopics);
  addEventListener('portstack:language-change', filterTopics);
  query.form.addEventListener('submit', event => {
    event.preventDefault();
    topics.find(link => !link.hidden)?.click();
  });
  function updateTopic() {
    for (const link of topics) {
      if (link.hash === location.hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  updateTopic();
  addEventListener('hashchange', updateTopic);

  const wordmark = document.querySelector('.footer-brand strong');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const reveal = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      wordmark.classList.add('is-revealed');
      reveal.disconnect();
    }, { threshold: .25 });
    reveal.observe(wordmark);
  }

  for (const button of document.querySelectorAll('.showcase-switch')) {
    button.addEventListener('click', () => {
      const active = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(active));
      button.closest('.showcase-preview').classList.toggle('showcase-flipped', active);
    });
  }

  const notice = document.createElement('aside');
  notice.className = 'wrap storage-notice';
  notice.setAttribute('aria-label', 'Preferências de armazenamento');
  notice.innerHTML = '<p>O site guarda o aceite dos termos e sua escolha de tema no navegador.</p><div class="actions"><button class="button primary" type="button">Entendi</button><a class="button" href="#privacidade">Ler política</a></div>';
  const storageKey = 'portstack-storage-notice';
  notice.hidden = read(storageKey) === 'seen';
  document.querySelector('footer').before(notice);
  notice.querySelector('button').addEventListener('click', () => {
    save(storageKey, 'seen');
    notice.hidden = true;
  });
  document.querySelector('[data-storage-open]')?.addEventListener('click', () => {
    notice.hidden = false;
    notice.querySelector('button').focus();
  });
  applyLanguage(read(languageKey));
})();
