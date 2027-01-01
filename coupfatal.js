const stringSimilarity = require('string-similarity');
const questionsList = require('./questions.json');

const cfRooms = new Map();
let cfSeq = 1;

function makeId(prefix = 'cf') {
  return `${prefix}_${cfSeq++}_${Math.random().toString(36).slice(2, 6)}`;
}

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  } while (cfRooms.has(code));
  return code;
}

function normalize(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
}

function sanitizeName(name) {
  const cleaned = String(name || '').trim().slice(0, 18);
  return cleaned || `Joueur ${Math.floor(Math.random() * 90 + 10)}`;
}

function send(ws, payload) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(payload));
}

function broadcast(room, payload) {
  const raw = JSON.stringify(payload);
  for (const p of room.players.values()) {
    if (p.ws && p.ws.readyState === 1) p.ws.send(raw);
  }
}

function getPublicRooms() {
  const list = [];
  for (const room of cfRooms.values()) {
    if (room.isPublic && room.phase === 'LOBBY') {
      const host = room.players.get(room.hostId);
      list.push({
        code: room.code,
        hostName: host ? host.name : 'Anonyme',
        mode: room.mode,
        playerCount: room.players.size,
      });
    }
  }
  return list;
}

function broadcastPublicRooms(allClients) {
  const list = getPublicRooms();
  const raw = JSON.stringify({ type: 'cf_public_rooms', rooms: list });
  for (const ws of allClients) {
    if (ws.readyState === 1) ws.send(raw);
  }
}

const ALL_DIFFICULTIES = ['Facile', 'Moyen', 'Difficile', 'Expert'];

function sanitizeDifficulties(list) {
  if (!Array.isArray(list)) return [...ALL_DIFFICULTIES];
  const valid = Array.from(new Set(list.filter((d) => ALL_DIFFICULTIES.includes(d))));
  return valid.length > 0 ? valid : [...ALL_DIFFICULTIES];
}

function getFilteredQuestions(room) {
  const allowed = new Set(room.difficulties || ALL_DIFFICULTIES);
  const filtered = questionsList.filter((q) => allowed.has(q.difficulte));
  return filtered.length > 0 ? filtered : [...questionsList];
}

function drawQuestion(room) {
  if (room.questionsLeft.length === 0) room.questionsLeft = getFilteredQuestions(room);
  const idx = Math.floor(Math.random() * room.questionsLeft.length);
  const q = room.questionsLeft.splice(idx, 1)[0];
  return q;
}

function clearTimers(room) {
  if (room.interval) {
    clearInterval(room.interval);
    room.interval = null;
  }
  if (room.transitionTimeout) {
    clearTimeout(room.transitionTimeout);
    room.transitionTimeout = null;
  }
  if (room.botTimeout) {
    clearTimeout(room.botTimeout);
    room.botTimeout = null;
  }
}

function sanitizeAvatar(av) {
  const s = String(av || '').trim().toLowerCase().slice(0, 20);
  return /^[a-z0-9_-]+$/.test(s) ? s : 'kitsune';
}

function buildStateFor(room, player) {
  const isHost = player.id === room.hostId;
  const isPresenter = room.mode === 'presentateur' && isHost;
  const canSeeAnswer =
    room.phase === 'TRANSITION' ||
    room.phase === 'GAME_OVER' ||
    isPresenter;

  const playersList = Array.from(room.players.values()).map((p) => ({
    id: p.id,
    name: p.name,
    avatar: p.avatar || 'kitsune',
    time: p.time,
    score: p.score,
    eliminated: p.eliminated,
    isBot: !!p.isBot,
    connected: p.isBot ? true : p.connected !== false,
    isHost: p.id === room.hostId,
    isPresenter: room.mode === 'presentateur' && p.id === room.hostId,
    isActive: p.id === room.activePlayerId && room.phase === 'PLAYING',
  }));

  const activePlayer = room.activePlayerId ? room.players.get(room.activePlayerId) : null;
  const nextId = room.nextPlayerId;
  const nextPlayer = nextId ? room.players.get(nextId) : null;

  return {
    type: 'cf_state',
    code: room.code,
    hostId: room.hostId,
    myId: player.id,
    isHost,
    isPresenter,
    isEliminated: !!player.eliminated,
    phase: room.phase, // LOBBY | PLAYING | TRANSITION | GAME_OVER
    mode: room.mode,
    isPublic: room.isPublic,
    initialTime: room.initialTime,
    difficulties: room.difficulties || [...ALL_DIFFICULTIES],
    paused: room.paused,
    questionNumber: room.questionNumber,
    wrongAttempts: room.wrongAttempts,
    maxWrongAttempts: 3,
    question: room.currentQuestion ? room.currentQuestion.question : null,
    theme: room.currentQuestion ? room.currentQuestion.theme : null,
    difficulty: room.currentQuestion ? room.currentQuestion.difficulte : null,
    expectedAnswer: canSeeAnswer && room.currentQuestion ? room.currentQuestion.reponses[0] : null,
    activePlayerId: room.activePlayerId,
    activePlayerName: activePlayer ? activePlayer.name : null,
    nextPlayerName: nextPlayer ? nextPlayer.name : null,
    buzzerCountdown: room.buzzerCountdown,
    statusMessage: room.statusMessage,
    skipVotes: room.skipVotes.length,
    skipTotal: room.turnOrder.length,
    players: playersList,
    winnerText: room.winnerText,
  };
}

function broadcastState(room) {
  for (const p of room.players.values()) {
    send(p.ws, buildStateFor(room, p));
  }
}

function scheduleTransition(room, message, delayMs = 1700) {
  if (room.phase === 'TRANSITION' || room.phase === 'GAME_OVER') return;
  clearTimers(room);
  room.phase = 'TRANSITION';
  room.statusMessage = message;
  room.skipVotes = [];
  room.buzzerCountdown = 0;
  broadcastState(room);

  room.transitionTimeout = setTimeout(() => {
    if (cfRooms.has(room.code)) nextTurn(room);
  }, delayMs);
}

function checkEndCondition(room, msgFallback) {
  const alive = room.turnOrder.filter((id) => {
    const p = room.players.get(id);
    return p && !p.eliminated;
  });
  room.turnOrder = alive;

  if (room.mode !== 'presentateur' && alive.length === 1 && room.players.size > 1) {
    const w = room.players.get(alive[0]);
    clearTimers(room);
    room.phase = 'GAME_OVER';
    room.winnerText = `Victoire de ${w ? w.name : '???'}`;
    room.statusMessage = room.winnerText;
    broadcastState(room);
    return true;
  }
  if (alive.length === 0) {
    clearTimers(room);
    room.phase = 'GAME_OVER';
    room.winnerText = 'Partie terminée';
    room.statusMessage = msgFallback || 'Tous les joueurs sont éliminés.';
    broadcastState(room);
    return true;
  }
  return false;
}

function eliminatePlayer(room, playerId, reasonMsg) {
  const p = room.players.get(playerId);
  if (p) p.eliminated = true;
  room.turnOrder = room.turnOrder.filter((id) => id !== playerId);
  if (room.mode !== 'buzzer') {
    room.turnIndex = Math.max(-1, room.turnIndex - 1);
  }
  if (!checkEndCondition(room, reasonMsg)) {
    scheduleTransition(room, reasonMsg);
  }
}

function startClassicTimer(room) {
  if (room.interval) clearInterval(room.interval);
  room.interval = setInterval(() => {
    if (room.paused || room.phase !== 'PLAYING') return;
    const p = room.players.get(room.activePlayerId);
    if (!p) return;

    if (p.time > 0) {
      p.time -= 1;
      broadcast(room, {
        type: 'cf_tick',
        activePlayerId: p.id,
        time: p.time,
        score: p.score,
      });
    }

    if (p.time <= 0) {
      clearInterval(room.interval);
      room.interval = null;
      eliminatePlayer(room, p.id, `${p.name} est éliminé (temps écoulé).`);
    }
  }, 1000);
}

function startBuzzerCountdown(room) {
  if (room.interval) clearInterval(room.interval);
  room.buzzerCountdown = 5;
  broadcastState(room);

  room.interval = setInterval(() => {
    if (room.paused || room.phase !== 'PLAYING') return;
    room.buzzerCountdown -= 1;
    broadcast(room, { type: 'cf_buzzer_tick', countdown: room.buzzerCountdown });

    if (room.buzzerCountdown <= 0) {
      clearInterval(room.interval);
      room.interval = null;
      const p = room.players.get(room.activePlayerId);
      if (!p) {
        scheduleTransition(room, 'Temps écoulé.');
        return;
      }
      p.score -= 5;
      if (p.score <= -30) {
        eliminatePlayer(room, p.id, `${p.name} est éliminé (-30 pts).`);
      } else {
        scheduleTransition(room, `Trop lent — -5 pts pour ${p.name}.`);
      }
    }
  }, 1000);
}

function nextTurn(room) {
  clearTimers(room);
  room.phase = 'PLAYING';
  room.skipVotes = [];
  room.buzzerCountdown = 0;
  room.wrongAttempts = 0;
  room.statusMessage = '';
  room.nextPlayerId = null;

  if (room.turnOrder.length === 0) {
    checkEndCondition(room, 'Aucun joueur actif.');
    return;
  }

  if (room.mode === 'classique' || room.mode === 'presentateur') {
    room.turnIndex = (room.turnIndex + 1) % room.turnOrder.length;
    room.activePlayerId = room.turnOrder[room.turnIndex];
    if (room.turnOrder.length > 1) {
      room.nextPlayerId = room.turnOrder[(room.turnIndex + 1) % room.turnOrder.length];
    }
  } else {
    room.activePlayerId = null;
  }

  room.questionNumber += 1;
  room.currentQuestion = drawQuestion(room);
  broadcastState(room);

  if (room.mode !== 'buzzer' && room.activePlayerId) {
    startClassicTimer(room);
    const activeP = room.players.get(room.activePlayerId);
    if (activeP && activeP.isBot) {
      room.botTimeout = setTimeout(() => {
        if (room.phase === 'PLAYING' && !room.paused && room.activePlayerId === activeP.id) {
          scheduleTransition(room, `${activeP.name} passe son tour.`);
        }
      }, 2400);
    }
  }
}

function createRoom(hostPlayer, { mode, initialTime, isPublic }) {
  const code = makeCode();
  const safeMode = ['classique', 'buzzer', 'presentateur'].includes(mode) ? mode : 'classique';
  const safeTime = [30, 45, 60, 90, 120].includes(Number(initialTime)) ? Number(initialTime) : 60;
  const room = {
    code,
    hostId: hostPlayer.id,
    phase: 'LOBBY',
    mode: safeMode,
    initialTime: safeTime,
    difficulties: [...ALL_DIFFICULTIES],
    isPublic: !!isPublic,
    paused: false,
    players: new Map([[hostPlayer.id, hostPlayer]]),
    turnOrder: [],
    turnIndex: -1,
    activePlayerId: null,
    nextPlayerId: null,
    questionNumber: 0,
    wrongAttempts: 0,
    currentQuestion: null,
    questionsLeft: [...questionsList],
    skipVotes: [],
    buzzerCountdown: 0,
    statusMessage: '',
    winnerText: '',
    interval: null,
    transitionTimeout: null,
    botTimeout: null,
    cleanupTimeout: null,
  };
  cfRooms.set(code, room);
  return room;
}

function scheduleCleanup(room) {
  const aliveSockets = Array.from(room.players.values()).filter((p) => p.connected !== false);
  if (aliveSockets.length > 0) {
    if (room.cleanupTimeout) {
      clearTimeout(room.cleanupTimeout);
      room.cleanupTimeout = null;
    }
    return;
  }
  if (!room.cleanupTimeout) {
    room.cleanupTimeout = setTimeout(() => {
      clearTimers(room);
      cfRooms.delete(room.code);
    }, 5 * 60 * 1000);
  }
}

function leaveCfRoom(ws, allClients) {
  const meta = ws._cfMeta;
  if (!meta || !meta.code) return;
  const room = cfRooms.get(meta.code);
  ws._cfMeta = null;
  if (!room) return;

  const p = room.players.get(meta.playerId);
  const name = p ? p.name : 'Un joueur';
  room.players.delete(meta.playerId);
  room.skipVotes = room.skipVotes.filter((id) => id !== meta.playerId);
  room.turnOrder = room.turnOrder.filter((id) => id !== meta.playerId);

  if (room.players.size === 0) {
    clearTimers(room);
    if (room.cleanupTimeout) clearTimeout(room.cleanupTimeout);
    cfRooms.delete(room.code);
    broadcastPublicRooms(allClients);
    return;
  }

  if (room.hostId === meta.playerId) {
    const next = Array.from(room.players.values()).find((pl) => pl.connected !== false) || room.players.values().next().value;
    room.hostId = next.id;
  }

  if (room.phase === 'PLAYING' && room.activePlayerId === meta.playerId) {
    room.turnIndex = Math.max(-1, room.turnIndex - 1);
    if (!checkEndCondition(room, `${name} a quitté la partie.`)) {
      scheduleTransition(room, `${name} a quitté la partie. Question suivante...`, 1200);
    }
  } else {
    broadcastState(room);
  }
  broadcastPublicRooms(allClients);
}

function disconnectCfSocket(ws) {
  const meta = ws._cfMeta;
  if (!meta || !meta.code) return;
  const room = cfRooms.get(meta.code);
  ws._cfMeta = null;
  if (!room) return;
  const p = room.players.get(meta.playerId);
  if (!p || p.ws !== ws) return;
  p.connected = false;
  p.ws = null;
  scheduleCleanup(room);
  broadcastState(room);
}

function handleMessage(ws, msg, allClients) {
  if (!msg || typeof msg.type !== 'string' || !msg.type.startsWith('cf_')) return false;

  if (msg.type === 'cf_list_public') {
    send(ws, { type: 'cf_public_rooms', rooms: getPublicRooms() });
    return true;
  }

  if (msg.type === 'cf_reconnect') {
    const code = String(msg.code || '').trim().toUpperCase();
    const token = String(msg.token || '').trim();
    const room = cfRooms.get(code);
    if (!room || !token) {
      send(ws, { type: 'cf_session_invalid' });
      return true;
    }
    const existing = Array.from(room.players.values()).find((p) => p.token === token);
    if (!existing) {
      send(ws, { type: 'cf_session_invalid' });
      return true;
    }
    if (existing.ws && existing.ws !== ws) {
      try { existing.ws.close(); } catch {}
    }
    existing.ws = ws;
    existing.connected = true;
    ws._cfMeta = { code: room.code, playerId: existing.id };
    if (room.cleanupTimeout) {
      clearTimeout(room.cleanupTimeout);
      room.cleanupTimeout = null;
    }
    send(ws, { type: 'cf_joined', code: room.code, playerId: existing.id, token: existing.token, reconnected: true });
    broadcastState(room);
    return true;
  }

  if (msg.type === 'cf_create_room') {
    leaveCfRoom(ws, allClients);
    const id = makeId('cfp');
    const token = makeId('cft');
    const time = [30, 45, 60, 90, 120].includes(Number(msg.initialTime)) ? Number(msg.initialTime) : 60;
    const player = {
      id,
      token,
      name: sanitizeName(msg.name),
      avatar: sanitizeAvatar(msg.avatar),
      time,
      score: 0,
      eliminated: false,
      connected: true,
      ws,
    };
    const room = createRoom(player, {
      mode: msg.mode,
      initialTime: time,
      isPublic: msg.isPublic,
    });
    ws._cfMeta = { code: room.code, playerId: id };
    send(ws, { type: 'cf_joined', code: room.code, playerId: id, token });
    broadcastState(room);
    broadcastPublicRooms(allClients);
    return true;
  }

  if (msg.type === 'cf_join_room') {
    const code = String(msg.code || '').trim().toUpperCase();
    const room = cfRooms.get(code);
    if (!room) {
      send(ws, { type: 'cf_error', message: `Salon « ${code} » introuvable.` });
      return true;
    }
    if (room.players.size >= 16) {
      send(ws, { type: 'cf_error', message: 'Ce salon est complet.' });
      return true;
    }
    leaveCfRoom(ws, allClients);
    const id = makeId('cfp');
    const token = makeId('cft');
    const player = {
      id,
      token,
      name: sanitizeName(msg.name),
      avatar: sanitizeAvatar(msg.avatar),
      time: room.initialTime,
      score: 0,
      eliminated: room.phase !== 'LOBBY',
      connected: true,
      ws,
    };
    room.players.set(id, player);
    ws._cfMeta = { code: room.code, playerId: id };
    send(ws, { type: 'cf_joined', code: room.code, playerId: id, token });
    broadcastState(room);
    broadcastPublicRooms(allClients);
    return true;
  }

  const meta = ws._cfMeta;
  if (!meta || !meta.code) return true;
  const room = cfRooms.get(meta.code);
  if (!room) return true;
  const player = room.players.get(meta.playerId);
  if (!player) return true;
  const isHost = room.hostId === player.id;

  if (msg.type === 'cf_set_avatar') {
    player.avatar = sanitizeAvatar(msg.avatar);
    broadcastState(room);
    return true;
  }

  if (msg.type === 'cf_leave_room') {
    leaveCfRoom(ws, allClients);
    return true;
  }

  if (msg.type === 'cf_update_settings' && isHost && room.phase === 'LOBBY') {
    if (['classique', 'buzzer', 'presentateur'].includes(msg.mode)) room.mode = msg.mode;
    if ([30, 45, 60, 90, 120].includes(Number(msg.initialTime))) {
      room.initialTime = Number(msg.initialTime);
      for (const p of room.players.values()) p.time = room.initialTime;
    }
    if (typeof msg.isPublic === 'boolean') room.isPublic = msg.isPublic;
    if (Array.isArray(msg.difficulties)) {
      const clean = sanitizeDifficulties(msg.difficulties);
      room.difficulties = clean;
      room.questionsLeft = getFilteredQuestions(room);
    }
    broadcastState(room);
    broadcastPublicRooms(allClients);
    return true;
  }

  if (msg.type === 'cf_kick' && isHost) {
    const target = room.players.get(msg.targetId);
    if (target && target.id !== room.hostId) {
      send(target.ws, { type: 'cf_kicked' });
      const fakeWs = { _cfMeta: { code: room.code, playerId: target.id } };
      leaveCfRoom(fakeWs, allClients);
    }
    return true;
  }

  if (msg.type === 'cf_add_bot' && ws._isAdmin && isHost && room.phase === 'LOBBY') {
    if (room.players.size >= 16) return true;
    const botId = makeId('cfbot');
    const num = Array.from(room.players.values()).filter((p) => p.isBot).length + 1;
    room.players.set(botId, {
      id: botId,
      token: makeId('cft'),
      name: `Bot ${num}`,
      avatar: 'ghost',
      time: room.initialTime,
      score: 0,
      eliminated: false,
      isBot: true,
      connected: true,
      ws: null,
    });
    broadcastState(room);
    broadcastPublicRooms(allClients);
    return true;
  }

  if (msg.type === 'cf_remove_bot' && ws._isAdmin && isHost && room.phase === 'LOBBY') {
    const bot = Array.from(room.players.values()).reverse().find((p) => p.isBot);
    if (bot) {
      room.players.delete(bot.id);
      broadcastState(room);
      broadcastPublicRooms(allClients);
    }
    return true;
  }

  if (msg.type === 'cf_start_game' && isHost) {
    const contenders = Array.from(room.players.values()).filter((p) => {
      if (room.mode === 'presentateur' && p.id === room.hostId) return false;
      return true;
    });
    if (room.mode === 'presentateur' && contenders.length < 1) {
      send(ws, { type: 'cf_error', message: 'Il faut au moins un joueur en plus du présentateur.' });
      return true;
    }
    for (const p of room.players.values()) {
      p.time = room.initialTime;
      p.score = 0;
      p.eliminated = false;
    }
    room.turnOrder = contenders.map((p) => p.id).sort(() => Math.random() - 0.5);
    room.turnIndex = -1;
    room.questionNumber = 0;
    room.paused = false;
    room.winnerText = '';
    room.questionsLeft = getFilteredQuestions(room);
    broadcastPublicRooms(allClients);
    nextTurn(room);
    return true;
  }

  if (msg.type === 'cf_toggle_pause' && isHost && room.phase === 'PLAYING') {
    room.paused = !room.paused;
    broadcastState(room);
    return true;
  }

  if (msg.type === 'cf_buzz' && room.phase === 'PLAYING' && room.mode === 'buzzer') {
    if (room.paused || room.activePlayerId !== null || player.eliminated) return true;
    if (!room.turnOrder.includes(player.id)) return true;
    room.activePlayerId = player.id;
    room.statusMessage = `${player.name} a buzzé !`;
    startBuzzerCountdown(room);
    return true;
  }

  if (msg.type === 'cf_typing' && room.phase === 'PLAYING' && room.activePlayerId === player.id) {
    const text = String(msg.text || '').slice(0, 60);
    for (const p of room.players.values()) {
      if (p.id !== player.id) {
        send(p.ws, { type: 'cf_opponent_typing', name: player.name, text });
      }
    }
    return true;
  }

  if (msg.type === 'cf_answer' && room.phase === 'PLAYING' && room.activePlayerId === player.id && !room.paused) {
    const guess = normalize(msg.answer);
    if (!guess) return true;
    const expected = room.currentQuestion ? room.currentQuestion.reponses : [];
    const ok = expected.some((rep) => stringSimilarity.compareTwoStrings(guess, normalize(rep)) > 0.78);

    if (ok) {
      if (room.mode === 'buzzer') {
        clearInterval(room.interval);
        player.score += 10;
        if (player.score >= 50) {
          clearTimers(room);
          room.phase = 'GAME_OVER';
          room.winnerText = `${player.name} atteint 50 pts et gagne !`;
          room.statusMessage = room.winnerText;
          broadcastState(room);
          return true;
        }
        scheduleTransition(room, `Bonne réponse de ${player.name} (+10 pts).`);
      } else {
        scheduleTransition(room, `Bonne réponse de ${player.name} !`);
      }
    } else {
      if (room.mode === 'buzzer') {
        clearInterval(room.interval);
        player.score -= 5;
        if (player.score <= -30) {
          eliminatePlayer(room, player.id, `${player.name} est éliminé (-30 pts).`);
        } else {
          scheduleTransition(room, `Mauvaise réponse — -5 pts pour ${player.name}.`);
        }
      } else {
        room.wrongAttempts += 1;
        if (room.wrongAttempts >= 3) {
          scheduleTransition(room, `3 erreurs de ${player.name} — question comptée fausse.`);
        } else {
          const left = 3 - room.wrongAttempts;
          send(ws, {
            type: 'cf_wrong_answer',
            attempts: room.wrongAttempts,
            maxAttempts: 3,
            message: `Faux — ${left} essai${left > 1 ? 's' : ''} restant${left > 1 ? 's' : ''}.`,
          });
        }
      }
    }
    return true;
  }

  if (msg.type === 'cf_judge' && room.mode === 'presentateur' && isHost && room.phase === 'PLAYING' && !room.paused) {
    const active = room.players.get(room.activePlayerId);
    const label = active ? active.name : 'Le joueur';
    if (msg.correct) {
      scheduleTransition(room, `Validé par le présentateur pour ${label}.`);
    } else {
      scheduleTransition(room, `Refusé pour ${label}.`);
    }
    return true;
  }

  if (msg.type === 'cf_skip' && room.phase === 'PLAYING' && !room.paused) {
    if (room.mode === 'buzzer') {
      if (room.activePlayerId !== null) return true;
      if (!room.skipVotes.includes(player.id)) {
        room.skipVotes.push(player.id);
        if (room.skipVotes.length > room.turnOrder.length / 2) {
          scheduleTransition(room, 'Majorité atteinte — question passée.');
        } else {
          broadcastState(room);
        }
      }
    } else if (player.id === room.activePlayerId || isHost) {
      scheduleTransition(room, 'Question passée.');
    }
    return true;
  }

  if (msg.type === 'cf_back_to_lobby' && isHost) {
    clearTimers(room);
    room.phase = 'LOBBY';
    room.paused = false;
    room.activePlayerId = null;
    room.currentQuestion = null;
    room.winnerText = '';
    for (const p of room.players.values()) {
      p.time = room.initialTime;
      p.score = 0;
      p.eliminated = false;
    }
    broadcastState(room);
    broadcastPublicRooms(allClients);
    return true;
  }

  return true;
}

module.exports = {
  handleMessage,
  disconnectCfSocket,
  leaveCfRoom,
  hasRoom: (code) => cfRooms.has(String(code || '').trim().toUpperCase()),
  getRoomCount: () => cfRooms.size,
};
