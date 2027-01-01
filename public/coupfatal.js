(() => {
  const CF_SESSION_KEY = 'coupfatal_session';

  const hubOpenCf = document.getElementById('hub-open-cf');
  const btnCfBackHub = document.getElementById('btn-cf-back-hub');

  const cfHomeScreen = document.getElementById('screen-cf-home');
  const cfLobbyScreen = document.getElementById('screen-cf-lobby');
  const cfGameScreen = document.getElementById('screen-cf-game');

  const cfInputCode = document.getElementById('cf-input-code');
  const cfHomeError = document.getElementById('cf-home-error');
  const cfResumeBanner = document.getElementById('cf-resume-banner');
  const cfResumeInfo = document.getElementById('cf-resume-info');
  const cfBtnResume = document.getElementById('cf-btn-resume');
  const cfBtnCreate = document.getElementById('cf-btn-create');
  const cfBtnJoin = document.getElementById('cf-btn-join');
  const cfPublicList = document.getElementById('cf-public-list');

  const cfLobbyCode = document.getElementById('cf-lobby-code');
  const cfBtnCopy = document.getElementById('cf-btn-copy');
  const cfBtnLeave = document.getElementById('cf-btn-leave');
  const cfLobbyCount = document.getElementById('cf-lobby-count');
  const cfLobbyPlayers = document.getElementById('cf-lobby-players');
  const cfSetMode = Array.from(document.querySelectorAll('#cf-set-mode button'));
  const cfSetTime = Array.from(document.querySelectorAll('#cf-set-time button'));
  const cfSetPublic = Array.from(document.querySelectorAll('#cf-set-public button'));
  const cfSetDiff = Array.from(document.querySelectorAll('#cf-set-diff input[type="checkbox"]'));
  const cfLobbyError = document.getElementById('cf-lobby-error');
  const cfLobbyHint = document.getElementById('cf-lobby-hint');
  const cfBtnStart = document.getElementById('cf-btn-start');

  const cfPlayersStrip = document.getElementById('cf-players-strip');
  const cfStageContent = document.getElementById('cf-stage-content');
  const cfHudCode = document.getElementById('cf-hud-code');
  const cfBtnPause = document.getElementById('cf-btn-pause');
  const cfBtnGameLobby = document.getElementById('cf-btn-game-lobby');
  const cfBtnGameLeave = document.getElementById('cf-btn-game-leave');
  const toastEl = document.getElementById('toast');

  let ws = null;
  let state = null;
  let lastStageKey = '';
  let lastLobbyPlayersKey = '';
  let typingText = '';
  let typingName = '';
  let toastTimer = null;

  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
  }

  function showOnly(screenEl) {
    if (!screenEl || screenEl.classList.contains('active')) return;
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    screenEl.classList.add('active');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function saveSession(data) {
    try { localStorage.setItem(CF_SESSION_KEY, JSON.stringify(data)); } catch {}
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(CF_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  function clearSession() {
    try { localStorage.removeItem(CF_SESSION_KEY); } catch {}
    cfResumeBanner.classList.add('hidden');
  }

  function send(msg) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }

  function connect(onOpen) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      onOpen();
      return;
    }
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    ws = new WebSocket(`${proto}://${location.host}`);
    if (window.registerGameSocket) window.registerGameSocket(ws);

    ws.onopen = () => {
      send({ type: 'cf_list_public' });
      onOpen();
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (window.adminState?.handleMessage(msg)) return;
      if (msg.type === 'cf_public_rooms') {
        renderPublicRooms(msg.rooms || []);
        return;
      }
      if (msg.type === 'cf_error') {
        if (cfLobbyScreen.classList.contains('active')) {
          cfLobbyError.textContent = msg.message;
          cfLobbyError.classList.remove('hidden');
        } else {
          cfHomeError.textContent = msg.message;
          cfHomeError.classList.remove('hidden');
        }
        return;
      }
      if (msg.type === 'cf_session_invalid') {
        clearSession();
        return;
      }
      if (msg.type === 'cf_kicked') {
        clearSession();
        state = null;
        showToast('Vous avez été exclu du salon.');
        showOnly(cfHomeScreen);
        return;
      }
      if (msg.type === 'cf_joined') {
        saveSession({ code: msg.code, playerId: msg.playerId, token: msg.token });
        history.replaceState(null, '', `?cf=${msg.code}`);
        if (msg.reconnected) showToast('Session Coup Fatal retrouvée.');
        return;
      }
      if (msg.type === 'cf_tick') {
        if (!state) return;
        const p = state.players.find((pl) => pl.id === msg.activePlayerId);
        if (p) {
          p.time = msg.time;
          p.score = msg.score;
          const el = document.getElementById(`cf-stat-${p.id}`);
          if (el) el.textContent = state.mode === 'buzzer' ? `${p.score} pts` : `${p.time}s`;
        }
        return;
      }
      if (msg.type === 'cf_buzzer_tick') {
        if (state) state.buzzerCountdown = msg.countdown;
        const el = document.getElementById('cf-buzzer-timer');
        if (el) el.textContent = `${msg.countdown}s`;
        return;
      }
      if (msg.type === 'cf_opponent_typing') {
        typingName = msg.name;
        typingText = msg.text;
        const el = document.getElementById('cf-typing-box');
        if (el) el.textContent = typingText ? `${typingName} écrit : « ${typingText} »` : '';
        return;
      }
      if (msg.type === 'cf_wrong_answer') {
        if (state && typeof msg.attempts === 'number') {
          state.wrongAttempts = msg.attempts;
          const el = document.getElementById('cf-attempts-info');
          if (el) el.textContent = `Erreurs : ${msg.attempts} / ${msg.maxAttempts || 3}`;
        }
        showToast(msg.message || 'Mauvaise réponse.');
        return;
      }
      if (msg.type === 'cf_state') {
        state = msg;
        window.uxHelpers?.notifyRosterDiff(`cf_${state.code}`, state.players, state.myId);
        renderState();
      }
    };
  }

  function renderPublicRooms(rooms) {
    cfPublicList.innerHTML = '';
    if (!rooms.length) {
      cfPublicList.innerHTML = '<li class="muted small">Aucun salon public ouvert pour le moment.</li>';
      return;
    }
    rooms.forEach((r, idx) => {
      const li = document.createElement('li');
      li.className = 'cf-public-item';
      li.style.setProperty('--i', idx);
      const modeLabel = r.mode === 'buzzer' ? 'Buzzer' : r.mode === 'presentateur' ? 'Présentateur' : 'Classique';
      li.innerHTML = `
        <div class="cf-public-meta">
          <strong>${escapeHtml(r.hostName)} · ${escapeHtml(r.code)}</strong>
          <span>${modeLabel} · ${r.playerCount} joueur${r.playerCount > 1 ? 's' : ''}</span>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = 'btn btn-secondary btn-xs';
      btn.textContent = 'Rejoindre';
      btn.addEventListener('click', () => {
        const name = window.uxHelpers ? window.uxHelpers.requireName(cfHomeError) : (localStorage.getItem('esquive_name') || '').trim();
        if (!name) return;
        connect(() => send({ type: 'cf_join_room', code: r.code, name, avatar: window.avatarSystem?.get() }));
      });
      li.appendChild(btn);
      cfPublicList.appendChild(li);
    });
  }

  function renderState() {
    if (!state) return;
    cfHomeError.classList.add('hidden');
    cfLobbyError.classList.add('hidden');

    if (state.phase === 'LOBBY') {
      lastStageKey = '';
      renderLobby();
      showOnly(cfLobbyScreen);
    } else {
      renderGame();
      showOnly(cfGameScreen);
    }
  }

  function renderLobby() {
    cfLobbyCode.textContent = state.code;
    cfLobbyCount.textContent = `${state.players.length} joueur${state.players.length > 1 ? 's' : ''}`;

    const playersKey = state.players.map((p) => `${p.id}:${p.name}:${p.avatar}:${p.connected}:${p.isHost}:${p.isPresenter}`).join('|');
    if (playersKey !== lastLobbyPlayersKey) {
      lastLobbyPlayersKey = playersKey;
      cfLobbyPlayers.innerHTML = '';
      state.players.forEach((p, idx) => {
        const li = document.createElement('li');
        li.className = 'player-row' + (!p.connected ? ' is-offline' : '');
        li.style.setProperty('--i', idx);
        const left = document.createElement('span');
        left.className = 'name-with-avatar';
        if (window.uxHelpers) left.appendChild(window.uxHelpers.createPresenceDot(p.connected));
        if (window.avatarSystem) left.appendChild(window.avatarSystem.createEl(p.avatar, 24));
        const txt = document.createElement('span');
        txt.textContent = p.name + (p.id === state.myId ? ' (vous)' : '');
        left.appendChild(txt);
        li.appendChild(left);

        const right = document.createElement('div');
        right.style.display = 'flex';
        right.style.alignItems = 'center';
        right.style.gap = '6px';
        const tag = document.createElement('span');
        tag.className = 'tag';
        if (!p.connected) tag.textContent = 'hors ligne';
        else if (p.isBot) tag.textContent = 'Bot';
        else if (p.isPresenter) tag.textContent = 'Présentateur';
        else if (p.isHost) tag.textContent = 'Hôte';
        if (tag.textContent) right.appendChild(tag);

        if (state.isHost && p.id !== state.myId) {
          const kick = document.createElement('button');
          kick.className = 'btn btn-ghost btn-xs';
          kick.textContent = '×';
          kick.title = 'Exclure';
          kick.addEventListener('click', () => send({ type: 'cf_kick', targetId: p.id }));
          right.appendChild(kick);
        }
        li.appendChild(right);
        cfLobbyPlayers.appendChild(li);
      });
    }

    cfSetMode.forEach((b) => {
      b.classList.toggle('active', b.dataset.val === state.mode);
      b.disabled = !state.isHost;
    });
    cfSetTime.forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.val) === state.initialTime);
      b.disabled = !state.isHost;
    });
    cfSetPublic.forEach((b) => {
      b.classList.toggle('active', (b.dataset.val === 'true') === state.isPublic);
      b.disabled = !state.isHost;
    });
    const activeDiffs = Array.isArray(state.difficulties) ? state.difficulties : ['Facile', 'Moyen', 'Difficile', 'Expert'];
    cfSetDiff.forEach((cb) => {
      cb.checked = activeDiffs.includes(cb.value);
      cb.disabled = !state.isHost;
    });

    cfBtnStart.classList.toggle('hidden', !state.isHost);
    cfLobbyHint.textContent = state.isHost
      ? 'Prêt à lancer la partie.'
      : "En attente du lancement par l'hôte.";
  }

  function renderPlayersStrip() {
    cfPlayersStrip.innerHTML = '';
    state.players.forEach((p) => {
      if (p.isPresenter) return;
      const div = document.createElement('div');
      div.className = 'cf-player-pill' + (p.isActive ? ' is-active' : '') + (p.eliminated ? ' is-eliminated' : '');
      const statText = state.mode === 'buzzer' ? `${p.score} pts` : `${p.time}s`;
      const avHtml = window.avatarSystem ? window.avatarSystem.html(p.avatar, 22) : '';
      div.innerHTML = `${avHtml}<span>${escapeHtml(p.name)}</span><span class="cf-stat" id="cf-stat-${p.id}">${statText}</span>`;
      cfPlayersStrip.appendChild(div);
    });
  }

  function animateBlocks() {
    const blocks = cfStageContent.querySelectorAll('.role-pill, .cf-question-text, .stage-desc, .cf-answer-form, .stage-actions, .cf-buzzer-btn');
    blocks.forEach((el, idx) => {
      el.classList.add('stage-block');
      el.style.setProperty('--i', idx);
      el.dataset.dir = idx % 2 === 0 ? 'left' : 'right';
    });
  }

  function renderGame() {
    cfHudCode.textContent = state.code;
    cfBtnPause.classList.toggle('hidden', !state.isHost || state.phase !== 'PLAYING');
    cfBtnPause.textContent = state.paused ? 'Reprendre' : 'Pause';
    cfBtnGameLobby.classList.toggle('hidden', !state.isHost);
    renderPlayersStrip();

    const stageKey = `${state.phase}_${state.questionNumber}_${state.activePlayerId || 'none'}_${state.paused}`;
    const isSame = stageKey === lastStageKey;
    if (isSame && state.phase === 'PLAYING') {
      const skipBtn = document.getElementById('cf-btn-skip');
      if (skipBtn && state.mode === 'buzzer') {
        skipBtn.textContent = `Passer (${state.skipVotes}/${state.skipTotal})`;
      }
      return;
    }
    lastStageKey = stageKey;

    if (state.phase === 'PLAYING') {
      const isMyTurn = state.activePlayerId === state.myId;
      const pauseNote = state.paused ? ' · EN PAUSE' : '';
      const modeLabel = state.mode === 'buzzer' ? 'Buzzer' : state.mode === 'presentateur' ? 'Présentateur' : 'Classique';
      let html = `
        <span class="role-pill">${modeLabel} · ${escapeHtml(state.theme || 'Culture')}${state.difficulty ? ` · ${escapeHtml(state.difficulty)}` : ''}${pauseNote}</span>
        <div class="cf-question-text">${escapeHtml(state.question)}</div>
      `;

      if (state.isPresenter) {
        html += `
          <div class="cf-answer-reveal">Réponse : ${escapeHtml(state.expectedAnswer)}</div>
          <p class="stage-desc">Tour de <strong>${escapeHtml(state.activePlayerName || '—')}</strong>${state.nextPlayerName ? ` · Suivant : ${escapeHtml(state.nextPlayerName)}` : ''}</p>
          <div class="stage-actions">
            <button id="cf-btn-ok" class="btn btn-ok btn-action">Valider</button>
            <button id="cf-btn-no" class="btn btn-danger btn-action">Refuser</button>
            <button id="cf-btn-skip" class="btn btn-ghost btn-sm">Passer</button>
          </div>
        `;
      } else if (state.mode === 'buzzer' && state.activePlayerId === null) {
        html += `
          <button id="cf-btn-buzz" class="cf-buzzer-btn" ${state.isEliminated || state.paused ? 'disabled' : ''}>BUZZ</button>
          <div class="stage-actions">
            <button id="cf-btn-skip" class="btn btn-ghost btn-sm">Passer (${state.skipVotes}/${state.skipTotal})</button>
          </div>
        `;
      } else if (isMyTurn) {
        html += `
          ${state.mode === 'buzzer' ? `<p class="muted small">Temps pour répondre : <strong id="cf-buzzer-timer">${state.buzzerCountdown}s</strong></p>` : ''}
          <form id="cf-answer-form" class="cf-answer-form">
            <input id="cf-answer-input" type="text" placeholder="Votre réponse..." autocomplete="off" ${state.paused ? 'disabled' : ''} />
            <button type="submit" class="btn btn-primary btn-sm btn-action" ${state.paused ? 'disabled' : ''}>Valider</button>
          </form>
          ${state.mode !== 'buzzer' ? `<p class="muted small" id="cf-attempts-info" style="margin-bottom: 10px;">Erreurs : ${state.wrongAttempts || 0} / ${state.maxWrongAttempts || 3}</p>` : ''}
          ${state.mode !== 'buzzer' ? '<div class="stage-actions"><button id="cf-btn-skip" class="btn btn-ghost btn-sm">Passer la question</button></div>' : ''}
        `;
      } else {
        html += `
          <p class="stage-desc">
            Tour de <strong>${escapeHtml(state.activePlayerName || '—')}</strong>
            ${state.mode === 'buzzer' ? ` · <strong id="cf-buzzer-timer">${state.buzzerCountdown}s</strong>` : ''}
          </p>
          <div id="cf-typing-box" class="cf-typing-box">${typingText ? `${escapeHtml(typingName)} écrit : « ${escapeHtml(typingText)} »` : ''}</div>
          ${state.isHost ? '<div class="stage-actions"><button id="cf-btn-skip" class="btn btn-ghost btn-sm">Passer</button></div>' : ''}
        `;
      }

      cfStageContent.innerHTML = html;
      animateBlocks();

      const okBtn = document.getElementById('cf-btn-ok');
      const noBtn = document.getElementById('cf-btn-no');
      const buzzBtn = document.getElementById('cf-btn-buzz');
      const skipBtn = document.getElementById('cf-btn-skip');
      const form = document.getElementById('cf-answer-form');
      const ansInput = document.getElementById('cf-answer-input');

      if (okBtn) okBtn.addEventListener('click', () => send({ type: 'cf_judge', correct: true }));
      if (noBtn) noBtn.addEventListener('click', () => send({ type: 'cf_judge', correct: false }));
      if (buzzBtn) buzzBtn.addEventListener('click', () => send({ type: 'cf_buzz' }));
      if (skipBtn) skipBtn.addEventListener('click', () => send({ type: 'cf_skip' }));
      if (ansInput) {
        ansInput.focus();
        ansInput.addEventListener('input', () => send({ type: 'cf_typing', text: ansInput.value }));
      }
      if (form) {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const val = ansInput.value.trim();
          if (!val) return;
          ansInput.value = '';
          send({ type: 'cf_answer', answer: val });
        });
      }
    } else if (state.phase === 'TRANSITION') {
      typingText = '';
      cfStageContent.innerHTML = `
        <span class="role-pill">Question ${state.questionNumber}</span>
        <h2>${escapeHtml(state.statusMessage)}</h2>
        <div class="cf-answer-reveal">${escapeHtml(state.expectedAnswer || '—')}</div>
        <p class="muted small" style="margin-top: 12px;">Prochaine question dans un instant...</p>
      `;
      animateBlocks();
    } else if (state.phase === 'GAME_OVER') {
      typingText = '';
      cfStageContent.innerHTML = `
        <span class="role-pill">Fin de partie</span>
        <h2>${escapeHtml(state.winnerText || 'Partie terminée')}</h2>
        <p class="stage-desc">${escapeHtml(state.statusMessage || '')}</p>
        <div class="stage-actions">
          ${state.isHost ? '<button id="cf-btn-rematch" class="btn btn-cf btn-action">Rejouer</button>' : ''}
          ${state.isHost ? '<button id="cf-btn-end-lobby" class="btn btn-secondary">Retour au salon</button>' : ''}
        </div>
      `;
      animateBlocks();
      if (state.isHost) {
        document.getElementById('cf-btn-rematch').addEventListener('click', () => send({ type: 'cf_start_game' }));
        document.getElementById('cf-btn-end-lobby').addEventListener('click', () => send({ type: 'cf_back_to_lobby' }));
      }
    }
  }

  // Navigation Hub <-> Coup Fatal
  if (hubOpenCf) {
    hubOpenCf.addEventListener('click', () => {
      if (window.uxHelpers && !window.uxHelpers.requireName()) return;
      showOnly(cfHomeScreen);
      connect(() => send({ type: 'cf_list_public' }));
    });
  }
  if (btnCfBackHub) {
    btnCfBackHub.addEventListener('click', () => {
      history.replaceState(null, '', location.pathname);
      showOnly(document.getElementById('screen-hub'));
    });
  }

  // Auto-open if ?cf=CODE
  const urlCf = new URLSearchParams(window.location.search).get('cf');
  if (urlCf) {
    cfInputCode.value = urlCf.toUpperCase().slice(0, 4);
    showOnly(cfHomeScreen);
    connect(() => send({ type: 'cf_list_public' }));
  }

  // Reconnect Coup Fatal if saved
  const savedCf = loadSession();
  if (savedCf && savedCf.code && savedCf.token) {
    cfResumeInfo.textContent = `Salon ${savedCf.code}`;
    cfResumeBanner.classList.remove('hidden');
    if (urlCf) {
      connect(() => send({ type: 'cf_reconnect', code: savedCf.code, token: savedCf.token }));
    }
  }

  cfBtnResume.addEventListener('click', () => {
    const s = loadSession();
    if (!s) return;
    connect(() => send({ type: 'cf_reconnect', code: s.code, token: s.token }));
  });

  cfBtnCreate.addEventListener('click', () => {
    const name = window.uxHelpers ? window.uxHelpers.requireName(cfHomeError) : (localStorage.getItem('esquive_name') || '').trim();
    if (!name) return;
    connect(() => send({ type: 'cf_create_room', name, avatar: window.avatarSystem?.get(), mode: 'classique', initialTime: 60, isPublic: true }));
  });

  cfBtnJoin.addEventListener('click', () => {
    const name = window.uxHelpers ? window.uxHelpers.requireName(cfHomeError) : (localStorage.getItem('esquive_name') || '').trim();
    if (!name) return;
    const code = cfInputCode.value.trim().toUpperCase();
    if (code.length < 4) {
      cfHomeError.textContent = 'Entrez un code à 4 caractères.';
      cfHomeError.classList.remove('hidden');
      return;
    }
    connect(() => send({ type: 'cf_join_room', code, name, avatar: window.avatarSystem?.get() }));
  });

  cfInputCode.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') cfBtnJoin.click();
  });

  cfBtnCopy.addEventListener('click', () => {
    const link = `${location.origin}${location.pathname}?cf=${state.code}`;
    navigator.clipboard?.writeText(link)
      .then(() => showToast('Lien Coup Fatal copié.'))
      .catch(() => showToast(`Code : ${state.code}`));
  });

  function doCfLeave() {
    if (state) window.uxHelpers?.clearRosterCache(`cf_${state.code}`);
    send({ type: 'cf_leave_room' });
    clearSession();
    state = null;
    history.replaceState(null, '', location.pathname);
    showOnly(cfHomeScreen);
  }

  cfBtnLeave.addEventListener('click', doCfLeave);
  cfBtnGameLeave.addEventListener('click', doCfLeave);
  cfBtnStart.addEventListener('click', () => send({ type: 'cf_start_game' }));
  document.getElementById('cf-btn-add-bot')?.addEventListener('click', () => send({ type: 'cf_add_bot' }));
  document.getElementById('cf-btn-rm-bot')?.addEventListener('click', () => send({ type: 'cf_remove_bot' }));
  cfBtnPause.addEventListener('click', () => send({ type: 'cf_toggle_pause' }));
  cfBtnGameLobby.addEventListener('click', () => send({ type: 'cf_back_to_lobby' }));

  cfSetMode.forEach((b) => b.addEventListener('click', () => state?.isHost && send({ type: 'cf_update_settings', mode: b.dataset.val })));
  cfSetTime.forEach((b) => b.addEventListener('click', () => state?.isHost && send({ type: 'cf_update_settings', initialTime: Number(b.dataset.val) })));
  cfSetPublic.forEach((b) => b.addEventListener('click', () => state?.isHost && send({ type: 'cf_update_settings', isPublic: b.dataset.val === 'true' })));

  cfSetDiff.forEach((cb) => {
    cb.addEventListener('change', () => {
      if (!state?.isHost) return;
      const chosen = cfSetDiff.filter((el) => el.checked).map((el) => el.value);
      if (chosen.length === 0) {
        cb.checked = true;
        showToast('Sélectionnez au moins un niveau de difficulté.');
        return;
      }
      send({ type: 'cf_update_settings', difficulties: chosen });
    });
  });

  // Raccourci clavier Coup Fatal : Espace pour BUZZ instantanément
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Space') return;
    if (!cfGameScreen.classList.contains('active') || !state) return;
    if (state.phase !== 'PLAYING' || state.mode !== 'buzzer' || state.activePlayerId !== null || state.isEliminated || state.paused) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    e.preventDefault();
    send({ type: 'cf_buzz' });
  });
})();
