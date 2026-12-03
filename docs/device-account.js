(() => {
  'use strict';

  const keyName = 'portstack-device-key-v1';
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

  async function detectDevice() {
    if (window.GitLauncherDesktop?.deviceLabel) {
      try { return await window.GitLauncherDesktop.deviceLabel(); } catch {}
    }
    const ua=navigator.userAgent;
    const hints=navigator.userAgentData;
    let values;
    try { values=await hints?.getHighEntropyValues?.(['platformVersion','model']); } catch {}
    if (/Android/i.test(ua) || hints?.platform==='Android') return values?.model ? 'Android · '+values.model : 'Celular Android';
    if (/iPhone/i.test(ua)) return 'iPhone';
    if (/iPad/i.test(ua)) return 'iPad';
    if (/Windows/i.test(ua) || hints?.platform==='Windows') {
      const major=Number(values?.platformVersion?.split('.')[0]);
      return major>=13 ? 'PC Windows 11' : major>=1 && major<=10 ? 'PC Windows 10' : 'PC Windows';
    }
    if (/Macintosh/i.test(ua)) return 'Mac';
    if (/Linux/i.test(ua)) return 'PC Linux';
    return '';
  }

  function installationKey() {
    let key = localStorage.getItem(keyName);
    if (!/^[a-f0-9]{64}$/.test(key || '')) {
      key = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(keyName, key);
    }
    return key;
  }

  function mount(root, api, { onLogin, onLogout, fixedEntry = false, deviceView = root } = {}) {
    root.classList.add('device-account');
    root.innerHTML = `
      <nav class="device-entry device-actions" aria-label="Acesso à conta">
        <button type="button" data-mode="login">Entrar</button>
        <button type="button" data-mode="register">Criar conta</button>
        <button type="button" data-mode="key">Usar chave de acesso</button>
      </nav>
      <form class="device-form">
        <h2 data-auth-title>Entrar na conta</h2>
        <label><span data-identifier-label>E-mail ou nome de usuário</span><input name="username" autocomplete="username" required maxlength="254" autocapitalize="none" spellcheck="false"></label>
        <label data-register-email hidden>E-mail <small>(opcional)</small><input name="email" type="email" autocomplete="email" maxlength="254"></label>
        <label data-password>Senha <small>(mínimo de 8 caracteres)</small><input name="password" type="password" autocomplete="current-password" required minlength="8" maxlength="128"></label>
        <label data-entry-key hidden>Chave de entrada<input name="accessCode" autocomplete="one-time-code" autocapitalize="characters" maxlength="32"></label>
        <div class="device-actions"><button type="submit" data-submit>Entrar</button></div>
        <label data-device-name>Dispositivo<input name="label" maxlength="48" placeholder="Ex.: meu notebook"></label>
      </form>
      <form class="device-code" hidden>
        <p>Abra <strong>Meus dispositivos</strong> em uma sessão autorizada. Se estiver entrando no site pela primeira vez, consulte o dispositivo principal.</p>
        <label>Chave de acesso ou recuperação<input name="code" autocomplete="one-time-code" autocapitalize="characters" required maxlength="32"></label>
        <div class="device-actions"><button type="submit">Autorizar acesso</button><button type="button" data-back>Voltar</button></div>
      </form>
      <section class="device-recovery" hidden>
        <h3>Guarde seu código de recuperação</h3>
        <p>Ele permite trocar o dispositivo principal e encerra os acessos anteriores.</p>
        <output></output>
        <button type="button" data-continue>Guardei o código</button>
      </section>
      <section class="device-list" hidden>
        <details data-access-settings hidden>
          <summary>Gerar chave de entrada</summary>
          <p>Use seu e-mail e esta chave para entrar em outro aparelho. Ela vale por cinco minutos e só pode ser usada uma vez.</p>
          <form data-access-form>
            <label data-access-email hidden>E-mail para usar com a chave<input name="email" type="email" maxlength="254"></label>
            <label>Senha atual<input name="password" type="password" autocomplete="current-password" minlength="8" maxlength="128" required></label>
            <button type="submit">Gerar chave de entrada</button>
          </form>
          <output data-access-output></output>
        </details>
        <details data-key-settings hidden>
          <summary>Gerar chave de recuperação</summary>
          <p>A chave e a senha atual permitem recuperar a conta em outro aparelho. Gerar uma chave invalida a anterior.</p>
          <form data-key-form>
            <label>Senha atual<input name="password" type="password" autocomplete="current-password" minlength="8" maxlength="128" required></label>
            <button type="submit">Gerar chave</button>
          </form>
          <output data-new-key></output>
        </details>
        <details data-transfer-settings hidden>
          <summary>Transferir dispositivo principal</summary>
          <p>O novo aparelho principal poderá gerar uma chave de recuperação.</p>
          <form data-transfer-form>
            <label>Dispositivo confiável<select name="id" required></select></label>
            <label>Senha atual<input name="password" type="password" autocomplete="current-password" minlength="8" maxlength="128" required></label>
            <button type="submit">Transferir posse</button>
          </form>
        </details>
        <div class="device-actions"><button type="button" data-refresh>Atualizar</button>
          <button type="button" data-signout>Sair</button></div>
        <div data-requests></div><div data-devices></div><div data-blocked></div>
      </section>
      <p class="device-status" role="status" aria-live="polite"></p>`;
    const form = root.querySelector('.device-form');
    const codeForm = root.querySelector('.device-code');
    const recovery = root.querySelector('.device-recovery');
    const list = root.querySelector('.device-list');
    const keySettings=list.querySelector('[data-key-settings]');
    const transferSettings=list.querySelector('[data-transfer-settings]');
    const keyForm=list.querySelector('[data-key-form]');
    const transferForm=list.querySelector('[data-transfer-form]');
    const keyOutput=list.querySelector('[data-new-key]');
    const status = root.querySelector('.device-status');
    let session, pending, busy = false;
    const entry = root.querySelector('.device-entry');
    const deviceStatus = deviceView===root ? status : status.cloneNode();
    if (deviceView!==root) {
      deviceView.classList.add('device-account');
      deviceView.append(list, deviceStatus);
    }
    const accessSettings=list.querySelector('[data-access-settings]');
    const accessForm=list.querySelector('[data-access-form]');
    const accessEmail=list.querySelector('[data-access-email]');
    const accessOutput=list.querySelector('[data-access-output]');
    let mode='login', detectedLabel='';
    detectDevice().then(label=>{
      detectedLabel=label.slice(0,48);
      if (detectedLabel && !form.elements.label.value) form.elements.label.value=detectedLabel;
    }).catch(()=>{});

    function changeMode(next, focus=true) {
      mode=next;
      form.reset();
      const signup=mode==='register', withKey=mode==='key';
      form.elements.username.type=withKey ? 'email' : 'text';
      form.elements.username.maxLength=signup ? 24 : 254;
      if (signup) form.elements.username.pattern='[a-zA-Z0-9_]{3,24}';
      else form.elements.username.removeAttribute('pattern');
      form.querySelector('[data-identifier-label]').textContent=signup ? 'Nome de usuário' : withKey ? 'E-mail' : 'E-mail ou nome de usuário';
      form.querySelector('[data-register-email]').hidden=!signup;
      form.elements.email.disabled=!signup;
      form.querySelector('[data-password]').hidden=withKey;
      form.elements.password.disabled=withKey;
      form.querySelector('[data-entry-key]').hidden=!withKey;
      form.elements.accessCode.disabled=!withKey;
      form.elements.accessCode.required=withKey;
      form.querySelector('[data-device-name]').hidden=withKey;
      form.elements.label.value=detectedLabel;
      form.elements.password.autocomplete=signup ? 'new-password' : 'current-password';
      form.querySelector('[data-auth-title]').textContent=signup ? 'Criar conta' : withKey ? 'Entrar com chave de acesso' : 'Entrar na conta';
      form.querySelector('[data-submit]').textContent=signup ? 'Criar conta' : 'Entrar';
      for (const button of entry.querySelectorAll('[data-mode]')) {
        button.hidden=fixedEntry && (signup || button.dataset.mode==='register' || button.dataset.mode===mode);
        button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
      }
      show(form);
      if (focus) form.elements.username.focus();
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
      accessSettings.hidden=!data.owner;
      accessEmail.hidden=Boolean(data.email) || Boolean(accessOutput.textContent);
      accessForm.elements.email.disabled=accessEmail.hidden;
      accessForm.elements.email.required=!accessEmail.hidden;
      if (!data.owner) { accessSettings.open=false; accessOutput.textContent=''; }
      keySettings.hidden=!data.owner;
      if (!data.owner) {
        keySettings.open=false;
        keyOutput.textContent='';
      }
      const eligible=data.devices.filter(item=>!item.primary_device && !item.blocked_at);
      const candidates=transferForm.elements.id;
      const selected=candidates.value;
      candidates.replaceChildren(...eligible.map(item=>new Option(item.label,item.id)));
      if (eligible.some(item=>item.id===selected)) candidates.value=selected;
      transferSettings.hidden=!data.owner || !eligible.length;
      const requests = list.querySelector('[data-requests]');
      const devices = list.querySelector('[data-devices]');
      requests.replaceChildren();
      devices.replaceChildren();
      const blocked=list.querySelector('[data-blocked]');
      blocked.replaceChildren();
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
        const canManage = !entry.primary_device && (data.owner || role==='trusted' && data.manager);
        if (entry.blocked_at) {
          if (!blocked.childElementCount) {
            const title=document.createElement('h3');
            title.textContent='Bloqueados';
            blocked.append(title);
          }
          appendItem(blocked,entry.label,deviceInfo(entry)+' · Bloqueado em '+dateTime(entry.blocked_at),
            canManage ? [['Desbloquear',change('unblock',entry.id)]] : []);
          continue;
        }
        const actions=[];
        if (own || canManage) actions.push(['Desconectar a conta',change('disconnect',entry.id)]);
        if (canManage && !own) actions.push(['Bloquear',change('block',entry.id)]);
        const item = appendItem(devices, entry.label+' · '+(entry.primary_device ? 'Dono' : roles[role])+(own ? ' · Atual' : ''),
          deviceInfo(entry)+' · Autorizado em '+dateTime(entry.created_at)+' · Último acesso '+dateTime(entry.last_seen_at),
          actions);
        if (data.owner && !entry.primary_device) {
          const menu=document.createElement('details');
          menu.className='device-permissions';
          const summary=document.createElement('summary');
          summary.textContent='⋯';
          summary.setAttribute('aria-label','Permissões de '+entry.label);
          menu.append(summary);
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
          menu.append(label,save);
          item.append(menu);
        }
      }
    }

    async function accept(profile) {
      if (onLogin) await onLogin(profile);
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

    async function submitAccessKey(code) {
      const result=await api('/v2/device-code',{requestId:pending,code,deviceKey:installationKey()});
      codeForm.reset();
      await advance(result);
    }

    async function logout(revoke = true) {
      if (revoke) await api('/v1/sign-out', {}, session.token);
      session = pending = null;
      accessForm.reset();
      accessSettings.open=false;
      accessOutput.textContent='';
      keyForm.reset();
      transferForm.reset();
      keyOutput.textContent='';
      keySettings.open=transferSettings.open=false;
      recovery.querySelector('output').textContent = '';
      form.reset();
      codeForm.reset();
      changeMode('login',false);
      onLogout?.();
    }

    form.onsubmit = event => {
      event.preventDefault();
      const fields = Object.fromEntries(new FormData(form));
      act(async () => {
        const device={label:fields.label || detectedLabel,formFactor:formFactor(),deviceKey:installationKey()};
        const result=mode==='key'
          ? await api('/v2/key-login',{email:fields.username,code:fields.accessCode,...device})
          : mode==='register'
          ? await api('/v2/register',{username:fields.username,email:fields.email,password:fields.password,...device})
          : await api('/v2/login',{identifier:fields.username,password:fields.password,...device});
        form.elements.password.value=form.elements.accessCode.value='';
        await advance(result);
      });
    };
    codeForm.onsubmit = event => {
      event.preventDefault();
      act(() => submitAccessKey(codeForm.elements.code.value.trim()));
    };
    for (const button of entry.querySelectorAll('[data-mode]')) button.onclick=()=>changeMode(button.dataset.mode);
    root.querySelector('[data-back]').onclick = () => { pending = null; codeForm.reset(); changeMode(mode); };
    root.querySelector('[data-continue]').onclick = () => act(async () => {
      const {recoveryCode, ...profile} = session;
      await accept(profile);
      recovery.querySelector('output').textContent = '';
    });
    list.querySelector('[data-refresh]').onclick = () => act(refresh);
    list.querySelector('[data-signout]').onclick = () => act(() => logout());
    function submitSecurity(form,route,acceptResult) {
      form.onsubmit=event=>{
        event.preventDefault();
        act(async()=>{
          try {
            const fields=Object.fromEntries(new FormData(form));
            const result=await api(route,fields,session.token);
            await acceptResult(result);
          } catch(error) { deviceStatus.textContent=error.message; }
          finally { form.elements.password.value=''; }
        });
      };
    }
    submitSecurity(accessForm,'/v2/devices/access-key',result=>{
      accessOutput.textContent=result.accessKey;
      accessEmail.hidden=true;
      accessForm.elements.email.disabled=true;
      accessForm.elements.email.required=false;
      deviceStatus.textContent='Copie a chave antes de fechar o painel.';
    });
    accessSettings.addEventListener('toggle',()=>{ if (!accessSettings.open) accessOutput.textContent=''; });
    submitSecurity(keyForm,'/v2/devices/recovery-key',result=>{
      keyOutput.textContent=result.recoveryCode;
      deviceStatus.textContent='Guarde esta chave antes de fechar o painel.';
    });
    keySettings.addEventListener('toggle',()=>{ if (!keySettings.open) keyOutput.textContent=''; });
    submitSecurity(transferForm,'/v2/devices/transfer',async()=>{
      transferSettings.open=false;
      await refresh();
      deviceStatus.textContent='Posse transferida. O aparelho escolhido já pode gerar uma nova chave.';
    });
    setInterval(() => {
      if (!document.hidden && list.getClientRects().length && !list.contains(document.activeElement) && session && !list.hidden) act(refresh);
    }, 15000);
    changeMode('login',false);
    return {
      begin(mode='login') { pending=null; codeForm.reset(); changeMode(mode); },
      async restorePrimary(token) {
        const data = await api('/v2/devices',{},token);
        if (!data.owner) throw Object.assign(new Error('Sessão principal encerrada.'), {status:403});
        await accept({token,canRemember:true});
      },
      async open() { if (session && !pending && recovery.hidden) { show(list); await act(refresh); } },
      async reset() { await logout(false); }
    };
  }

  window.PortStackDeviceAccount = { mount };
})();
