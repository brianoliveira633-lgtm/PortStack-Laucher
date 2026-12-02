(() => {
  'use strict';
  const root = document.getElementById('site-account');
  const deviceView = document.getElementById('site-devices');
  if (!root || !deviceView) return;
  let config;

  async function endpoint() {
    const response = await fetch('account-service.json', {cache:'no-store', redirect:'error', signal:AbortSignal.timeout(5000)});
    if (!response.ok) throw new Error('A conta online está temporariamente indisponível.');
    const options = await response.json();
    if (!options.url || options.devices !== true ||
        (options.availableFrom && !(Date.now() >= Date.parse(options.availableFrom)))) {
      throw new Error('A conta online ainda não foi ativada neste site.');
    }
    const url = new URL(options.url);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
      throw new Error('O endereço do serviço de contas é inválido.');
    }
    return url;
  }

  async function request(path, body, token) {
    const url = await (config ??= endpoint().catch(error => { config = undefined; throw error; }));
    let response;
    try {
      response = await fetch(new URL(path,url), {
        method:'POST', redirect:'error', signal:AbortSignal.timeout(12000),
        headers:{'Content-Type':'application/json', ...(token ? {Authorization:'Bearer '+token} : {})},
        body:JSON.stringify(body)
      });
    } catch { throw new Error('A conexão com o serviço de contas falhou. Tente novamente.'); }
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error(result.error || 'Não foi possível acessar a conta.'), {status:response.status});
    return result;
  }

  const nav=document.querySelector('[data-account-link]');
  const prompt=document.getElementById('devices-sign-in');
  const signedIn=document.getElementById('account-signed-in');
  deviceView.hidden=true;
  window.PortStackDeviceAccount.mount(root, request, {
    deviceView,
    onLogin() {
      deviceView.hidden=false;
      prompt.hidden=root.hidden=true;
      signedIn.hidden=false;
      nav.textContent='Minha conta';
      location.hash='dispositivos';
    },
    onLogout() {
      deviceView.hidden=signedIn.hidden=true;
      prompt.hidden=root.hidden=false;
      nav.textContent='Entrar';
      location.hash='conta';
    }
  });
})();
