/* UX globale : profil partagé, code universel depuis le Hub, modale Règles, toasts présence */
(() => {
  const NAME_KEY = 'esquive_name';

  const RULES = {
    esquive: {
      title: 'Esquive — Règles en 10s',
      lines: [
        'L’équipe adverse voit le mot secret et bannit en secret plusieurs indices évidents.',
        'L’orateur décrit le mot à l’oral sans voir les pièges pendant que son équipe devine.',
        'Un mot piégé prononcé ? L’adversaire buzz. Mot trouvé à temps ? +1 pour l’équipe active.',
      ],
      shortcut: 'Raccourcis : Entrée pour ajouter un mot piège · Espace pour buzzer (arbitre).',
    },
    coupfatal: {
      title: 'Coup Fatal — Règles en 10s',
      lines: [
        'Classique : chacun répond à son tour avant que son chrono ne tombe à 0.',
        'Buzzer : tout le monde peut buzzer (+10 pts / −5 pts, éliminé à −30, victoire à 50).',
        '3 erreurs sur une même question en mode Classique = question comptée fausse.',
      ],
      shortcut: 'Raccourci : Espace pour BUZZ instantanément.',
    },
    codenames: {
      title: 'Codenames — Règles en 10s',
      lines: [
        'Chaque équipe a 1 Maître-Espion (qui voit les couleurs) et des Agents (qui devinent).',
        'L’Espion donne 1 mot-indice + 1 chiffre. Cliquez sur une case pour la pré-sélectionner (✓ pour valider).',
        'Trouvez toutes vos cartes avant l’autre camp — toucher l’Assassin fait perdre immédiatement.',
      ],
      shortcut: 'Astuce : l’hôte peut glisser-déposer les joueurs entre les équipes dans le salon.',
    },
  };

  // --- Profil global (pseudo unique sur le Hub) ---
  const hubInputName = document.getElementById('hub-input-name');
  const hubJoinErr = document.getElementById('hub-join-error');

  function getName() {
    if (hubInputName && hubInputName.value.trim()) return hubInputName.value.trim().slice(0, 18);
    try { return (localStorage.getItem(NAME_KEY) || '').trim(); } catch { return ''; }
  }

  function setName(val) {
    const clean = String(val || '').slice(0, 18);
    try { localStorage.setItem(NAME_KEY, clean); } catch {}
    if (hubInputName && hubInputName !== document.activeElement && hubInputName.value !== clean) {
      hubInputName.value = clean;
    }
    if (clean.trim()) hubJoinErr?.classList.add('hidden');
  }

  function requireName(errEl) {
    const name = getName();
    if (name) {
      setName(name);
      return name;
    }
    const targetErr = errEl || hubJoinErr;
    if (targetErr) {
      targetErr.textContent = 'Choisissez d’abord un pseudo sur le Hub.';
      targetErr.classList.remove('hidden');
    }
    showToast('Entrez d’abord un pseudo sur le Hub.');
    hubInputName?.focus();
    return null;
  }

  if (hubInputName) {
    hubInputName.value = getName();
    hubInputName.addEventListener('input', () => setName(hubInputName.value));
  }

  // Avatar cliquable directement dans la barre du Hub
  const hubAvatarBtn = document.getElementById('hub-avatar-btn');
  function syncHubAvatar() {
    if (hubAvatarBtn && window.avatarSystem) {
      hubAvatarBtn.innerHTML = window.avatarSystem.html(window.avatarSystem.get(), 40);
    }
  }
  syncHubAvatar();
  window.avatarSystem?.onChange(() => syncHubAvatar());
  hubAvatarBtn?.addEventListener('click', () => {
    document.getElementById('avatar-toggle')?.click();
  });

  // --- Toast utilitaire partagé (rejoint / quitté) ---
  let sharedToastTimer = null;
  function showToast(text) {
    const toastEl = document.getElementById('toast');
    if (!toastEl || !text) return;
    toastEl.textContent = text;
    toastEl.classList.remove('hidden');
    clearTimeout(sharedToastTimer);
    sharedToastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
  }

  // Détecte qui a rejoint / quitté un salon
  const roomRosterCache = new Map();
  function notifyRosterDiff(roomKey, players, myId) {
    if (!roomKey || !Array.isArray(players)) return;
    const nextMap = new Map(players.map((p) => [p.id, p.name]));
    const prevMap = roomRosterCache.get(roomKey);
    roomRosterCache.set(roomKey, nextMap);
    if (!prevMap) return;

    for (const [id, name] of nextMap.entries()) {
      if (!prevMap.has(id) && id !== myId) {
        showToast(`${name} a rejoint le salon.`);
        return;
      }
    }
    for (const [id, name] of prevMap.entries()) {
      if (!nextMap.has(id) && id !== myId) {
        showToast(`${name} a quitté le salon.`);
        return;
      }
    }
  }

  function clearRosterCache(roomKey) {
    if (roomKey) roomRosterCache.delete(roomKey);
  }

  // --- Modale Règles rapides ---
  const rulesModal = document.getElementById('rules-modal');
  const rulesTitle = document.getElementById('rules-modal-title');
  const rulesBody = document.getElementById('rules-modal-body');
  const rulesShortcut = document.getElementById('rules-modal-shortcut');
  const rulesClose = document.getElementById('rules-modal-close');

  function openRules(key) {
    const cfg = RULES[key];
    if (!cfg || !rulesModal) return;
    rulesTitle.textContent = cfg.title;
    rulesBody.innerHTML = cfg.lines
      .map((line, i) => `<div class="rules-modal-line"><span>${i + 1}</span><div>${line}</div></div>`)
      .join('');
    rulesShortcut.textContent = cfg.shortcut || '';
    rulesModal.classList.remove('hidden');
  }

  document.addEventListener('click', (e) => {
    const btn = e.target?.closest?.('.btn-rules');
    if (btn && btn.dataset.rules) {
      openRules(btn.dataset.rules);
    }
  });
  rulesClose?.addEventListener('click', () => rulesModal?.classList.add('hidden'));
  rulesModal?.addEventListener('click', (e) => {
    if (e.target === rulesModal) rulesModal.classList.add('hidden');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') rulesModal?.classList.add('hidden');
  });

  // --- Rejoindre n'importe quel salon depuis le Hub ---
  const hubJoinForm = document.getElementById('hub-join-form');
  const hubInputCode = document.getElementById('hub-input-code');
  let hubWs = null;

  function resolveAndJoin(code) {
    if (!hubJoinForm) return;
    if (!requireName(hubJoinErr)) return;
    const clean = String(code || '').trim().toUpperCase();
    if (clean.length < 4) {
      hubJoinErr.textContent = 'Entrez un code à 4 caractères.';
      hubJoinErr.classList.remove('hidden');
      return;
    }
    hubJoinErr.classList.add('hidden');
    setName(getName());

    const sendResolve = () => hubWs.send(JSON.stringify({ type: 'resolve_room', code: clean }));
    if (hubWs && hubWs.readyState === WebSocket.OPEN) {
      sendResolve();
      return;
    }
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    hubWs = new WebSocket(`${proto}://${location.host}`);
    hubWs.onopen = sendResolve;
    hubWs.onmessage = (event) => {
      let msg;
      try { msg = JSON.parse(event.data); } catch { return; }
      if (msg.type !== 'room_resolved') return;
      if (!msg.game) {
        hubJoinErr.textContent = msg.error || `Salon « ${clean} » introuvable.`;
        hubJoinErr.classList.remove('hidden');
        return;
      }
      hubJoinErr.classList.add('hidden');
      if (msg.game === 'esquive') {
        document.getElementById('input-code').value = msg.code;
        document.getElementById('btn-join')?.click();
      } else if (msg.game === 'coupfatal') {
        document.getElementById('cf-input-code').value = msg.code;
        document.getElementById('cf-btn-join')?.click();
      } else if (msg.game === 'codenames') {
        document.getElementById('cn-input-code').value = msg.code;
        document.getElementById('cn-btn-join')?.click();
      }
    };
  }

  hubJoinForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    resolveAndJoin(hubInputCode?.value || '');
  });

  // Helper point de présence vert/gris
  function createPresenceDot(online) {
    const dot = document.createElement('span');
    dot.className = 'presence-dot' + (online ? ' is-online' : '');
    dot.title = online ? 'En ligne' : 'Hors ligne';
    return dot;
  }

  window.uxHelpers = {
    getName,
    setName,
    requireName,
    showToast,
    notifyRosterDiff,
    clearRosterCache,
    createPresenceDot,
  };
})();
