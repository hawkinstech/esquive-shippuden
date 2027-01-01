/* 12 avatars vectoriels originaux et libres de droit (SVG inline, zéro dépendance externe) */
(() => {
  const STORAGE_KEY = 'esquive_avatar';

  const AVATARS = [
    {
      id: 'kitsune',
      label: 'Kitsune',
      bg: '#1c2a26',
      svg: '<svg viewBox="0 0 40 40" fill="none"><path d="M9 12L14 21H26L31 12L29 27L20 33L11 27L9 12Z" fill="#f3f4f6"/><path d="M10.5 14L14 20H11.5L10.5 14ZM29.5 14L26 20H28.5L29.5 14Z" fill="#34d399"/><circle cx="16" cy="24" r="1.5" fill="#111214"/><circle cx="24" cy="24" r="1.5" fill="#111214"/><path d="M18 28L20 30L22 28" stroke="#34d399" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    },
    {
      id: 'ninja',
      label: 'Ninja',
      bg: '#1e222b',
      svg: '<svg viewBox="0 0 40 40" fill="none"><circle cx="20" cy="20" r="11" fill="#2f3542"/><rect x="9" y="15" width="22" height="7" rx="3" fill="#111214"/><rect x="11" y="13" width="18" height="3.2" rx="1.6" fill="#34d399"/><circle cx="16" cy="18.5" r="1.5" fill="#f3f4f6"/><circle cx="24" cy="18.5" r="1.5" fill="#f3f4f6"/></svg>',
    },
    {
      id: 'shuriken',
      label: 'Shuriken',
      bg: '#231f2e',
      svg: '<svg viewBox="0 0 40 40" fill="none"><path d="M20 6L23.5 16.5L34 20L23.5 23.5L20 34L16.5 23.5L6 20L16.5 16.5L20 6Z" fill="#a78bfa"/><circle cx="20" cy="20" r="3.6" fill="#111214"/><circle cx="20" cy="20" r="1.5" fill="#f3f4f6"/></svg>',
    },
    {
      id: 'katana',
      label: 'Katana',
      bg: '#1c2329',
      svg: '<svg viewBox="0 0 40 40" fill="none"><path d="M10 30L29 11" stroke="#e5e7eb" stroke-width="3.2" stroke-linecap="round"/><path d="M14 22L18 26" stroke="#f5b942" stroke-width="3" stroke-linecap="round"/><path d="M10 30L14 26" stroke="#34d399" stroke-width="3.6" stroke-linecap="round"/></svg>',
    },
    {
      id: 'ramen',
      label: 'Ramen',
      bg: '#2d2316',
      svg: '<svg viewBox="0 0 40 40" fill="none"><path d="M9 20H31C30.5 27 25.8 31 20 31C14.2 31 9.5 27 9 20Z" fill="#f5b942"/><path d="M11 20C12 16 28 16 29 20" fill="#fef3c7"/><path d="M15 16C15 13 17 13 17 10M21 16C21 13 23 13 23 10" stroke="#e5e7eb" stroke-width="1.6" stroke-linecap="round"/><path d="M23 14L32 9" stroke="#f8fafc" stroke-width="2" stroke-linecap="round"/></svg>',
    },
    {
      id: 'onigiri',
      label: 'Onigiri',
      bg: '#1f2629',
      svg: '<svg viewBox="0 0 40 40" fill="none"><path d="M20 9L32 29H8L20 9Z" fill="#f3f4f6" stroke="#e5e7eb" stroke-width="2" stroke-linejoin="round"/><rect x="14" y="23" width="12" height="7" rx="1.5" fill="#181a1f"/><circle cx="17" cy="19" r="1.3" fill="#111214"/><circle cx="23" cy="19" r="1.3" fill="#111214"/></svg>',
    },
    {
      id: 'flame',
      label: 'Flamme',
      bg: '#2e1d1c',
      svg: '<svg viewBox="0 0 40 40" fill="none"><path d="M20 7C20 7 29 14 29 22.5C29 27.7 25 32 20 32C15 32 11 27.7 11 22.5C11 18.8 13.4 15.5 15.5 13.5C15.5 16.5 17 18 17 18C17 14 18.5 10 20 7Z" fill="#f87171"/><path d="M20 17C20 17 24.5 20.5 24.5 24.5C24.5 27.2 22.5 29.5 20 29.5C17.5 29.5 15.5 27.2 15.5 24.5C15.5 21.5 20 17 20 17Z" fill="#f5b942"/></svg>',
    },
    {
      id: 'bolt',
      label: 'Foudre',
      bg: '#2b2615',
      svg: '<svg viewBox="0 0 40 40" fill="none"><path d="M22.5 6L10 22H19.5L17.5 34L30 18H20.5L22.5 6Z" fill="#f5b942"/></svg>',
    },
    {
      id: 'moon',
      label: 'Lune',
      bg: '#1c1d2e',
      svg: '<svg viewBox="0 0 40 40" fill="none"><path d="M25.5 8.5A12 12 0 1 0 31.5 26A9.5 9.5 0 1 1 25.5 8.5Z" fill="#c4b5fd"/><circle cx="27" cy="13" r="1.5" fill="#f3f4f6"/></svg>',
    },
    {
      id: 'ghost',
      label: 'Esprit',
      bg: '#20222b',
      svg: '<svg viewBox="0 0 40 40" fill="none"><path d="M11 21C11 14 15 9 20 9C25 9 29 14 29 21V31L25.5 28L22 31L20 28.5L18 31L14.5 28L11 31V21Z" fill="#e5e7eb"/><circle cx="16.5" cy="19.5" r="2" fill="#111214"/><circle cx="23.5" cy="19.5" r="2" fill="#111214"/></svg>',
    },
    {
      id: 'star',
      label: 'Étoile',
      bg: '#1e2730',
      svg: '<svg viewBox="0 0 40 40" fill="none"><path d="M20 7L23.8 15.1L32.7 16.2L26.2 22.3L27.9 31.1L20 26.8L12.1 31.1L13.8 22.3L7.3 16.2L16.2 15.1L20 7Z" fill="#38bdf8"/></svg>',
    },
    {
      id: 'heart',
      label: 'Cœur',
      bg: '#2e1e29',
      svg: '<svg viewBox="0 0 40 40" fill="none"><path d="M20 31L9.8 21C6.8 18 6.8 13.1 9.8 10.2C12.7 7.3 17.3 7.5 20 10.8C22.7 7.5 27.3 7.3 30.2 10.2C33.2 13.1 33.2 18 30.2 21L20 31Z" fill="#fb7185"/></svg>',
    },
  ];

  const byId = new Map(AVATARS.map((a) => [a.id, a]));

  function getSavedAvatar() {
    try {
      const id = localStorage.getItem(STORAGE_KEY);
      if (id && byId.has(id)) return id;
    } catch {}
    const def = AVATARS[Math.floor(Math.random() * AVATARS.length)].id;
    try { localStorage.setItem(STORAGE_KEY, def); } catch {}
    return def;
  }

  let currentId = getSavedAvatar();
  const listeners = new Set();

  function renderAvatarHtml(id, size = 28) {
    const av = byId.get(id) || AVATARS[0];
    return `<span class="player-avatar" style="width:${size}px;height:${size}px;background:${av.bg};" title="${av.label}">${av.svg}</span>`;
  }

  function createAvatarEl(id, size = 26) {
    const av = byId.get(id) || AVATARS[0];
    const span = document.createElement('span');
    span.className = 'player-avatar';
    span.style.width = `${size}px`;
    span.style.height = `${size}px`;
    span.style.background = av.bg;
    span.title = av.label;
    span.innerHTML = av.svg;
    return span;
  }

  function updateToggleBtn() {
    const btn = document.getElementById('avatar-toggle');
    if (btn) {
      btn.innerHTML = `${renderAvatarHtml(currentId, 24)}<span>Avatar</span>`;
    }
  }

  function setAvatar(id) {
    if (!byId.has(id)) return;
    currentId = id;
    try { localStorage.setItem(STORAGE_KEY, id); } catch {}
    updateToggleBtn();
    // Synchronise sur tous les salons actifs
    if (window._activeGameSockets) {
      window._activeGameSockets.forEach((s) => {
        if (s && s.readyState === WebSocket.OPEN) {
          s.send(JSON.stringify({ type: 'set_avatar', avatar: id }));
          s.send(JSON.stringify({ type: 'cf_set_avatar', avatar: id }));
          s.send(JSON.stringify({ type: 'cn_set_avatar', avatar: id }));
        }
      });
    }
    listeners.forEach((fn) => fn(id));
  }

  window.avatarSystem = {
    list: AVATARS,
    get: () => currentId,
    set: setAvatar,
    html: renderAvatarHtml,
    createEl: createAvatarEl,
    onChange: (fn) => listeners.add(fn),
  };

  // Montage du bouton + modal
  const toggleBtn = document.getElementById('avatar-toggle');
  const modal = document.getElementById('avatar-modal');
  const closeBtn = document.getElementById('avatar-modal-close');
  const grid = document.getElementById('avatar-grid');

  if (grid) {
    AVATARS.forEach((av) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'avatar-option' + (av.id === currentId ? ' is-selected' : '');
      btn.dataset.avatar = av.id;
      btn.innerHTML = `${renderAvatarHtml(av.id, 44)}<span>${av.label}</span>`;
      btn.addEventListener('click', () => {
        setAvatar(av.id);
        grid.querySelectorAll('.avatar-option').forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        modal?.classList.add('hidden');
      });
      grid.appendChild(btn);
    });
  }

  toggleBtn?.addEventListener('click', () => {
    grid?.querySelectorAll('.avatar-option').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.avatar === currentId);
    });
    modal?.classList.remove('hidden');
  });

  closeBtn?.addEventListener('click', () => modal?.classList.add('hidden'));
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  updateToggleBtn();
})();
