(() => {
  'use strict';
  const root = document.documentElement;
  const version = '2026-12-01';
  const key = 'portstack-site-terms';
  const localFile = location.protocol === 'file:';
  const acceptedFromLink = localFile && new URLSearchParams(location.search).get('termos') === version;
  let saved = false;
  try { saved = localStorage.getItem(key) === version; } catch {}
  const accepted = () => {
    root.removeAttribute('data-terms-gate');
    document.getElementById('terms-fallback').hidden = true;
    if (localFile) for (const link of document.querySelectorAll('a[href]')) {
      const url = new URL(link.href);
      if (url.protocol === 'file:' && /\.html$/.test(url.pathname)) {
        url.searchParams.set('termos',version);
        link.href = url;
      }
    }
  };
  if (saved || acceptedFromLink) { accepted(); return; }
  const dialog = document.createElement('dialog');
  dialog.className = 'terms-dialog';
  dialog.setAttribute('aria-labelledby','termsTitle');
  dialog.innerHTML = `<form>
    <img src="assets/portstack-mark.png" width="42" height="42" alt="">
    <p class="tag">PortStack</p>
    <h1 id="termsTitle">Termos de uso</h1>
    <p>Leia os termos antes de acessar o site. Eles explicam como usar o app, importar seus jogos e entender o que fica salvo no aparelho.</p>
    <a href="termos.html" target="_blank" rel="noopener">Ler os termos completos</a>
    <label class="terms-check"><input type="checkbox" required> Li e aceito os termos de uso.</label>
    <button class="button primary" type="submit">Aceitar e acessar</button>
    <p role="status" id="termsStatus"></p>
  </form>`;
  document.body.append(dialog);
  document.getElementById('terms-fallback').hidden = true;
  dialog.addEventListener('cancel',event=>event.preventDefault());
  dialog.querySelector('form').addEventListener('submit',event=>{
    event.preventDefault();
    try {
      localStorage.setItem(key,version);
      if (localStorage.getItem(key) !== version) throw new Error();
    } catch {
      if (!localFile) {
        dialog.querySelector('#termsStatus').textContent='Permita o armazenamento deste site no navegador para salvar o aceite.';
        return;
      }
    }
    dialog.close();
    dialog.remove();
    accepted();
    const main=document.querySelector('main');
    main.tabIndex=-1;
    main.focus({preventScroll:true});
  });
  dialog.showModal();
})();
