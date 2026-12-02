(() => {
  'use strict';

  const keyName = 'portstack-device-key-v1';
  function installationKey() {
    let key = localStorage.getItem(keyName);
    if (!/^[a-f0-9]{64}$/.test(key || '')) {
      key = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(keyName, key);
    }
    return key;
  }

  function mount(root, api, { onLogin, onLogout, allowLink = false } = {}) {
    root.classList.add('device-account');
    root.innerHTML = `
      <form class="device-form">
        <label>Usuário<input name="username" autocomplete="username" required maxlength="24" pattern="[a-zA-Z0-9_]{3,24}"></label>
        <label>Senha<input name="password" type="password" autocomplete="current-password" required minlength="10" maxlength="128"></label>
        <label>Nome do dispositivo <small>(opcional)</small><input name="label" maxlength="48" placeholder="Ex.: meu notebook"></label>
        <details class="device-link" hidden><summary>Vincular uma biblioteca local</summary>
          <label>E-mail do perfil local<input name="localEmail" type="email" maxlength="254"></label>
          <label>PIN ou senha local<input name="localPin" type="password" maxlength="128"></label>
        </details>
        <div class="device-actions"><button type="submit">Entrar</button><button type="submit" value="register">Criar conta</button></div>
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
        <div class="device-actions"><button type="button" data-refresh>Atualizar</button>
          <button type="button" data-signout>Sair</button></div>
        <div data-requests></div><div data-devices></div>
      </section>
      <p class="device-status" role="status" aria-live="polite"></p>`;
    const form = root.querySelector('.device-form');
    const codeForm = root.querySelector('.device-code');
    const recovery = root.querySelector('.device-recovery');
    const list = root.querySelector('.device-list');
    const status = root.querySelector('.device-status');
    root.querySelector('.device-link').hidden = !allowLink;
    let session, pending, busy = false;
    let localProfile;

    function show(section) {
      for (const panel of [form, codeForm, recovery, list]) panel.hidden = panel !== section;
      status.textContent = '';
    }

    async function act(callback) {
      if (busy) return;
      busy = true;
      status.textContent = '';
      try { await callback(); }
      catch (error) {
        if (error.status === 401 && !list.hidden) await logout(false);
        status.textContent = error.message;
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
    }

    async function refresh() {
      const current = session;
      if (!current || list.hidden || !root.isConnected) return;
      const data = await api('/v2/devices', {}, current.token);
      if (session !== current) return;
      const requests = list.querySelector('[data-requests]');
      const devices = list.querySelector('[data-devices]');
      requests.replaceChildren();
      devices.replaceChildren();
      const change = (route, id) => async () => {
        await api('/v2/devices/'+route, {id}, current.token);
        if (id === data.current) await logout(false);
        else await refresh();
      };
      for (const entry of data.requests) {
        appendItem(requests, entry.label+' · Aguardando aprovação',
          new Date(entry.created_at).toLocaleString()+' · Chave '+entry.code+' · Válida até '+new Date(entry.expires_at).toLocaleTimeString(),
          [['Negar', change('deny', entry.id)]]);
      }
      for (const entry of data.devices) {
        const own = entry.id === data.current;
        const canRevoke = !entry.primary_device && (data.manager || own);
        appendItem(devices, entry.label+(entry.primary_device ? ' · Principal' : '')+(own ? ' · Atual' : ''),
          entry.platform+' · Último acesso '+new Date(entry.last_seen_at).toLocaleString(),
          canRevoke ? [[own ? 'Sair e esquecer dispositivo' : 'Remover acesso', change('revoke', entry.id)]] : []);
      }
    }

    async function accept(profile) {
      if (onLogin) await onLogin(profile, localProfile);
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
      recovery.querySelector('output').textContent = '';
      form.reset();
      codeForm.reset();
      show(form);
      onLogout?.();
    }

    form.onsubmit = event => {
      event.preventDefault();
      const fields = Object.fromEntries(new FormData(form));
      const route = event.submitter?.value === 'register' ? '/v2/register' : '/v2/login';
      if (fields.localEmail && !fields.localPin) {
        status.textContent = 'Informe o PIN ou a senha do perfil local.';
        return;
      }
      localProfile = fields.localEmail ? { email:fields.localEmail, pin:fields.localPin } : undefined;
      act(async () => {
        const result = await api(route, {username:fields.username, password:fields.password, label:fields.label, deviceKey:installationKey()});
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
    root.querySelector('[data-back]').onclick = () => { pending = null; codeForm.reset(); show(form); };
    root.querySelector('[data-continue]').onclick = () => act(async () => {
      const {recoveryCode, ...profile} = session;
      await accept(profile);
      recovery.querySelector('output').textContent = '';
    });
    root.querySelector('[data-refresh]').onclick = () => act(refresh);
    root.querySelector('[data-signout]').onclick = () => act(() => logout());
    setInterval(() => {
      if (!document.hidden && root.getClientRects().length && session && !list.hidden) act(refresh);
    }, 15000);
    return {
      async open() { if (session && !pending && recovery.hidden) { show(list); await act(refresh); } },
      async reset() { await logout(false); }
    };
  }

  window.PortStackDeviceAccount = { mount };
})();
