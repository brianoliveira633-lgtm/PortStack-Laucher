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

  function mount(root, api, { onLogin, onLogout, onPinEnabled, fixedEntry = false, deviceView = root } = {}) {
    root.classList.add('device-account');
    root.innerHTML = `
      <nav class="device-entry device-actions" aria-label="Acesso à conta">
        <button type="button" data-mode="login">Entrar</button>
        <button type="button" data-mode="register">Criar conta</button>
        <button type="button" data-mode="key">Usar chave de acesso</button>
        <button type="button" data-mode="recover">Recuperar conta</button>
      </nav>
      <form class="device-form">
        <h2 data-auth-title>Entrar na conta</h2>
        <label data-identifier><span data-identifier-label>E-mail ou nome de usuário</span><input name="username" autocomplete="username" required maxlength="254" autocapitalize="none" spellcheck="false"></label>
        <label data-register-email hidden>E-mail <small>(opcional)</small><input name="email" type="email" autocomplete="email" maxlength="254"></label>
        <label data-password>Senha <small>(mínimo de 8 caracteres)</small><input name="password" type="password" autocomplete="current-password" required minlength="8" maxlength="128"></label>
        <label data-entry-key hidden><span data-key-label>Chave de acesso ou de dispositivos</span><input name="accessCode" autocomplete="one-time-code" autocapitalize="characters" minlength="32" maxlength="36"></label>
        <div class="device-actions"><button type="submit" data-submit>Entrar</button></div>
        <label data-device-name>Dispositivo<input name="label" maxlength="48" placeholder="Ex.: meu notebook"></label>
      </form>
      <form class="device-pin-reset" hidden>
        <h2>Crie um novo PIN</h2>
        <p data-recovery-name></p>
        <label>Novo PIN<input name="pin" type="password" autocomplete="new-password" inputmode="numeric" pattern="[0-9]{8,32}" minlength="8" maxlength="32" required></label>
        <label>Confirme o PIN<input name="confirmPin" type="password" autocomplete="new-password" inputmode="numeric" pattern="[0-9]{8,32}" minlength="8" maxlength="32" required></label>
        <div class="device-actions"><button type="submit">Redefinir PIN</button><button type="button" data-reset-back>Voltar</button></div>
      </form>
      <section class="device-recovery" hidden>
        <h3>Guarde seu código de recuperação</h3>
        <p>Guarde a chave em lugar seguro. Quem tiver essa chave pode assumir a conta. Para compartilhar o acesso, gere uma chave de entrada em Meus dispositivos.</p>
        <output></output>
        <button type="button" data-continue>Guardei o código</button>
      </section>
      <section class="device-list" hidden>
        <details data-pin-settings hidden>
          <summary>Configurar PIN neste aparelho</summary>
          <p>Use o PIN para entrar pelo atalho da conta salva. Ele funciona somente neste aparelho.</p>
          <form data-pin-form>
            <label>Senha atual<input name="password" type="password" autocomplete="current-password" minlength="8" maxlength="128" required></label>
            <label>PIN de 8 a 32 dígitos<input name="pin" type="password" autocomplete="new-password" inputmode="numeric" pattern="[0-9]{8,32}" minlength="8" maxlength="32" required></label>
            <button type="submit">Salvar PIN</button>
          </form>
        </details>
        <details data-access-settings hidden>
          <summary>Gerar chave de entrada</summary>
          <p>Use apenas esta chave para entrar em outro aparelho. Ela vale por cinco minutos e só pode ser usada uma vez.</p>
          <form data-access-form>
            <label>Senha atual<input name="password" type="password" autocomplete="current-password" minlength="8" maxlength="128" required></label>
            <button type="submit">Gerar chave de entrada</button>
          </form>
          <output data-access-output></output>
        </details>
        <details data-key-settings hidden>
          <summary>Gerar chave de recuperação</summary>
          <p>A chave permite recuperar a conta em outro aparelho e redefinir o PIN. Gerar uma chave invalida a anterior.</p>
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
    const recovery = root.querySelector('.device-recovery');
    const pinReset = root.querySelector('.device-pin-reset');
    const list = root.querySelector('.device-list');
    const pinSettings=list.querySelector('[data-pin-settings]');
    const pinForm=list.querySelector('[data-pin-form]');
    const keySettings=list.querySelector('[data-key-settings]');
    const transferSettings=list.querySelector('[data-transfer-settings]');
    const keyForm=list.querySelector('[data-key-form]');
    const transferForm=list.querySelector('[data-transfer-form]');
    const keyOutput=list.querySelector('[data-new-key]');
    const status = root.querySelector('.device-status');
    let session, recoveryTicket, busy = false;
    const entry = root.querySelector('.device-entry');
    const deviceStatus = deviceView===root ? status : status.cloneNode();
    if (deviceView!==root) {
      deviceView.classList.add('device-account');
      deviceView.append(list, deviceStatus);
    }
    const accessSettings=list.querySelector('[data-access-settings]');
    const accessForm=list.querySelector('[data-access-form]');
    const accessOutput=list.querySelector('[data-access-output]');
    let mode='login', detectedLabel='';
    detectDevice().then(label=>{
      detectedLabel=label.slice(0,48);
      if (detectedLabel && !form.elements.label.value) form.elements.label.value=detectedLabel;
    }).catch(()=>{});

    function changeMode(next, focus=true, identifier='') {
      mode=next;
      recoveryTicket=null;
      form.reset();
      pinReset.reset();
      const signup=mode==='register', withKey=mode==='key' || mode==='recover', withPin=mode==='pin';
      const user=form.elements.username;
      user.value=identifier;
      user.readOnly=withPin;
      user.disabled=withKey;
      form.querySelector('[data-identifier]').hidden=user.disabled;
      user.maxLength=signup ? 24 : 254;
      if (signup) user.pattern='[a-zA-Z0-9_]{3,24}';
      else user.removeAttribute('pattern');
      form.querySelector('[data-identifier-label]').textContent=signup ? 'Nome de usuário' : 'E-mail ou nome de usuário';
      form.querySelector('[data-register-email]').hidden=!signup;
      form.elements.email.disabled=!signup;
      const password=form.elements.password;
      form.querySelector('[data-password]').hidden=withKey;
      form.querySelector('[data-password]').firstChild.textContent=withPin ? 'PIN ' : 'Senha ';
      password.disabled=withKey;
      password.inputMode=withPin ? 'numeric' : 'text';
      password.maxLength=withPin ? 32 : 128;
      if(withPin) password.pattern='[0-9]{8,32}';
      else password.removeAttribute('pattern');
      form.querySelector('[data-entry-key]').hidden=!withKey;
      form.querySelector('[data-key-label]').textContent=mode==='recover' ? 'Chave de recuperação' : 'Chave de acesso ou de dispositivos';
      form.elements.accessCode.disabled=!withKey;
      form.elements.accessCode.required=withKey;
      form.querySelector('[data-device-name]').hidden=withKey || withPin;
      form.elements.label.value=detectedLabel;
      password.autocomplete=signup ? 'new-password' : 'current-password';
      const titles={register:'Criar conta',key:'Entrar com chave de acesso',recover:'Recuperar conta',pin:'Entrar com PIN'};
      form.querySelector('[data-auth-title]').textContent=titles[mode] || 'Entrar na conta';
      form.querySelector('[data-submit]').textContent=signup ? 'Criar conta' : mode==='recover' ? 'Verificar chave' : 'Entrar';
      for (const button of entry.querySelectorAll('[data-mode]')) {
        button.hidden=fixedEntry && (signup || button.dataset.mode==='register' || button.dataset.mode===mode);
        button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
      }
      show(form);
      if (focus) (withKey ? form.elements.accessCode : withPin || identifier ? password : user).focus();
    }

    function show(section) {
      for (const panel of [form, recovery, pinReset, list]) panel.hidden = panel !== section;
      entry.hidden=section!==form;
      status.textContent = deviceStatus.textContent = '';
    }

    function device(label=detectedLabel) {
      return {label, formFactor:formFactor(), deviceKey:installationKey()};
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
      accessSettings.hidden=!data.canCreateAccessKey;
      pinSettings.hidden=!fixedEntry;
      if (!data.canCreateAccessKey) { accessSettings.open=false; accessOutput.textContent=''; }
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
      show(list);
      await refresh();
    }

    async function advance(result) {
      if (result.recoveryCode) {
        show(recovery);
        session = result;
        recovery.querySelector('output').textContent = result.recoveryCode;
      } else {
        await accept(result);
      }
    }

    async function logout(revoke = true) {
      if (revoke) await api('/v1/sign-out', {}, session.token);
      session = recoveryTicket = null;
      pinForm.reset();
      pinSettings.open=false;
      accessForm.reset();
      accessSettings.open=false;
      accessOutput.textContent='';
      keyForm.reset();
      transferForm.reset();
      keyOutput.textContent='';
      keySettings.open=transferSettings.open=false;
      recovery.querySelector('output').textContent = '';
      form.reset();
      changeMode('login',false);
      onLogout?.();
    }

    form.onsubmit = event => {
      event.preventDefault();
      const fields = Object.fromEntries(new FormData(form));
      act(async () => {
        try {
          const details=device(fields.label || detectedLabel);
          const identifier=fields.username;
          if(mode==='recover') {
            const result=await api('/v2/recovery/start',{code:fields.accessCode,...details});
            recoveryTicket=result.ticket;
            pinReset.querySelector('[data-recovery-name]').textContent='Conta: '+result.name+' (@'+result.username+')';
            show(pinReset);
            pinReset.elements.pin.focus();
            return;
          }
          const result=mode==='pin'
            ? await api('/v2/pin-login',{identifier,pin:fields.password,...details})
            : mode==='key'
            ? await api('/v2/key-login',{code:fields.accessCode,...details})
            : mode==='register'
            ? await api('/v2/register',{username:identifier,email:fields.email,password:fields.password,...details})
            : await api('/v2/login',{identifier,password:fields.password,...details});
          await advance(result);
        } finally {
          form.elements.password.value=form.elements.accessCode.value='';
        }
      });
    };
    pinReset.onsubmit=event=>{
      event.preventDefault();
      act(async()=>{
        const fields=pinReset.elements;
        try {
          if(fields.pin.value!==fields.confirmPin.value) throw new Error('Os PINs precisam ser iguais.');
          const result=await api('/v2/recovery/finish',{ticket:recoveryTicket,pin:fields.pin.value,...device()});
          recoveryTicket=null;
          await advance(result);
        } finally { pinReset.reset(); }
      });
    };
    root.querySelector('[data-reset-back]').onclick=()=>changeMode('recover');
    for (const button of entry.querySelectorAll('[data-mode]')) button.onclick=()=>changeMode(button.dataset.mode);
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
          finally { form.elements.password.value=''; if(form.elements.pin) form.elements.pin.value=''; }
        });
      };
    }
    submitSecurity(accessForm,'/v2/devices/access-key',result=>{
      accessOutput.textContent=result.accessKey;
      deviceStatus.textContent='Copie a chave antes de fechar o painel.';
    });
    submitSecurity(pinForm,'/v2/devices/save-pin',()=>{
      session.pinEnabled=true;
      onPinEnabled?.(session);
      deviceStatus.textContent='PIN salvo neste aparelho.';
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
    return { deviceKey:installationKey, resume:accept };
  }

  window.PortStackDeviceAccount = { mount };
})();
