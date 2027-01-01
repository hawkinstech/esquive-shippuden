(() => {
  const SESSION_KEY = 'esquive_session';

  // Fond animé minimaliste (constellation douce, sans glow)
  (function initAmbientCanvas() {
    const canvas = document.getElementById('bg-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0;
    const dots = [];
    const COUNT = 46;

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < COUNT; i++) {
      dots.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.24,
        vy: (Math.random() - 0.5) * 0.24,
        r: 1.2 + Math.random() * 1.8,
        tint: i % 3 === 0 ? '52, 211, 153' : i % 3 === 1 ? '245, 185, 66' : '167, 139, 250',
      });
    }

    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < dots.length; i++) {
        const a = dots[i];
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < -20) a.x = w + 20;
        if (a.x > w + 20) a.x = -20;
        if (a.y < -20) a.y = h + 20;
        if (a.y > h + 20) a.y = -20;

        ctx.fillStyle = `rgba(${a.tint}, 0.28)`;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();

        for (let j = i + 1; j < dots.length; j++) {
          const b = dots[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d = Math.hypot(dx, dy);
          if (d < 135) {
            const alpha = (1 - d / 135) * 0.095;
            ctx.strokeStyle = `rgba(${a.tint}, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  const screens = {
    hub: document.getElementById('screen-hub'),
    home: document.getElementById('screen-home'),
    lobby: document.getElementById('screen-lobby'),
    game: document.getElementById('screen-game'),
  };

  const hubOpenEsquive = document.getElementById('hub-open-esquive');
  const btnEsquiveBackHub = document.getElementById('btn-esquive-back-hub');

  const inputCode = document.getElementById('input-code');
  const homeError = document.getElementById('home-error');
  const resumeBanner = document.getElementById('resume-banner');
  const resumeInfo = document.getElementById('resume-info');
  const btnResume = document.getElementById('btn-resume');
  const btnCreate = document.getElementById('btn-create');
  const btnJoin = document.getElementById('btn-join');

  const lobbyCode = document.getElementById('lobby-code');
  const btnCopy = document.getElementById('btn-copy');
  const btnLeave = document.getElementById('btn-leave');
  const btnJoinA = document.getElementById('btn-join-a');
  const btnJoinB = document.getElementById('btn-join-b');
  const listTeamA = document.getElementById('list-team-a');
  const listTeamB = document.getElementById('list-team-b');
  const labelTeamA = document.getElementById('label-team-a');
  const labelTeamB = document.getElementById('label-team-b');
  const countTeamA = document.getElementById('count-team-a');
  const countTeamB = document.getElementById('count-team-b');
  const setBans = Array.from(document.querySelectorAll('#set-bans button'));
  const setTrapDuration = Array.from(document.querySelectorAll('#set-trap-duration button'));
  const setGuessDuration = Array.from(document.querySelectorAll('#set-guess-duration button'));
  const setTarget = Array.from(document.querySelectorAll('#set-target button'));
  const setTrapMode = Array.from(document.querySelectorAll('#set-trap-mode button'));
  const lobbyError = document.getElementById('lobby-error');
  const lobbyHint = document.getElementById('lobby-hint');
  const btnStart = document.getElementById('btn-start');
  const btnShuffleTeams = document.getElementById('btn-shuffle-teams');

  const sbTeamA = document.getElementById('sb-team-a');
  const sbTeamB = document.getElementById('sb-team-b');
  const sbNameA = document.getElementById('sb-name-a');
  const sbNameB = document.getElementById('sb-name-b');
  const sbScoreA = document.getElementById('sb-score-a');
  const sbScoreB = document.getElementById('sb-score-b');
  const hudRound = document.getElementById('hud-round');
  const hudTimer = document.getElementById('hud-timer');
  const timerFill = document.getElementById('timer-fill');
  const hudCode = document.getElementById('hud-code');
  const stageContent = document.getElementById('stage-content');
  const btnGameLobby = document.getElementById('btn-game-lobby');
  const btnGameLeave = document.getElementById('btn-game-leave');
  const historyWrap = document.getElementById('history-wrap');
  const historyList = document.getElementById('history-list');
  const toastEl = document.getElementById('toast');

  let ws = null;
  let state = null;
  let toastTimer = null;
  let banDraft = '';
  let lastStageKey = '';
  let renderedStageKey = '';
  let renderedBanWords = [];
  let exitTimer = null;
  let lastLobbyMembersKey = '';

  function saveSession(data) {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(data));
    } catch {}
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function clearSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {}
    resumeBanner.classList.add('hidden');
  }

  const urlParams = new URLSearchParams(window.location.search);
  const urlRoom = urlParams.get('room');
  const urlCf = urlParams.get('cf');
  if (urlRoom) {
    inputCode.value = urlRoom.toUpperCase().slice(0, 4);
    showScreen('home');
  }

  function showScreen(name) {
    const target = screens[name];
    if (!target || target.classList.contains('active')) return;
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    target.classList.add('active');
  }

  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
  }

  function formatTimer(sec) {
    const s = Math.max(0, Number(sec) || 0);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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

    ws.onopen = onOpen;
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (window.adminState?.handleMessage(msg)) return;
      if (msg.type === 'error') {
        if (screens.lobby.classList.contains('active')) {
          lobbyError.textContent = msg.message;
          lobbyError.classList.remove('hidden');
        } else {
          homeError.textContent = msg.message;
          homeError.classList.remove('hidden');
        }
        return;
      }
      if (msg.type === 'toast') {
        showToast(msg.message);
        return;
      }
      if (msg.type === 'session_invalid') {
        clearSession();
        return;
      }
      if (msg.type === 'joined') {
        saveSession({ code: msg.code, playerId: msg.playerId, token: msg.token });
        history.replaceState(null, '', `?room=${msg.code}`);
        if (msg.reconnected) showToast('Session retrouvée.');
        return;
      }
      if (msg.type === 'tick') {
        updateTimer(msg.timeLeft);
        return;
      }
      if (msg.type === 'state') {
        state = msg;
        window.uxHelpers?.notifyRosterDiff(`esq_${state.code}`, state.players, state.myId);
        renderState();
      }
    };
    ws.onclose = () => {
      if (state) showToast('Connexion interrompue.');
    };
  }

  function updateTimer(sec) {
    hudTimer.textContent = formatTimer(sec);
    const activeTimer = state && (state.phase === 'TRAP_PHASE' || state.phase === 'GUESS_PHASE');
    hudTimer.classList.toggle('urgent', activeTimer && sec <= 10);
    if (timerFill) {
      const total = state
        ? state.phase === 'TRAP_PHASE'
          ? state.settings.trapDuration
          : state.settings.guessDuration
        : 60;
      const pct = activeTimer && total > 0 ? Math.max(0, Math.min(100, (sec / total) * 100)) : 0;
      timerFill.style.width = `${pct}%`;
      timerFill.classList.toggle('urgent', activeTimer && sec <= 10);
    }
  }

  function isHost() {
    return state && state.myId === state.hostId;
  }

  function renderState() {
    if (!state) return;
    homeError.classList.add('hidden');
    lobbyError.classList.add('hidden');

    if (state.phase === 'LOBBY') {
      lastStageKey = '';
      renderedStageKey = '';
      renderedBanWords = [];
      clearTimeout(exitTimer);
      renderLobby();
      showScreen('lobby');
    } else {
      const nextKey = `${state.phase}_${state.roundNumber}_${state.myRole}`;
      if (lastStageKey && nextKey !== lastStageKey && screens.game.classList.contains('active')) {
        clearTimeout(exitTimer);
        stageContent.classList.add('stage-exit');
        exitTimer = setTimeout(() => {
          stageContent.classList.remove('stage-exit');
          lastStageKey = nextKey;
          renderGame();
        }, 145);
      } else {
        lastStageKey = nextKey;
        renderGame();
        showScreen('game');
      }
    }
  }

  function renderLobby() {
    const host = isHost();
    lobbyCode.textContent = state.code;
    labelTeamA.textContent = state.teams.A.name;
    labelTeamB.textContent = state.teams.B.name;

    const me = state.players.find((p) => p.id === state.myId);
    btnJoinA.disabled = me && me.team === 'A';
    btnJoinB.disabled = me && me.team === 'B';

    const membersA = state.players.filter((p) => p.team === 'A');
    const membersB = state.players.filter((p) => p.team === 'B');
    if (countTeamA) countTeamA.textContent = `${membersA.length} joueur${membersA.length > 1 ? 's' : ''}`;
    if (countTeamB) countTeamB.textContent = `${membersB.length} joueur${membersB.length > 1 ? 's' : ''}`;

    const membersKey = state.players.map((p) => `${p.id}:${p.team}:${p.avatar}:${p.connected}:${p.isHost}`).join('|');
    const shouldAnimateRows = membersKey !== lastLobbyMembersKey;
    lastLobbyMembersKey = membersKey;

    const renderList = (el, members) => {
      el.innerHTML = '';
      if (members.length === 0) {
        const li = document.createElement('li');
        li.className = 'muted small';
        li.style.padding = '8px 4px';
        li.textContent = 'Aucun joueur';
        el.appendChild(li);
        return;
      }
      members.forEach((p, idx) => {
        const li = document.createElement('li');
        li.className = 'player-row' + (!p.connected ? ' is-offline' : '');
        li.style.setProperty('--i', shouldAnimateRows ? idx : 0);
        if (!shouldAnimateRows) li.style.animation = 'none';
        const name = document.createElement('span');
        name.className = 'name-with-avatar';
        if (window.uxHelpers) name.appendChild(window.uxHelpers.createPresenceDot(p.connected));
        if (window.avatarSystem) name.appendChild(window.avatarSystem.createEl(p.avatar, 24));
        const txt = document.createElement('span');
        txt.textContent = p.name + (p.id === state.myId ? ' (vous)' : '');
        name.appendChild(txt);
        li.appendChild(name);
        const tag = document.createElement('span');
        tag.className = 'tag';
        if (!p.connected) tag.textContent = 'hors ligne';
        else if (p.isBot) tag.textContent = 'Bot';
        else if (p.isHost) tag.textContent = 'Hôte';
        if (tag.textContent) li.appendChild(tag);
        el.appendChild(li);
      });
    };

    renderList(listTeamA, membersA);
    renderList(listTeamB, membersB);

    setBans.forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.val) === state.settings.banCount);
      b.disabled = !host;
    });
    setTrapDuration.forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.val) === state.settings.trapDuration);
      b.disabled = !host;
    });
    setGuessDuration.forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.val) === state.settings.guessDuration);
      b.disabled = !host;
    });
    setTarget.forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.val) === state.settings.targetScore);
      b.disabled = !host;
    });
    setTrapMode.forEach((b) => {
      b.classList.toggle('active', b.dataset.val === state.settings.trapScoreMode);
      b.disabled = !host;
    });

    const countA = state.players.filter((p) => p.team === 'A').length;
    const countB = state.players.filter((p) => p.team === 'B').length;
    const ready = countA >= 2 && countB >= 2;

    btnStart.classList.toggle('hidden', !host);
    btnStart.disabled = !ready;
    if (btnShuffleTeams) {
      btnShuffleTeams.classList.toggle('hidden', !host || state.players.length < 2);
    }
    lobbyHint.textContent = !ready
      ? 'Minimum 2 joueurs par équipe.'
      : host
        ? 'Prêt à lancer la partie.'
        : "En attente du lancement par l'hôte.";
  }

  function animateStageIfChanged() {
    // Applique l'ordre en cascade sur les blocs du stage
    const blocks = stageContent.querySelectorAll('.role-pill, .secret-word, h2, .stage-desc, .ban-form, .stage-actions');
    blocks.forEach((el, idx) => {
      el.classList.add('stage-block');
      el.style.setProperty('--i', idx);
      el.dataset.dir = idx % 2 === 0 ? 'left' : 'right';
    });
  }

  function renderGame() {
    const host = isHost();
    sbNameA.textContent = state.teams.A.name;
    sbNameB.textContent = state.teams.B.name;
    sbScoreA.textContent = state.teams.A.score;
    sbScoreB.textContent = state.teams.B.score;
    sbTeamA.classList.toggle('is-active', state.activeTeam === 'A');
    sbTeamB.classList.toggle('is-active', state.activeTeam === 'B');
    hudRound.textContent = state.roundNumber;
    hudCode.textContent = state.code;
    updateTimer(state.timeLeft);
    btnGameLobby.classList.toggle('hidden', !host);

    const activeName = state.teams[state.activeTeam].name;
    const oppKey = state.activeTeam === 'A' ? 'B' : 'A';
    const oppName = state.teams[oppKey].name;

    const stageKey = `${state.phase}_${state.roundNumber}_${state.myRole}_${state.targetWord || ''}`;
    const isSameStage = stageKey === renderedStageKey;

    if (state.phase === 'TRAP_PHASE' && isSameStage) {
      if (state.myRole === 'trap') {
        const remaining = state.bannedCountTarget - state.bannedCountCurrent;
        const banInput = document.getElementById('ban-input');
        const submitBtn = document.querySelector('#ban-form button[type="submit"]');
        const lockBtn = document.getElementById('btn-lock');
        if (banInput) banInput.disabled = remaining <= 0;
        if (submitBtn) submitBtn.disabled = remaining <= 0;
        if (lockBtn) lockBtn.textContent = `Valider (${state.bannedCountCurrent}/${state.bannedCountTarget})`;

        const chips = document.getElementById('ban-chips');
        if (chips) {
          const prevSet = new Set(renderedBanWords);
          chips.innerHTML = '';
          if (state.bannedWords.length === 0) {
            chips.innerHTML = '<span class="muted small">Aucun mot interdit saisi.</span>';
          } else {
            state.bannedWords.forEach((w, idx) => {
              const chip = document.createElement('span');
              chip.className = 'chip';
              if (prevSet.has(w)) {
                chip.style.animation = 'none';
              } else {
                chip.style.setProperty('--i', 0);
              }
              chip.textContent = w + ' ';
              const del = document.createElement('button');
              del.type = 'button';
              del.textContent = '×';
              del.addEventListener('click', () => send({ type: 'remove_ban_word', index: idx }));
              chip.appendChild(del);
              chips.appendChild(chip);
            });
          }
          renderedBanWords = [...state.bannedWords];
        }
      } else {
        const prog = document.getElementById('trap-progress');
        if (prog) {
          prog.textContent = `Pièges placés : ${state.bannedCountCurrent} / ${state.bannedCountTarget}`;
        }
      }
      return;
    }

    renderedStageKey = stageKey;
    renderedBanWords = [...(state.bannedWords || [])];

    if (state.phase === 'TRAP_PHASE') {
      if (state.myRole === 'trap') {
        const remaining = state.bannedCountTarget - state.bannedCountCurrent;
        stageContent.innerHTML = `
          <span class="role-pill">Phase de piège · ${escapeHtml(oppName)}</span>
          <p class="muted small">Mot cible pour ${escapeHtml(state.speakerName)}</p>
          <div class="secret-word">${escapeHtml(state.targetWord)}</div>
          <p class="stage-desc">
            Entrez <strong>${state.bannedCountTarget} mots interdits</strong>. Ils sont normalisés automatiquement (minuscules, sans accents).
          </p>

          <form id="ban-form" class="ban-form">
            <input id="ban-input" type="text" maxlength="32" placeholder="Mot interdit..." value="${escapeHtml(banDraft)}" autocomplete="off" ${remaining <= 0 ? 'disabled' : ''} />
            <button type="submit" class="btn btn-secondary btn-sm" ${remaining <= 0 ? 'disabled' : ''}>Ajouter</button>
          </form>

          <div class="chips" id="ban-chips"></div>

          <div class="stage-actions">
            <button id="btn-reroll" class="btn btn-ghost btn-sm btn-action">Autre mot</button>
            <button id="btn-lock" class="btn btn-primary btn-action">
              Valider (${state.bannedCountCurrent}/${state.bannedCountTarget})
            </button>
          </div>
        `;

        const chips = document.getElementById('ban-chips');
        if (state.bannedWords.length === 0) {
          chips.innerHTML = '<span class="muted small">Aucun mot interdit saisi.</span>';
        } else {
          state.bannedWords.forEach((w, idx) => {
            const chip = document.createElement('span');
            chip.className = 'chip';
            chip.style.setProperty('--i', idx);
            chip.textContent = w + ' ';
            const del = document.createElement('button');
            del.type = 'button';
            del.textContent = '×';
            del.addEventListener('click', () => send({ type: 'remove_ban_word', index: idx }));
            chip.appendChild(del);
            chips.appendChild(chip);
          });
        }

        const banInput = document.getElementById('ban-input');
        const banForm = document.getElementById('ban-form');
        banInput.addEventListener('input', () => { banDraft = banInput.value; });
        banForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const val = banInput.value.trim();
          if (!val) return;
          banDraft = '';
          banInput.value = '';
          send({ type: 'add_ban_word', word: val });
          banInput.focus();
        });
        document.getElementById('btn-reroll').addEventListener('click', () => {
          banDraft = '';
          send({ type: 'reroll_word' });
        });
        document.getElementById('btn-lock').addEventListener('click', () => {
          banDraft = '';
          send({ type: 'lock_traps' });
        });
      } else {
        const youSpeak = state.myRole === 'speaker';
        stageContent.innerHTML = `
          <span class="role-pill">${youSpeak ? 'Orateur · En attente' : 'Devineur · En attente'}</span>
          <h2>L'équipe adverse prépare ses pièges...</h2>
          <p class="stage-desc" style="margin-top: 12px;">
            ${youSpeak
              ? `Préparez-vous : vous devrez faire deviner un mot à ${escapeHtml(activeName)} sans connaître les mots interdits.`
              : `${escapeHtml(state.speakerName)} va bientôt vous faire deviner un mot.`}
          </p>
          <p class="muted small" id="trap-progress">Pièges placés : ${state.bannedCountCurrent} / ${state.bannedCountTarget}</p>
        `;
      }
    } else if (state.phase === 'GUESS_PHASE') {
      if (state.myRole === 'speaker') {
        stageContent.innerHTML = `
          <span class="role-pill">Orateur · ${escapeHtml(activeName)}</span>
          <div class="secret-word">${escapeHtml(state.targetWord)}</div>
          <p class="stage-desc">
            Décrivez ce mot à voix haute sans connaître les <strong>${state.bannedCountCurrent} mots interdits</strong>.
            Évitez les indices évidents et les mots de la même famille.
          </p>
        `;
      } else if (state.myRole === 'trap') {
        stageContent.innerHTML = `
          <span class="role-pill">Arbitrage · ${escapeHtml(oppName)}</span>
          <p class="muted small">Mot cible</p>
          <div class="secret-word">${escapeHtml(state.targetWord)}</div>
          <p class="stage-desc">
            Cliquez sur un mot piégé ou utilisez les boutons d'arbitrage en temps réel.
          </p>
          <div class="chips" id="trap-chips"></div>
          <div class="stage-actions">
            <button id="btn-buzz" class="btn btn-danger btn-action">MOT PIÉGÉ !</button>
            <button id="btn-found" class="btn btn-ok btn-action">TROUVÉ !</button>
          </div>
        `;
        const trapChips = document.getElementById('trap-chips');
        state.bannedWords.forEach((w, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'chip chip-buzz';
          btn.style.setProperty('--i', idx);
          btn.textContent = w;
          btn.title = 'Buzzer sur ce mot';
          btn.addEventListener('click', () => send({ type: 'buzz', word: w }));
          trapChips.appendChild(btn);
        });
        document.getElementById('btn-buzz').addEventListener('click', () => send({ type: 'buzz' }));
        document.getElementById('btn-found').addEventListener('click', () => send({ type: 'word_found' }));
      } else {
        stageContent.innerHTML = `
          <span class="role-pill">Devineur · ${escapeHtml(activeName)}</span>
          <h2>Écoutez ${escapeHtml(state.speakerName)}</h2>
          <p class="stage-desc" style="margin-top: 12px;">
            Trouvez le mot à l'oral avant la fin du chrono.
          </p>
        `;
      }
    } else if (state.phase === 'ROUND_RESULT') {
      const o = state.roundOutcome || {};
      let title = 'Temps écoulé';
      let subtitle = '0 point marqué pour cette manche.';
      if (o.reason === 'found') {
        title = `Trouvé ! +1 pour ${state.teams[o.winnerTeam].name}`;
        subtitle = 'Le mot cible a été deviné à temps.';
      } else if (o.reason === 'trapped') {
        title = o.winnerTeam
          ? `Mot piégé ! +1 pour ${state.teams[o.winnerTeam].name}`
          : 'Mot piégé ! 0 point pour cette manche';
        subtitle = o.buzzedWord
          ? `${o.buzzerName || 'Un adversaire'} a buzzé sur « ${o.buzzedWord} ».`
          : `${o.buzzerName || 'Un adversaire'} a buzzé un mot interdit ou de la même famille.`;
      }

      stageContent.innerHTML = `
        <span class="role-pill">Fin de la manche ${state.roundNumber}</span>
        <h2>${escapeHtml(title)}</h2>
        <p class="muted" style="margin-top: 8px;">${escapeHtml(subtitle)}</p>
        <div class="secret-word" style="margin-top: 22px;">${escapeHtml(state.targetWord)}</div>
        <p class="muted small">Mots qui étaient interdits</p>
        <div class="chips" id="reveal-chips"></div>
        <div class="stage-actions">
          <button id="btn-next-round" class="btn btn-primary btn-action">Manche suivante</button>
        </div>
      `;

      const revealChips = document.getElementById('reveal-chips');
      state.bannedWords.forEach((w, idx) => {
        const chip = document.createElement('span');
        const hit = o.buzzedWord && o.buzzedWord === w;
        chip.className = 'chip ' + (hit ? 'chip-hit' : 'chip-reveal');
        chip.style.setProperty('--i', idx);
        chip.textContent = w;
        revealChips.appendChild(chip);
      });

      document.getElementById('btn-next-round').addEventListener('click', () => send({ type: 'next_round' }));
    } else if (state.phase === 'GAME_OVER') {
      const a = state.teams.A.score;
      const b = state.teams.B.score;
      const winnerText = a > b ? state.teams.A.name : b > a ? state.teams.B.name : 'Égalité';
      stageContent.innerHTML = `
        <span class="role-pill">Fin de partie</span>
        <h2>${winnerText === 'Égalité' ? 'Égalité parfaite' : `Victoire : ${escapeHtml(winnerText)}`}</h2>
        <p class="stage-desc" style="margin-top: 12px;">
          ${escapeHtml(state.teams.A.name)} ${a} — ${b} ${escapeHtml(state.teams.B.name)}
        </p>
        <div class="stage-actions">
          ${host ? '<button id="btn-rematch" class="btn btn-primary">Rejouer</button>' : ''}
          ${host ? '<button id="btn-end-lobby" class="btn btn-secondary">Retour au salon</button>' : ''}
        </div>
      `;
      if (host) {
        document.getElementById('btn-rematch').addEventListener('click', () => send({ type: 'start_game' }));
        document.getElementById('btn-end-lobby').addEventListener('click', () => send({ type: 'back_to_lobby' }));
      }
    }

    animateStageIfChanged();

    if (state.history && state.history.length > 0) {
      historyWrap.classList.remove('hidden');
      historyList.innerHTML = '';
      state.history.forEach((h, idx) => {
        const li = document.createElement('li');
        li.className = 'history-item';
        li.style.setProperty('--i', idx);
        const left = document.createElement('div');
        left.innerHTML = `<strong>${escapeHtml(h.targetWord)}</strong> <span class="history-bans">(${h.bannedWords.map(escapeHtml).join(', ')})</span>`;
        const right = document.createElement('span');
        right.className = 'muted small';
        right.textContent = h.reason === 'found' ? 'Trouvé' : h.reason === 'trapped' ? 'Mot piégé' : 'Temps écoulé';
        li.append(left, right);
        historyList.appendChild(li);
      });
    } else {
      historyWrap.classList.add('hidden');
    }
  }

  // Reconnexion automatique uniquement si une session Esquive est mémorisée (et pas ?cf=)
  const saved = loadSession();
  if (saved && saved.code && saved.token && !urlCf) {
    resumeInfo.textContent = `Salon ${saved.code}`;
    resumeBanner.classList.remove('hidden');
    connect(() => send({ type: 'reconnect', code: saved.code, token: saved.token }));
  }

  if (hubOpenEsquive) {
    hubOpenEsquive.addEventListener('click', () => {
      if (window.uxHelpers && !window.uxHelpers.requireName()) return;
      showScreen('home');
    });
  }
  if (btnEsquiveBackHub) {
    btnEsquiveBackHub.addEventListener('click', () => {
      history.replaceState(null, '', location.pathname);
      showScreen('hub');
    });
  }

  btnResume.addEventListener('click', () => {
    const s = loadSession();
    if (!s) return;
    connect(() => send({ type: 'reconnect', code: s.code, token: s.token }));
  });

  // Events UI
  btnCreate.addEventListener('click', () => {
    const name = window.uxHelpers ? window.uxHelpers.requireName(homeError) : (localStorage.getItem('esquive_name') || '').trim();
    if (!name) return;
    connect(() => send({ type: 'create_room', name, avatar: window.avatarSystem?.get() }));
  });

  btnJoin.addEventListener('click', () => {
    const name = window.uxHelpers ? window.uxHelpers.requireName(homeError) : (localStorage.getItem('esquive_name') || '').trim();
    if (!name) return;
    const code = inputCode.value.trim().toUpperCase();
    if (code.length < 4) {
      homeError.textContent = 'Entrez un code à 4 caractères.';
      homeError.classList.remove('hidden');
      return;
    }
    connect(() => send({ type: 'join_room', code, name, avatar: window.avatarSystem?.get() }));
  });

  inputCode.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') btnJoin.click();
  });

  btnCopy.addEventListener('click', () => {
    const link = `${location.origin}${location.pathname}?room=${state.code}`;
    navigator.clipboard?.writeText(link)
      .then(() => showToast('Lien copié.'))
      .catch(() => showToast(`Code : ${state.code}`));
  });

  function doLeave() {
    if (state) window.uxHelpers?.clearRosterCache(`esq_${state.code}`);
    send({ type: 'leave_room' });
    clearSession();
    state = null;
    history.replaceState(null, '', location.pathname);
    showScreen('home');
  }

  btnLeave.addEventListener('click', doLeave);
  btnGameLeave.addEventListener('click', doLeave);
  btnJoinA.addEventListener('click', () => send({ type: 'switch_team', team: 'A' }));
  btnJoinB.addEventListener('click', () => send({ type: 'switch_team', team: 'B' }));
  btnShuffleTeams?.addEventListener('click', () => send({ type: 'randomize_teams' }));
  document.getElementById('btn-add-bot-a')?.addEventListener('click', () => send({ type: 'add_bot', team: 'A' }));
  document.getElementById('btn-rm-bot-a')?.addEventListener('click', () => send({ type: 'remove_bot', team: 'A' }));
  document.getElementById('btn-add-bot-b')?.addEventListener('click', () => send({ type: 'add_bot', team: 'B' }));
  document.getElementById('btn-rm-bot-b')?.addEventListener('click', () => send({ type: 'remove_bot', team: 'B' }));
  btnStart.addEventListener('click', () => send({ type: 'start_game' }));
  btnGameLobby.addEventListener('click', () => send({ type: 'back_to_lobby' }));

  setBans.forEach((b) => b.addEventListener('click', () => isHost() && send({ type: 'update_settings', banCount: Number(b.dataset.val) })));
  setTrapDuration.forEach((b) => b.addEventListener('click', () => isHost() && send({ type: 'update_settings', trapDuration: Number(b.dataset.val) })));
  setGuessDuration.forEach((b) => b.addEventListener('click', () => isHost() && send({ type: 'update_settings', guessDuration: Number(b.dataset.val) })));
  setTarget.forEach((b) => b.addEventListener('click', () => isHost() && send({ type: 'update_settings', targetScore: Number(b.dataset.val) })));
  setTrapMode.forEach((b) => b.addEventListener('click', () => isHost() && send({ type: 'update_settings', trapScoreMode: b.dataset.val })));

  // Raccourci clavier Esquive : Espace pour buzzer vite (équipe adverse en GUESS_PHASE)
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Space') return;
    if (!screens.game.classList.contains('active') || !state) return;
    if (state.phase !== 'GUESS_PHASE' || state.myRole !== 'trap') return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    e.preventDefault();
    send({ type: 'buzz' });
  });
})();
