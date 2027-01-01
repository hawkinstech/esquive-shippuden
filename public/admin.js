(() => {
  const ADMIN_STORAGE = 'esquive_admin_code';
  const toggleBtn = document.getElementById('admin-toggle');
  const modal = document.getElementById('admin-modal');
  const closeBtn = document.getElementById('admin-modal-close');
  const form = document.getElementById('admin-form');
  const input = document.getElementById('admin-code-input');
  const errEl = document.getElementById('admin-error');
  const logoutBtn = document.getElementById('admin-logout-btn');

  window.adminState = {
    isAdmin: false,
    code: '',
    listeners: new Set(),
    apply(val, code = '') {
      this.isAdmin = !!val;
      if (val && code) {
        this.code = code;
        try { localStorage.setItem(ADMIN_STORAGE, code); } catch {}
      } else if (!val) {
        this.code = '';
        try { localStorage.removeItem(ADMIN_STORAGE); } catch {}
      }
      if (toggleBtn) {
        toggleBtn.textContent = this.isAdmin ? 'Admin actif' : 'Admin';
        toggleBtn.classList.toggle('is-active', this.isAdmin);
      }
      if (logoutBtn) logoutBtn.classList.toggle('hidden', !this.isAdmin);
      document.querySelectorAll('.admin-only').forEach((el) => {
        el.classList.toggle('hidden', !this.isAdmin);
      });
      this.listeners.forEach((fn) => fn(this.isAdmin));
    },
    onChange(fn) {
      this.listeners.add(fn);
    },
    sendAuthIfSaved(ws) {
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      const saved = this.code || (() => { try { return localStorage.getItem(ADMIN_STORAGE) || ''; } catch { return ''; } })();
      if (saved) {
        ws.send(JSON.stringify({ type: 'admin_auth', code: saved }));
      }
    },
    handleMessage(msg) {
      if (msg && msg.type === 'admin_status') {
        if (msg.isAdmin) {
          errEl?.classList.add('hidden');
          modal?.classList.add('hidden');
          this.apply(true, input?.value.trim() || this.code || (() => { try { return localStorage.getItem(ADMIN_STORAGE) || ''; } catch { return ''; } })());
          if (input) input.value = '';
        } else {
          this.apply(false);
          if (msg.error && errEl) {
            errEl.textContent = msg.error;
            errEl.classList.remove('hidden');
          }
        }
        return true;
      }
      return false;
    },
  };

  // Pour pouvoir envoyer admin_auth même depuis le Hub sans avoir encore créé de salon
  let sharedWs = null;
  function sendAdmin(payload) {
    if (window._activeGameSockets && window._activeGameSockets.length) {
      window._activeGameSockets.forEach((s) => {
        if (s && s.readyState === WebSocket.OPEN) s.send(JSON.stringify(payload));
      });
      return;
    }
    if (sharedWs && sharedWs.readyState === WebSocket.OPEN) {
      sharedWs.send(JSON.stringify(payload));
      return;
    }
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    sharedWs = new WebSocket(`${proto}://${location.host}`);
    sharedWs.onopen = () => sharedWs.send(JSON.stringify(payload));
    sharedWs.onmessage = (e) => {
      try {
        window.adminState.handleMessage(JSON.parse(e.data));
      } catch {}
    };
  }

  window._activeGameSockets = window._activeGameSockets || [];
  window.registerGameSocket = function registerGameSocket(sock) {
    if (!sock) return;
    if (!window._activeGameSockets.includes(sock)) {
      window._activeGameSockets.push(sock);
    }
    sock.addEventListener('open', () => window.adminState.sendAuthIfSaved(sock));
    sock.addEventListener('close', () => {
      window._activeGameSockets = window._activeGameSockets.filter((s) => s !== sock);
    });
  };

  toggleBtn?.addEventListener('click', () => {
    errEl?.classList.add('hidden');
    modal?.classList.remove('hidden');
    input?.focus();
  });

  closeBtn?.addEventListener('click', () => modal?.classList.add('hidden'));
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = input.value.trim();
    if (!code) return;
    sendAdmin({ type: 'admin_auth', code });
  });

  logoutBtn?.addEventListener('click', () => {
    sendAdmin({ type: 'admin_logout' });
    modal?.classList.add('hidden');
  });

  // Restaure l'état visuel si le code est déjà enregistré
  try {
    const saved = localStorage.getItem(ADMIN_STORAGE);
    if (saved) {
      window.adminState.apply(true, saved);
    }
  } catch {}
})();
