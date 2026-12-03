(() => {
  'use strict';
  const root = document.getElementById('site-account');
  const deviceView = document.getElementById('site-devices');
  if (!root || !deviceView) return;
  let config;
  const localFile=location.protocol==='file:';

  async function endpoint() {
    let response;
    try {
      response = await fetch('account-service.json', {cache:'no-store', redirect:'error', signal:AbortSignal.timeout(5000)});
    } catch {
      throw new Error('Não foi possível carregar a configuração da conta online.');
    }
    if (!response.ok) throw new Error('A conta online está temporariamente indisponível.');
    const options = await response.json();
    if (!options.url || options.devices !== true ||
        (options.availableFrom && !(Date.now() >= Date.parse(options.availableFrom)))) {
      throw new Error('A conta online ainda não foi ativada neste site.');
    }
    const url = new URL(options.url);
    const localPreview=options.localPreview===true && url.origin===location.origin &&
      location.protocol==='http:' && location.hostname==='127.0.0.1';
    if ((!localPreview && url.protocol !== 'https:') || url.username || url.password || url.search || url.hash) {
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
  const profileView=document.getElementById('site-profile');
  const profilePrompt=document.getElementById('profile-sign-in');
  const profileForm=profileView.querySelector('[data-profile-form]');
  const profileStatus=profileView.querySelector('[data-profile-status]');
  let token, avatar='';
  const primarySession='portstack-primary-session-v1';
  function savedToken(value) {
    try {
      if (value === undefined) return sessionStorage.getItem(primarySession);
      if (value) sessionStorage.setItem(primarySession,value);
      else sessionStorage.removeItem(primarySession);
    } catch { /* Account access still works without tab storage. */ }
    return null;
  }

  function renderProfile(data) {
    avatar=data.avatarData || '';
    profileView.querySelector('[data-profile-name]').textContent=data.name;
    profileView.querySelector('[data-profile-user]').textContent='@'+data.username;
    profileForm.reset();
    profileForm.elements.name.value=data.name;
    const image=profileView.querySelector('img');
    image.hidden=!avatar;
    if(avatar) image.src=avatar;
    else image.removeAttribute('src');
    const items=data.games.map(game=>{
      const item=document.createElement('li');
      item.textContent=game.title;
      return item;
    });
    profileView.querySelector('[data-profile-games]').replaceChildren(...items);
    profileView.querySelector('[data-no-games]').hidden=Boolean(items.length);
  }

  async function resizePhoto(file) {
    if(file.size>8*1024*1024) throw new Error('Escolha uma imagem de até 8 MB.');
    const source=await createImageBitmap(file);
    try {
      const side=Math.min(source.width,source.height);
      const canvas=document.createElement('canvas');
      canvas.height=canvas.width=256;
      canvas.getContext('2d').drawImage(source,(source.width-side)/2,(source.height-side)/2,side,side,0,0,256,256);
      return canvas.toDataURL('image/webp',0.84);
    } finally { source.close(); }
  }

  profileForm.onsubmit=async event=>{
    event.preventDefault();
    const button=profileForm.querySelector('button');
    if(!token || button.disabled) return;
    const active=token;
    button.disabled=true;
    try {
      const file=profileForm.elements.photo.files[0];
      const avatarData=file ? await resizePhoto(file) : profileForm.elements.remove.checked ? '' : avatar;
      const data=await request('/v2/profile/update',{name:profileForm.elements.name.value,avatarData},active);
      if(token===active) {
        renderProfile(data);
        profileStatus.textContent='Perfil salvo.';
      }
    } catch(error) { if(token===active) profileStatus.textContent=error.message; }
    finally { button.disabled=false; }
  };
  deviceView.hidden=true;
  if (localFile) {
    const message=document.createElement('p');
    message.textContent='Para testar o login, abra o site pela prévia local.';
    const link=document.createElement('a');
    link.href='http://127.0.0.1:4177/index.html#conta';
    link.textContent='Abrir a prévia local';
    root.append(message,link);
    return;
  }
  const account = window.PortStackDeviceAccount.mount(root, request, {
    deviceView,
    async onLogin(profile) {
      const data=await request('/v2/profile',{},profile.token);
      token=profile.token;
      savedToken(profile.canRemember ? token : null);
      renderProfile(data);
      deviceView.hidden=profileView.hidden=false;
      prompt.hidden=root.hidden=profilePrompt.hidden=true;
      signedIn.hidden=false;
      nav.href='#minha-conta';
      nav.setAttribute('aria-label','Minha conta');
      nav.title='Minha conta';
      if (location.hash==='#conta') location.hash='minha-conta';
    },
    onLogout() {
      token=null;
      savedToken(null);
      deviceView.hidden=signedIn.hidden=profileView.hidden=true;
      prompt.hidden=root.hidden=profilePrompt.hidden=false;
      nav.href='#conta';
      nav.setAttribute('aria-label','Entrar na conta');
      nav.title='Entrar na conta';
      location.hash='conta';
    }
  });
  const current = savedToken();
  if (/^[a-f0-9]{64}$/.test(current || '')) account.restorePrimary(current).catch(error => {
    if (error.status===401 || error.status===403) savedToken(null);
  });
})();
