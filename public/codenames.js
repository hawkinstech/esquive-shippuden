(() => {
  const CN_SESSION_KEY = 'codenames_session';

  const hubOpenCn = document.getElementById('hub-open-cn');
  const btnCnBackHub = document.getElementById('btn-cn-back-hub');

  const cnHomeScreen = document.getElementById('screen-cn-home');
  const cnLobbyScreen = document.getElementById('screen-cn-lobby');
  const cnGameScreen = document.getElementById('screen-cn-game');

  const cnInputCode = document.getElementById('cn-input-code');
  const cnHomeError = document.getElementById('cn-home-error');
  const cnResumeBanner = document.getElementById('cn-resume-banner');
  const cnResumeInfo = document.getElementById('cn-resume-info');
  const cnBtnResume = document.getElementById('cn-btn-resume');
  const cnBtnCreate = document.getElementById('cn-btn-create');
  const cnBtnJoin = document.getElementById('cn-btn-join');

  const cnLobbyCode = document.getElementById('cn-lobby-code');
  const cnBtnCopy = document.getElementById('cn-btn-copy');
  const cnBtnLeave = document.getElementById('cn-btn-leave');
  const cnCountA = document.getElementById('cn-count-a');
  const cnCountB = document.getElementById('cn-count-b');
  const cnListASpy = document.getElementById('cn-list-a-spy');
  const cnListAAgent = document.getElementById('cn-list-a-agent');
  const cnListBSpy = document.getElementById('cn-list-b-spy');
  const cnListBAgent = document.getElementById('cn-list-b-agent');
  const cnDropZones = Array.from(document.querySelectorAll('.cn-drop-zone'));
  const cnJoinASpy = document.getElementById('cn-join-a-spy');
  const cnJoinAAgent = document.getElementById('cn-join-a-agent');
  const cnJoinBSpy = document.getElementById('cn-join-b-spy');
  const cnJoinBAgent = document.getElementById('cn-join-b-agent');
  const cnLobbyError = document.getElementById('cn-lobby-error');
  const cnLobbyHint = document.getElementById('cn-lobby-hint');
  const cnBtnStart = document.getElementById('cn-btn-start');
  const cnBtnShuffleTeams = document.getElementById('cn-btn-shuffle-teams');

  const cnYouPill = document.getElementById('cn-you-pill');
  const cnRosterA = document.getElementById('cn-roster-a');
  const cnRosterB = document.getElementById('cn-roster-b');
  const cnGameListA = document.getElementById('cn-game-list-a');
  const cnGameListB = document.getElementById('cn-game-list-b');
  const cnRemA = document.getElementById('cn-rem-a');
  const cnRemB = document.getElementById('cn-rem-b');
  const cnTurnBox = document.getElementById('cn-turn-box');
  const cnControlBar = document.getElementById('cn-control-bar');
  const cnBoard = document.getElementById('cn-board');
  const cnHudCode = document.getElementById('cn-hud-code');
  const cnBtnGameLobby = document.getElementById('cn-btn-game-lobby');
  const cnBtnGameLeave = document.getElementById('cn-btn-game-leave');
  const cnHistoryList = document.getElementById('cn-history-list');
  const toastEl = document.getElementById('toast');

  let ws = null;
  let state = null;
  let lastBoardKey = '';
  let toastTimer = null;

  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
  }

  function showOnly(el) {
    if (!el || el.classList.contains('active')) return;
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    el.classList.add('active');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function saveSession(data) {
    try { localStorage.setItem(CN_SESSION_KEY, JSON.stringify(data)); } catch {}
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(CN_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  function clearSession() {
    try { localStorage.removeItem(CN_SESSION_KEY); } catch {}
    cnResumeBanner.classList.add('hidden');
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
      if (msg.type === 'cn_error') {
        if (cnLobbyScreen.classList.contains('active')) {
          cnLobbyError.textContent = msg.message;
          cnLobbyError.classList.remove('hidden');
        } else {
          cnHomeError.textContent = msg.message;
          cnHomeError.classList.remove('hidden');
        }
        return;
      }
      if (msg.type === 'cn_toast') {
        showToast(msg.message);
        return;
      }
      if (msg.type === 'cn_session_invalid') {
        clearSession();
        return;
      }
      if (msg.type === 'cn_joined') {
        saveSession({ code: msg.code, playerId: msg.playerId, token: msg.token });
        history.replaceState(null, '', `?cn=${msg.code}`);
        if (msg.reconnected) showToast('Session Codenames retrouvée.');
        return;
      }
      if (msg.type === 'cn_state') {
        state = msg;
        window.uxHelpers?.notifyRosterDiff(`cn_${state.code}`, state.players, state.myId);
        renderState();
      }
    };
  }

  function renderState() {
    if (!state) return;
    cnHomeError.classList.add('hidden');
    cnLobbyError.classList.add('hidden');

    if (state.phase === 'LOBBY') {
      lastBoardKey = '';
      renderLobby();
      showOnly(cnLobbyScreen);
    } else {
      renderGame();
      showOnly(cnGameScreen);
    }
  }

  function renderLobby() {
    cnLobbyCode.textContent = state.code;
    const membersA = state.players.filter((p) => p.team === 'A');
    const membersB = state.players.filter((p) => p.team === 'B');
    cnCountA.textContent = `${membersA.length} joueur${membersA.length > 1 ? 's' : ''}`;
    cnCountB.textContent = `${membersB.length} joueur${membersB.length > 1 ? 's' : ''}`;

    const fill = (el, members, emptyLabel) => {
      if (!el) return;
      el.innerHTML = '';
      if (!members.length) {
        el.innerHTML = `<li class="muted small" style="padding: 4px 2px; opacity: 0.6;">${emptyLabel}</li>`;
        return;
      }
      members.forEach((p, idx) => {
        const li = document.createElement('li');
        li.className = 'player-row' + (!p.connected ? ' is-offline' : '') + (state.isHost ? ' is-draggable' : '');
        li.style.setProperty('--i', idx);
        li.dataset.playerId = p.id;

        if (state.isHost) {
          li.draggable = true;
          li.addEventListener('dragstart', (e) => {
            li.classList.add('is-dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', p.id);
          });
          li.addEventListener('dragend', () => {
            li.classList.remove('is-dragging');
            cnDropZones.forEach((z) => z.classList.remove('is-drop-target'));
          });
        }

        const left = document.createElement('span');
        left.className = 'name-with-avatar';
        if (state.isHost) {
          const grip = document.createElement('span');
          grip.className = 'drag-grip';
          grip.textContent = '⋮⋮';
          left.appendChild(grip);
        }
        if (window.uxHelpers) left.appendChild(window.uxHelpers.createPresenceDot(p.connected));
        if (window.avatarSystem) left.appendChild(window.avatarSystem.createEl(p.avatar, 24));
        const txt = document.createElement('span');
        txt.textContent = p.name + (p.id === state.myId ? ' (vous)' : '');
        left.appendChild(txt);

        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = !p.connected ? 'hors ligne' : p.isBot ? 'Bot' : p.isHost ? 'Hôte' : '';
        li.appendChild(left);
        if (tag.textContent) li.appendChild(tag);
        el.appendChild(li);
      });
    };

    fill(cnListASpy, membersA.filter((p) => p.role === 'spymaster'), 'Glisse un joueur ici');
    fill(cnListAAgent, membersA.filter((p) => p.role !== 'spymaster'), 'Aucun agent');
    fill(cnListBSpy, membersB.filter((p) => p.role === 'spymaster'), 'Glisse un joueur ici');
    fill(cnListBAgent, membersB.filter((p) => p.role !== 'spymaster'), 'Aucun agent');

    const hasSpyA = membersA.some((p) => p.role === 'spymaster');
    const hasSpyB = membersB.some((p) => p.role === 'spymaster');
    const ready = membersA.length >= 2 && membersB.length >= 2 && hasSpyA && hasSpyB;

    cnBtnStart.classList.toggle('hidden', !state.isHost);
    cnBtnStart.disabled = !ready;
    if (cnBtnShuffleTeams) {
      cnBtnShuffleTeams.classList.toggle('hidden', !state.isHost || state.players.length < 2);
    }
    cnLobbyHint.textContent = !ready
      ? 'Minimum 2 joueurs par équipe (dont 1 Espion).'
      : state.isHost
        ? 'Glisse les joueurs entre Équipes / Espions / Agents.'
        : "En attente du lancement par l'hôte.";
  }

  function renderGame() {
    cnHudCode.textContent = state.code;
    cnRemA.textContent = state.remainingA;
    cnRemB.textContent = state.remainingB;
    cnRosterA.classList.toggle('is-active-turn', state.phase === 'PLAYING' && state.turnTeam === 'A');
    cnRosterB.classList.toggle('is-active-turn', state.phase === 'PLAYING' && state.turnTeam === 'B');
    cnBtnGameLobby.classList.toggle('hidden', !state.isHost);

    // Badge clair : QUI êtes-vous ?
    const myTeamLabel = state.myTeam === 'A' ? 'Équipe A' : 'Équipe B';
    const myRoleLabel = state.myRole === 'spymaster' ? 'Maître-Espion' : 'Agent';
    cnYouPill.className = `cn-you-pill team-${state.myTeam}`;
    cnYouPill.textContent = `Vous : ${myTeamLabel} · ${myRoleLabel}`;

    // Listes des joueurs par équipe (qui est avec qui, qui est Espion)
    const renderRoster = (ul, team) => {
      ul.innerHTML = '';
      state.players
        .filter((p) => p.team === team)
        .forEach((p) => {
          const li = document.createElement('li');
          li.className = 'cn-game-player' + (p.id === state.myId ? ' is-me' : '');
          const name = document.createElement('span');
          name.className = 'name-with-avatar';
          if (window.avatarSystem) name.appendChild(window.avatarSystem.createEl(p.avatar, 22));
          const txt = document.createElement('span');
          txt.textContent = p.name + (p.id === state.myId ? ' (vous)' : '');
          name.appendChild(txt);
          const chip = document.createElement('span');
          chip.className = 'cn-role-chip' + (p.role === 'spymaster' ? ' is-spy' : '');
          chip.textContent = p.role === 'spymaster' ? 'Espion' : 'Agent';
          li.append(name, chip);
          ul.appendChild(li);
        });
    };
    renderRoster(cnGameListA, 'A');
    renderRoster(cnGameListB, 'B');

    const teamLabel = state.turnTeam === 'A' ? 'Équipe A' : 'Équipe B';
    if (state.phase === 'GAME_OVER') {
      const winLabel = state.winnerTeam === 'A' ? 'Équipe A' : 'Équipe B';
      cnTurnBox.textContent = state.winReason === 'assassin'
        ? `Assassin ! Victoire ${winLabel}`
        : `Victoire ${winLabel}`;
    } else {
      cnTurnBox.textContent = `Tour : ${teamLabel} · ${state.turnStep === 'CLUE' ? 'Indice' : 'Recherche'}`;
    }

    // Barre de contrôle selon rôle et étape
    const isMyTurn = state.myTeam === state.turnTeam;
    if (state.phase === 'GAME_OVER') {
      cnControlBar.innerHTML = `
        <span class="cn-clue-badge">
          ${state.winReason === 'assassin' ? 'L’Assassin a été révélé.' : 'Toutes les cartes ont été trouvées.'}
          <strong>Victoire ${state.winnerTeam === 'A' ? 'Équipe A' : 'Équipe B'}</strong>
        </span>
        ${state.isHost ? '<button id="cn-btn-rematch" class="btn btn-cn btn-sm btn-action">Rejouer</button>' : ''}
      `;
      const rematch = document.getElementById('cn-btn-rematch');
      if (rematch) rematch.addEventListener('click', () => send({ type: 'cn_start_game' }));
    } else if (state.turnStep === 'CLUE') {
      if (isMyTurn && state.myRole === 'spymaster') {
        cnControlBar.innerHTML = `
          <form id="cn-clue-form" class="cn-clue-form">
            <input id="cn-clue-word" type="text" maxlength="24" placeholder="1 mot-indice..." autocomplete="off" />
            <select id="cn-clue-count">
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4">4</option>
              <option value="5">5</option>
              <option value="6">6</option>
              <option value="7">7</option>
              <option value="8">8</option>
              <option value="9">9</option>
              <option value="0">∞</option>
            </select>
            <button type="submit" class="btn btn-cn btn-sm btn-action">Envoyer l’indice</button>
          </form>
        `;
        document.getElementById('cn-clue-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const w = document.getElementById('cn-clue-word').value.trim();
          const c = Number(document.getElementById('cn-clue-count').value);
          if (!w) return;
          send({ type: 'cn_give_clue', word: w, count: c });
        });
      } else {
        cnControlBar.innerHTML = `<span class="muted small">Le Maître-Espion de <strong>${teamLabel}</strong> prépare son indice...</span>`;
      }
    } else {
      const clueText = state.currentClue
        ? `Indice : <strong>${escapeHtml(state.currentClue.word)}</strong> (${state.currentClue.count})`
        : '';
      const canEnd = isMyTurn && state.myRole === 'agent' && state.guessesMade >= 1;
      cnControlBar.innerHTML = `
        <span class="cn-clue-badge">${clueText} · Essais restants : ${state.guessesLeft}</span>
        ${isMyTurn && state.myRole === 'agent'
          ? `<button id="cn-btn-end-turn" class="btn btn-ghost btn-xs" ${canEnd ? '' : 'disabled'}>Fin de tour</button>`
          : ''}
      `;
      const endBtn = document.getElementById('cn-btn-end-turn');
      if (endBtn) endBtn.addEventListener('click', () => send({ type: 'cn_end_turn' }));
    }

    // Grille 5×5
    const canGuess = state.phase === 'PLAYING' && state.turnStep === 'GUESS' && isMyTurn && state.myRole === 'agent';
    const boardKey = state.board.map((c) => c.word).join('|');
    const animateBoard = boardKey !== lastBoardKey;
    lastBoardKey = boardKey;

    cnBoard.innerHTML = '';
    state.board.forEach((card, idx) => {
      const btn = document.createElement('div');
      btn.setAttribute('role', 'button');
      btn.tabIndex = canGuess && !card.revealed ? 0 : -1;
      btn.className = 'cn-card';
      if (!animateBoard) btn.style.animation = 'none';
      btn.style.setProperty('--i', idx);

      const prepicks = Array.isArray(card.prepicks) ? card.prepicks : [];
      const iPrepicked = prepicks.some((p) => p.id === state.myId);

      if (card.revealed) {
        btn.classList.add('is-revealed', `rev-${card.role}`);
      } else {
        if (card.role) btn.classList.add(`spy-${card.role}`);
        if (prepicks.length > 0) btn.classList.add('has-prepick');
      }

      if (canGuess && !card.revealed) {
        btn.classList.add('is-clickable');
        // Clic sur la case = prepick / dé-prepick
        btn.addEventListener('click', () => send({ type: 'cn_toggle_prepick', index: card.index }));

        // Bouton ✓ Valider pour révéler la carte (affiché dès qu'elle est prepick)
        if (prepicks.length > 0) {
          const confirmBtn = document.createElement('button');
          confirmBtn.type = 'button';
          confirmBtn.className = 'cn-confirm-btn';
          confirmBtn.textContent = '✓';
          confirmBtn.title = 'Valider cette carte';
          confirmBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            send({ type: 'cn_reveal_card', index: card.index });
          });
          btn.appendChild(confirmBtn);
        }
      }

      const wordEl = document.createElement('span');
      wordEl.className = 'cn-card-word';
      wordEl.textContent = card.word;
      btn.appendChild(wordEl);

      if (card.revealed) {
        const status = document.createElement('span');
        status.className = 'cn-card-status';
        status.textContent =
          card.role === 'A' ? 'Équipe A' :
          card.role === 'B' ? 'Équipe B' :
          card.role === 'assassin' ? 'Assassin' : 'Neutre';
        btn.appendChild(status);
      } else {
        if (prepicks.length > 0) {
          const row = document.createElement('div');
          row.className = 'cn-prepick-row';
          prepicks.forEach((p) => {
            const tag = document.createElement('span');
            tag.className = 'cn-prepick-tag';
            tag.textContent = p.id === state.myId ? 'Vous' : p.name;
            row.appendChild(tag);
          });
          btn.appendChild(row);
        }
        if (card.role && !iPrepicked && prepicks.length === 0) {
          const badge = document.createElement('span');
          badge.className = 'cn-card-badge';
          badge.textContent = card.role === 'assassin' ? 'X' : card.role === 'neutral' ? '—' : card.role;
          btn.appendChild(badge);
        }
      }
      cnBoard.appendChild(btn);
    });

    // Journal clair : QUI a fait QUOI
    cnHistoryList.innerHTML = '';
    if (!state.history || state.history.length === 0) {
      cnHistoryList.innerHTML = '<li class="muted small">Aucune action pour l’instant.</li>';
    } else {
      const kindLabels = {
        A: 'Carte Équipe A',
        B: 'Carte Équipe B',
        neutral: 'Neutre (tour fini)',
        assassin: 'ASSASSIN !',
      };
      state.history.forEach((h) => {
        const li = document.createElement('li');
        li.className = `cn-feed-item feed-${h.kind}`;
        const tName = h.team === 'A' ? 'Éq. A' : 'Éq. B';
        if (h.action === 'clue') {
          li.innerHTML = `<strong>${escapeHtml(h.actor)}</strong> (${tName}) donne l’indice <strong>« ${escapeHtml(h.word)} » (${h.count})</strong>`;
        } else if (h.action === 'reveal') {
          const outcome = kindLabels[h.kind] || '';
          li.innerHTML = `<strong>${escapeHtml(h.actor)}</strong> (${tName}) choisit <strong>« ${escapeHtml(h.word)} »</strong><br/><span class="cn-feed-tag">${outcome}</span>`;
        } else {
          li.textContent = h.text || '';
        }
        cnHistoryList.appendChild(li);
      });
    }
  }

  // Navigation Hub <-> Codenames
  if (hubOpenCn) {
    hubOpenCn.addEventListener('click', () => {
      if (window.uxHelpers && !window.uxHelpers.requireName()) return;
      showOnly(cnHomeScreen);
    });
  }
  if (btnCnBackHub) {
    btnCnBackHub.addEventListener('click', () => {
      history.replaceState(null, '', location.pathname);
      showOnly(document.getElementById('screen-hub'));
    });
  }

  // Auto-open if ?cn=CODE
  const urlCn = new URLSearchParams(window.location.search).get('cn');
  if (urlCn) {
    cnInputCode.value = urlCn.toUpperCase().slice(0, 4);
    showOnly(cnHomeScreen);
  }

  const savedCn = loadSession();
  if (savedCn && savedCn.code && savedCn.token) {
    cnResumeInfo.textContent = `Salon ${savedCn.code}`;
    cnResumeBanner.classList.remove('hidden');
    if (urlCn) {
      connect(() => send({ type: 'cn_reconnect', code: savedCn.code, token: savedCn.token }));
    }
  }

  cnBtnResume.addEventListener('click', () => {
    const s = loadSession();
    if (!s) return;
    connect(() => send({ type: 'cn_reconnect', code: s.code, token: s.token }));
  });

  cnBtnCreate.addEventListener('click', () => {
    const name = window.uxHelpers ? window.uxHelpers.requireName(cnHomeError) : (localStorage.getItem('esquive_name') || '').trim();
    if (!name) return;
    connect(() => send({ type: 'cn_create_room', name, avatar: window.avatarSystem?.get() }));
  });

  cnBtnJoin.addEventListener('click', () => {
    const name = window.uxHelpers ? window.uxHelpers.requireName(cnHomeError) : (localStorage.getItem('esquive_name') || '').trim();
    if (!name) return;
    const code = cnInputCode.value.trim().toUpperCase();
    if (code.length < 4) {
      cnHomeError.textContent = 'Entrez un code à 4 caractères.';
      cnHomeError.classList.remove('hidden');
      return;
    }
    connect(() => send({ type: 'cn_join_room', code, name, avatar: window.avatarSystem?.get() }));
  });

  cnInputCode.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') cnBtnJoin.click();
  });

  cnBtnCopy.addEventListener('click', () => {
    const link = `${location.origin}${location.pathname}?cn=${state.code}`;
    navigator.clipboard?.writeText(link)
      .then(() => showToast('Lien Codenames copié.'))
      .catch(() => showToast(`Code : ${state.code}`));
  });

  function doCnLeave() {
    if (state) window.uxHelpers?.clearRosterCache(`cn_${state.code}`);
    send({ type: 'cn_leave_room' });
    clearSession();
    state = null;
    history.replaceState(null, '', location.pathname);
    showOnly(cnHomeScreen);
  }

  cnDropZones.forEach((zone) => {
    zone.addEventListener('dragover', (e) => {
      if (!state || !state.isHost || state.phase !== 'LOBBY') return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      zone.classList.add('is-drop-target');
    });
    zone.addEventListener('dragleave', (e) => {
      if (!zone.contains(e.relatedTarget)) {
        zone.classList.remove('is-drop-target');
      }
    });
    zone.addEventListener('drop', (e) => {
      if (!state || !state.isHost || state.phase !== 'LOBBY') return;
      e.preventDefault();
      zone.classList.remove('is-drop-target');
      const playerId = e.dataTransfer.getData('text/plain');
      if (!playerId) return;
      send({
        type: 'cn_move_player',
        playerId,
        team: zone.dataset.team,
        role: zone.dataset.role,
      });
    });
  });

  cnBtnLeave.addEventListener('click', doCnLeave);
  cnBtnGameLeave.addEventListener('click', doCnLeave);
  cnJoinASpy.addEventListener('click', () => send({ type: 'cn_set_team_role', team: 'A', role: 'spymaster' }));
  cnJoinAAgent.addEventListener('click', () => send({ type: 'cn_set_team_role', team: 'A', role: 'agent' }));
  cnJoinBSpy.addEventListener('click', () => send({ type: 'cn_set_team_role', team: 'B', role: 'spymaster' }));
  cnJoinBAgent.addEventListener('click', () => send({ type: 'cn_set_team_role', team: 'B', role: 'agent' }));
  cnBtnStart.addEventListener('click', () => send({ type: 'cn_start_game' }));
  cnBtnShuffleTeams?.addEventListener('click', () => send({ type: 'cn_randomize_teams' }));
  document.getElementById('cn-btn-add-bot-a')?.addEventListener('click', () => send({ type: 'cn_add_bot', team: 'A' }));
  document.getElementById('cn-btn-rm-bot-a')?.addEventListener('click', () => send({ type: 'cn_remove_bot', team: 'A' }));
  document.getElementById('cn-btn-add-bot-b')?.addEventListener('click', () => send({ type: 'cn_add_bot', team: 'B' }));
  document.getElementById('cn-btn-rm-bot-b')?.addEventListener('click', () => send({ type: 'cn_remove_bot', team: 'B' }));
  cnBtnGameLobby.addEventListener('click', () => send({ type: 'cn_back_to_lobby' }));
})();
