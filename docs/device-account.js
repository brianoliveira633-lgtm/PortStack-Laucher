(() => {
  'use strict';

  const keyName = 'portstack-device-key-v1';
  const savedName = 'portstack-personal-account-v1';
  const roles = { trusted:'Confiável', manager:'Pode gerenciar', assessor:'Assessor do dono' };
  const dateTime = value => new Date(value).toLocaleString('pt-BR');
  function formFactor() {
    return navigator.userAgentData?.mobile || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? 'mobile' : 'pc';
  }
  function deviceInfo(entry) {
    const channel = entry.platform==='web' ? 'Web' : 'App';
    const type = entry.platform==='android' || entry.form_factor==='mobile' ? 'Mobile' :
      entry.platform==='windows' || entry.form_factor==='pc' ? 'PC' : 'Tipo não informado';
    return [channel, type, entry.location_label || 'Local não informado'].join(' · ');
  }

  function installationKey() {
    let key = localStorage.getItem(keyName);
    if (!/^[a-f0-9]{64}$/.test(key || '')) {
      key = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(keyName, key);
    }
    return key;
  }

  function mount(root, api, { onLogin, onLogout, allowLink = false, deviceView = root } = {}) {
    root.classList.add('device-account');
    root.innerHTML = `
      <nav class="device-entry device-actions" aria-label="Acesso à conta">
        <button type="button" data-mode="login">Entrar</button>
        <button type="button" data-mode="register">Criar conta</button>
        <button type="button" data-mode="saved" data-saved hidden></button>
      </nav>
      <form class="device-form">
        <h2 data-auth-title>Entrar na conta</h2>
        <label><span data-identifier-label>E-mail ou nome de usuário</span><input name="username" autocomplete="username" required maxlength="254" autocapitalize="none" spellcheck="false"></label>
        <label data-register-email hidden>E-mail <small>(opcional)</small><input name="email" type="email" autocomplete="email" maxlength="254"></label>
        <label>Senha <small>(mínimo de 8 caracteres)</small><input name="password" type="password" autocomplete="current-password" required minlength="8" maxlength="128"></label>
        <label>Nome do dispositivo <small>(opcional)</small><input name="label" maxlength="48" placeholder="Ex.: meu notebook"></label>
        <label>Cidade ou região <small>(opcional)</small><input name="location" maxlength="80" placeholder="Ex.: Recife, PE"></label>
        <label class="device-remember"><input type="checkbox" name="remember"> Lembrar meu usuário neste dispositivo pessoal</label>
        <details class="device-link" hidden><summary>Vincular uma biblioteca local</summary>
          <label>E-mail do perfil local<input name="localEmail" type="email" maxlength="254"></label>
          <label>PIN ou senha local<input name="localPin" type="password" maxlength="128"></label>
        </details>
        <div class="device-actions"><button type="submit" data-submit>Entrar</button><button type="button" data-forget hidden>Esquecer conta salva</button></div>
      </form>
      <form class="device-code" hidden>
        <p>Abra <strong>Meus dispositivos</strong> em uma sessão autorizada. Se estiver entrando no site pela primeira vez, consulte o dispositivo principal.</p>
        <label>Código de acesso ou de recuperação<input name="code" autocomplete="one-time-code" autocapitalize="characters" required maxlength="32"></label>
        <div class="device-actions"><button type="submit">Autorizar acesso</button><button type="button" data-back>Voltar</button></div>
      </form>
      <section class="device-recovery" hidden>
        <h3>Guarde seu código de recuperação</h3>
        <p>Ele permite trocar o dispositivo principal e encerra os acessos anteriores.</p>
        <output></output>
        <button type="button" data-continue>Guardei o código</button>
      </section>
      <section class="device-list" hidden>
        <details data-email-settings hidden>
          <summary>E-mail de entrada</summary>
          <form data-email-form>
            <label>E-mail<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
            <label>Senha atual<input name="password" type="password" autocomplete="current-password" minlength="8" maxlength="128" required></label>
            <button type="submit">Salvar e-mail</button>
          </form>
        </details>
        <div class="device-actions"><button type="button" data-refresh>Atualizar</button>
          <button type="button" data-signout>Sair</button></div>
        <div data-requests></div><div data-devices></div>
      </section>
      <p class="device-status" role="status" aria-live="polite"></p>`;
    const form = root.querySelector('.device-form');
    const codeForm = root.querySelector('.device-code');
    const recovery = root.querySelector('.device-recovery');
    const list = root.querySelector('.device-list');
    const emailSettings = list.querySelector('[data-email-settings]');
    const emailForm = list.querySelector('[data-email-form]');
    const status = root.querySelector('.device-status');
    root.querySelector('.device-link').hidden = !allowLink;
    let session, pending, busy = false;
    const entry = root.querySelector('.device-entry');
    const savedButton = root.querySelector('[data-saved]');
    const forgetButton = root.querySelector('[data-forget]');
    const deviceStatus = deviceView===root ? status : status.cloneNode();
    if (deviceView!==root) {
      deviceView.classList.add('device-account');
      deviceView.append(list, deviceStatus);
    }
    let localProfile, remember=false, mode='login', saved='';
    try { saved=localStorage.getItem(savedName) || ''; } catch {}

    function changeMode(next, focus=true) {
      mode=next;
      form.reset();
      form.elements.username.readOnly=mode==='saved';
      form.elements.username.value=mode==='saved' ? saved : '';
      form.elements.username.maxLength=mode==='register' ? 24 : 254;
      if (mode==='register') form.elements.username.pattern='[a-zA-Z0-9_]{3,24}';
      else form.elements.username.removeAttribute('pattern');
      form.querySelector('[data-identifier-label]').textContent=mode==='login' ? 'E-mail ou nome de usuário' : 'Nome de usuário';
      form.querySelector('[data-register-email]').hidden=mode!=='register';
      form.elements.email.disabled=mode!=='register';
      form.elements.remember.checked=mode==='saved';
      form.elements.password.autocomplete=mode==='register' ? 'new-password' : 'current-password';
      form.querySelector('[data-auth-title]').textContent=mode==='register' ? 'Criar conta' : 'Entrar na conta';
      form.querySelector('[data-submit]').textContent=mode==='register' ? 'Criar conta' : 'Entrar';
      savedButton.hidden=!saved;
      savedButton.textContent=saved ? 'Conta salva · '+saved : '';
      forgetButton.hidden=mode!=='saved';
      for (const button of entry.querySelectorAll('[data-mode]')) button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
      show(form);
      if (focus) (mode==='saved' ? form.elements.password : form.elements.username).focus();
    }

    function show(section) {
      for (const panel of [form, codeForm, recovery, list]) panel.hidden = panel !== section;
      entry.hidden=section!==form;
      status.textContent = deviceStatus.textContent = '';
    }

    async function act(callback) {
      if (busy) return;
      busy = true;
      const feedback=list.hidden ? status : deviceStatus;
      feedback.textContent = '';
      try { await callback(); }
      catch (error) {
        if (error.status === 401 && !list.hidden) await logout(false);
        feedback.textContent = error.message;
      }
      finally { busy = false; }
    }

    function appendItem(container, title, description, actions) {
      const item = document.createElement('article');
      item.className = 'device-item';
      const heading = document.createElement('strong');
      heading.textContent = title;
      const note = document.createElement('p');
      note.textContent = description;
      item.append(heading, note);
      for (const [label, action] of actions) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.onclick = () => act(action);
        item.append(button);
      }
      container.append(item);
      return item;
    }

    async function refresh() {
      const current = session;
      if (!current || list.hidden || !root.isConnected) return;
      const data = await api('/v2/devices', {}, current.token);
      if (session !== current) return;
      emailSettings.hidden=!data.owner;
      if (!emailSettings.open) emailForm.elements.email.value=data.email || '';
      const requests = list.querySelector('[data-requests]');
      const devices = list.querySelector('[data-devices]');
      requests.replaceChildren();
      devices.replaceChildren();
      if (data.requests.length) {
        const heading=document.createElement('h3');
        heading.textContent='Pedidos de acesso';
        requests.append(heading);
      }
      const heading=document.createElement('h3');
      heading.textContent='Dispositivos autorizados';
      devices.append(heading);
      const change = (route, id) => async () => {
        await api('/v2/devices/'+route, {id}, current.token);
        if (id === data.current) await logout(false);
        else await refresh();
      };
      for (const entry of data.requests) {
        appendItem(requests, entry.label+' · Aguardando aprovação',
          deviceInfo(entry)+' · Pedido em '+dateTime(entry.created_at)+' · Chave '+entry.code+' · Válida até '+new Date(entry.expires_at).toLocaleTimeString(),
          [['Negar', change('deny', entry.id)]]);
      }
      for (const entry of data.devices) {
        const own = entry.id === data.current;
        const role = entry.access_role || 'trusted';
        const canRevoke = !entry.primary_device && (data.owner || role==='trusted' && (data.manager || own));
        const item = appendItem(devices, entry.label+' · '+(entry.primary_device ? 'Dono' : roles[role])+(own ? ' · Atual' : ''),
          deviceInfo(entry)+' · Autorizado em '+dateTime(entry.created_at)+' · Último acesso '+dateTime(entry.last_seen_at),
          canRevoke ? [[own ? 'Sair e esquecer dispositivo' : 'Remover acesso', change('revoke', entry.id)]] : []);
        if (data.owner && !entry.primary_device) {
          const label=document.createElement('label');
          label.textContent='Permissão';
          const select=document.createElement('select');
          for (const [value,name] of Object.entries(roles)) select.add(new Option(name,value,value===role,value===role));
          const save=document.createElement('button');
          save.type='button';
          save.textContent='Salvar permissão';
          save.onclick=()=>act(async()=>{
            await api('/v2/devices/role',{id:entry.id,role:select.value},current.token);
            await refresh();
          });
          label.append(select);
          item.append(label,save);
        }
      }
    }

    async function accept(profile) {
      if (onLogin) await onLogin(profile, localProfile);
      if (remember && profile.canRemember) {
        try { localStorage.setItem(savedName,profile.username); saved=profile.username; } catch {}
      }
      session = profile;
      pending = null;
      show(list);
      await refresh();
    }

    async function advance(result) {
      if (result.requestId) {
        pending = result.requestId;
        show(codeForm);
        codeForm.elements.code.focus();
      } else if (result.recoveryCode) {
        show(recovery);
        session = result;
        recovery.querySelector('output').textContent = result.recoveryCode;
      } else {
        await accept(result);
      }
    }

    async function logout(revoke = true) {
      if (revoke) await api('/v1/sign-out', {}, session.token);
      session = pending = localProfile = null;
      emailForm.reset();
      emailSettings.open=false;
      recovery.querySelector('output').textContent = '';
      form.reset();
      codeForm.reset();
      changeMode('login',false);
      onLogout?.();
    }

    form.onsubmit = event => {
      event.preventDefault();
      const fields = Object.fromEntries(new FormData(form));
      const route = mode==='register' ? '/v2/register' : '/v2/login';
      if (fields.localEmail && !fields.localPin) {
        status.textContent = 'Informe o PIN ou a senha do perfil local.';
        return;
      }
      localProfile = fields.localEmail ? { email:fields.localEmail, pin:fields.localPin } : undefined;
      remember=form.elements.remember.checked;
      act(async () => {
        const identity=mode==='register' ? {username:fields.username,email:fields.email} : {identifier:fields.username};
        const result = await api(route, {...identity, password:fields.password, label:fields.label, location:fields.location, formFactor:formFactor(), deviceKey:installationKey()});
        form.elements.password.value = form.elements.localPin.value = '';
        await advance(result);
      });
    };
    codeForm.onsubmit = event => {
      event.preventDefault();
      act(async () => {
        const result = await api('/v2/device-code', {requestId:pending, code:codeForm.elements.code.value, deviceKey:installationKey()});
        codeForm.reset();
        await advance(result);
      });
    };
    for (const button of entry.querySelectorAll('[data-mode]')) button.onclick=()=>changeMode(button.dataset.mode);
    forgetButton.onclick=()=>{
      try { localStorage.removeItem(savedName); } catch {}
      saved='';
      changeMode('login');
    };
    root.querySelector('[data-back]').onclick = () => { pending = null; codeForm.reset(); changeMode(mode); };
    root.querySelector('[data-continue]').onclick = () => act(async () => {
      const {recoveryCode, ...profile} = session;
      await accept(profile);
      recovery.querySelector('output').textContent = '';
    });
    list.querySelector('[data-refresh]').onclick = () => act(refresh);
    list.querySelector('[data-signout]').onclick = () => act(() => logout());
    emailForm.onsubmit=event=>{
      event.preventDefault();
      act(async()=>{
        const {email,password}=Object.fromEntries(new FormData(emailForm));
        try {
          await api('/v2/account/email',{email,password},session.token);
          emailSettings.open=false;
          await refresh();
          deviceStatus.textContent='E-mail de entrada salvo.';
        } catch(error) {
          if (error.status===401) deviceStatus.textContent=error.message;
          else throw error;
        } finally { emailForm.elements.password.value=''; }
      });
    };
    setInterval(() => {
      if (!document.hidden && list.getClientRects().length && !list.contains(document.activeElement) && session && !list.hidden) act(refresh);
    }, 15000);
    changeMode('login',false);
    return {
      async open() { if (session && !pending && recovery.hidden) { show(list); await act(refresh); } },
      async reset() { await logout(false); }
    };
  }

  window.PortStackDeviceAccount = { mount };
})();
