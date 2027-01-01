const express = require('express');
const http = require('http');
const path = require('path');
const { WebSocketServer } = require('ws');
const coupFatal = require('./coupfatal');
const codenames = require('./codenames');

const PORT = process.env.PORT || 3000;
const ADMIN_CODE = process.env.ADMIN_CODE || 'admin';

const WORD_BANK = [
  'Iceberg', 'Parapluie', 'Ascenseur', 'Brosse à dents', 'Réveil', 'Valise', 'Coussin', 'Lunettes',
  'Miroir', 'Vélo', 'Télécommande', 'Cafetière', 'Hamac', 'Bougie', 'Cadenas', 'Boussole',
  'Échelle', 'Jumelles', 'Thermomètre', 'Sac à dos', 'Canapé', 'Ampoule', 'Horloge', 'Montre',
  'Écouteurs', 'Imprimante', 'Aspirateur', 'Tondeuse', 'Ventilateur', 'Batterie',
  'Croissant', 'Raclette', 'Pizza', 'Chocolat', 'Sushi', 'Crêpe', 'Fromage', 'Baguette',
  'Pop-corn', 'Glace', 'Citron', 'Pastèque', 'Spaghetti', 'Burger', 'Caramel', 'Miel',
  'Café', 'Couscous', 'Gaufre', 'Fraise', 'Avocat', 'Tacos', 'Fondue', 'Guimauve',
  'Aéroport', 'Bibliothèque', 'Piscine', 'Plage', 'Cinéma', 'Musée', 'Hôpital', 'Montagne',
  'Désert', 'Phare', 'Château', 'Gare', 'Supermarché', 'Parc d’attractions', 'Stade', 'Igloo',
  'Volcan', 'Cascade', 'Cimetière', 'Sauna', 'Cirque', 'Zoo', 'Boulangerie', 'Métro',
  'Pingouin', 'Caméléon', 'Girafe', 'Pieuvre', 'Hérisson', 'Flamant rose', 'Koala', 'Requin',
  'Kangourou', 'Dauphin', 'Hibou', 'Paon', 'Paresseux', 'Crocodile', 'Papillon', 'Escargot',
  'Panda', 'Lama', 'Autruche', 'Moustique', 'Fourmi', 'Aigle', 'Loup', 'Ours polaire',
  'Pompier', 'Dentiste', 'Astronaute', 'Magicien', 'Cuisinier', 'Détective', 'Pilote', 'Photographe',
  'Surf', 'Karaoké', 'Camping', 'Pêche', 'Bowling', 'Jardinage', 'Yoga', 'Échecs',
  'Plongée', 'Ski', 'Théâtre', 'Randonnée', 'Jonglage', 'Tango', 'Escalade',
  'Arc-en-ciel', 'Orage', 'Neige', 'Tornade', 'Éclipse', 'Brouillard', 'Comète', 'Cactus',
  'Foudre', 'Océan', 'Forêt', 'Marée', 'Flocon', 'Coucher de soleil',
  'Anniversaire', 'Sommeil', 'Secret', 'Silence', 'Rêve', 'Fantôme', 'Pirate', 'Dragon',
  'Vampire', 'Robot', 'Ninja', 'Sirène', 'Trésor', 'Labyrinthe', 'Pyramide', 'Sablier',
  'Carnaval', 'Embouteillage', 'Vacances', 'Cadeau', 'Photocopie', 'Tatouage', 'Feu d’artifice', 'Bricolage',
];

const RANDOM_TRAP_WORDS = [
  'eau', 'feu', 'rouge', 'bleu', 'noir', 'blanc', 'grand', 'petit', 'maison', 'rue',
  'main', 'tete', 'pied', 'jour', 'nuit', 'soleil', 'lune', 'table', 'chaise', 'porte',
  'voiture', 'train', 'avion', 'mer', 'ciel', 'terre', 'arbre', 'fleur', 'pain', 'sucre',
  'chaud', 'froid', 'rapide', 'lent', 'bruit', 'musique', 'temps', 'argent', 'papier', 'bois',
  'verre', 'metal', 'rond', 'carre', 'animal', 'manger', 'boire', 'dormir', 'courir', 'voler',
  'jouer', 'rire', 'travail', 'ecole', 'ville', 'pays', 'hiver', 'ete', 'pluie', 'vent',
  'sport', 'ballon', 'livre', 'film', 'photo', 'ecran', 'telephone', 'sac', 'boite', 'lit',
];

const app = express();
app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (_req, res) => {
  res.json({ ok: true, rooms: rooms.size, cfRooms: coupFatal.getRoomCount(), cnRooms: codenames.getRoomCount() });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const rooms = new Map();
let nextId = 1;

function makeId(prefix = 'p') {
  return `${prefix}_${nextId++}_${Math.random().toString(36).slice(2, 6)}`;
}

function makeRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
  } while (rooms.has(code));
  return code;
}

function sanitizeName(name) {
  const cleaned = String(name || '').trim().slice(0, 18);
  return cleaned || `Joueur ${Math.floor(Math.random() * 90 + 10)}`;
}

function normalizeTrapWord(word) {
  return String(word || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 32);
}

function pickNextWord(room) {
  const available = WORD_BANK.filter((w) => !room.usedWords.has(normalizeTrapWord(w)));
  if (available.length === 0) {
    room.usedWords.clear();
    return WORD_BANK[Math.floor(Math.random() * WORD_BANK.length)];
  }
  return available[Math.floor(Math.random() * available.length)];
}

function send(ws, payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function getTeamPlayers(room, teamKey) {
  return Array.from(room.players.values()).filter((p) => p.team === teamKey);
}

function pickBalancedTeam(room) {
  const a = getTeamPlayers(room, 'A').length;
  const b = getTeamPlayers(room, 'B').length;
  return a <= b ? 'A' : 'B';
}

function createRoom(hostPlayer) {
  const code = makeRoomCode();
  const room = {
    code,
    hostId: hostPlayer.id,
    phase: 'LOBBY', // LOBBY | TRAP_PHASE | GUESS_PHASE | ROUND_RESULT | GAME_OVER
    settings: {
      banCount: 5,
      trapDuration: 30,
      guessDuration: 60,
      targetScore: 5, // 0 = infini
      trapScoreMode: 'opp', // 'opp' (+1 Équipe Adverse) | 'none' (0 point)
    },
    teams: {
      A: { name: 'Équipe A', score: 0, speakerQueue: [], lastSpeakerId: null },
      B: { name: 'Équipe B', score: 0, speakerQueue: [], lastSpeakerId: null },
    },
    players: new Map([[hostPlayer.id, hostPlayer]]),
    roundNumber: 0,
    activeTeam: 'A',
    speakerId: null,
    targetWord: '',
    bannedWords: [], // toujours normalisés (minuscules, sans accents, trimés)
    usedWords: new Set(),
    timerEnd: 0,
    timerRemaining: 0,
    roundOutcome: null,
    history: [],
    tickInterval: null,
    botTimeout: null,
    cleanupTimeout: null,
  };
  rooms.set(code, room);
  return room;
}

function getRoleForPlayer(room, player) {
  if (!player) return 'spectator';
  if (room.phase === 'LOBBY' || room.phase === 'GAME_OVER') return 'lobby';
  if (player.team !== room.activeTeam) return 'trap';
  if (player.id === room.speakerId) return 'speaker';
  return 'guesser';
}

function sanitizeAvatar(av) {
  const s = String(av || '').trim().toLowerCase().slice(0, 20);
  return /^[a-z0-9_-]+$/.test(s) ? s : 'kitsune';
}

function buildStateForPlayer(room, player) {
  const role = getRoleForPlayer(room, player);
  const playersList = Array.from(room.players.values()).map((p) => ({
    id: p.id,
    name: p.name,
    avatar: p.avatar || 'kitsune',
    team: p.team,
    isBot: !!p.isBot,
    connected: p.isBot ? true : p.connected !== false,
    isHost: p.id === room.hostId,
    isSpeaker: p.id === room.speakerId && room.phase !== 'LOBBY' && room.phase !== 'GAME_OVER',
  }));

  const speaker = room.players.get(room.speakerId);

  // Sécurité stricte par rôle et état
  const canSeeWord =
    room.phase === 'ROUND_RESULT' ||
    room.phase === 'GAME_OVER' ||
    role === 'trap' ||
    (role === 'speaker' && room.phase === 'GUESS_PHASE');

  const canSeeBanned =
    room.phase === 'ROUND_RESULT' ||
    room.phase === 'GAME_OVER' ||
    role === 'trap';

  const timedPhase = room.phase === 'TRAP_PHASE' || room.phase === 'GUESS_PHASE';
  const timeLeft = timedPhase
    ? Math.max(0, Math.ceil((room.timerEnd - Date.now()) / 1000))
    : room.timerRemaining;

  return {
    type: 'state',
    code: room.code,
    hostId: room.hostId,
    myId: player.id,
    myRole: role,
    phase: room.phase,
    settings: room.settings,
    teams: {
      A: { name: room.teams.A.name, score: room.teams.A.score },
      B: { name: room.teams.B.name, score: room.teams.B.score },
    },
    players: playersList,
    roundNumber: room.roundNumber,
    activeTeam: room.activeTeam,
    speakerId: room.speakerId,
    speakerName: speaker ? speaker.name : '',
    targetWord: canSeeWord ? room.targetWord : null,
    bannedWords: canSeeBanned ? room.bannedWords : [],
    bannedCountTarget: room.settings.banCount,
    bannedCountCurrent: room.bannedWords.length,
    timeLeft,
    roundOutcome: room.phase === 'ROUND_RESULT' || room.phase === 'GAME_OVER' ? room.roundOutcome : null,
    history: room.history.slice(-6).reverse(),
  };
}

function broadcastState(room) {
  for (const p of room.players.values()) {
    send(p.ws, buildStateForPlayer(room, p));
  }
}

function stopTimers(room) {
  if (room.tickInterval) {
    clearInterval(room.tickInterval);
    room.tickInterval = null;
  }
  if (room.botTimeout) {
    clearTimeout(room.botTimeout);
    room.botTimeout = null;
  }
}

function startPhaseTimer(room, durationSeconds, onExpire) {
  if (room.tickInterval) {
    clearInterval(room.tickInterval);
    room.tickInterval = null;
  }
  room.timerEnd = Date.now() + durationSeconds * 1000;
  room.timerRemaining = durationSeconds;
  room.tickInterval = setInterval(() => {
    const left = Math.max(0, Math.ceil((room.timerEnd - Date.now()) / 1000));
    if (left !== room.timerRemaining) {
      room.timerRemaining = left;
      if (left <= 0) {
        clearInterval(room.tickInterval);
        room.tickInterval = null;
        onExpire();
      } else {
        for (const p of room.players.values()) {
          send(p.ws, { type: 'tick', timeLeft: left, phase: room.phase });
        }
      }
    }
  }, 200);
}

function autoCompleteBannedWords(room) {
  const normTarget = normalizeTrapWord(room.targetWord);
  while (room.bannedWords.length < room.settings.banCount) {
    const pool = RANDOM_TRAP_WORDS.filter(
      (w) => w !== normTarget && !room.bannedWords.includes(w)
    );
    if (pool.length === 0) break;
    room.bannedWords.push(pool[Math.floor(Math.random() * pool.length)]);
  }
}

function enterGuessPhase(room) {
  if (room.phase !== 'TRAP_PHASE') return;
  if (room.botTimeout) {
    clearTimeout(room.botTimeout);
    room.botTimeout = null;
  }
  if (room.bannedWords.length === 0) {
    autoCompleteBannedWords(room);
  }
  room.phase = 'GUESS_PHASE';
  startPhaseTimer(room, room.settings.guessDuration, () => {
    endRound(room, { winnerTeam: null, reason: 'timeout' });
  });
  broadcastState(room);
}

function scheduleBotTraps(room) {
  const oppTeam = room.activeTeam === 'A' ? 'B' : 'A';
  const oppPlayers = getTeamPlayers(room, oppTeam);
  const onlyBots = oppPlayers.length > 0 && oppPlayers.every((p) => p.isBot);
  if (!onlyBots) return;

  const step = () => {
    if (room.phase !== 'TRAP_PHASE') return;
    if (room.bannedWords.length >= room.settings.banCount) {
      room.botTimeout = setTimeout(() => {
        if (room.phase === 'TRAP_PHASE') enterGuessPhase(room);
      }, 500);
      return;
    }
    const normTarget = normalizeTrapWord(room.targetWord);
    const pool = RANDOM_TRAP_WORDS.filter((w) => w !== normTarget && !room.bannedWords.includes(w));
    if (pool.length === 0) {
      enterGuessPhase(room);
      return;
    }
    room.bannedWords.push(pool[Math.floor(Math.random() * pool.length)]);
    broadcastState(room);
    room.botTimeout = setTimeout(step, 450);
  };
  room.botTimeout = setTimeout(step, 500);
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickRandomSpeaker(room, teamKey) {
  const teamPlayers = getTeamPlayers(room, teamKey);
  const validIds = new Set(teamPlayers.map((p) => p.id));
  const team = room.teams[teamKey];

  // Garde seulement les joueurs encore présents dans l'équipe
  team.speakerQueue = team.speakerQueue.filter((id) => validIds.has(id));

  // Si le sac est vide, on remélange aléatoirement toute l'équipe
  if (team.speakerQueue.length === 0) {
    let shuffled = shuffleArray(teamPlayers.map((p) => p.id));
    if (shuffled.length > 1 && shuffled[0] === team.lastSpeakerId) {
      [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
    }
    team.speakerQueue = shuffled;
  }

  const nextId = team.speakerQueue.shift();
  team.lastSpeakerId = nextId;
  return room.players.get(nextId);
}

function startTrapPhase(room, forceSwapTeam = false) {
  stopTimers(room);

  const countA = getTeamPlayers(room, 'A').length;
  const countB = getTeamPlayers(room, 'B').length;
  if (countA < 2 || countB < 2) {
    return { error: 'Il faut au moins 2 joueurs par équipe.' };
  }

  if (forceSwapTeam) {
    room.activeTeam = room.activeTeam === 'A' ? 'B' : 'A';
  }

  const speaker = pickRandomSpeaker(room, room.activeTeam);

  room.roundNumber += 1;
  room.speakerId = speaker.id;
  room.targetWord = pickNextWord(room);
  room.usedWords.add(normalizeTrapWord(room.targetWord));
  room.bannedWords = [];
  room.roundOutcome = null;
  room.phase = 'TRAP_PHASE';

  startPhaseTimer(room, room.settings.trapDuration, () => {
    if (room.phase === 'TRAP_PHASE') {
      if (room.bannedWords.length < room.settings.banCount) {
        autoCompleteBannedWords(room);
      }
      enterGuessPhase(room);
    }
  });

  broadcastState(room);
  scheduleBotTraps(room);
  return { ok: true };
}

function endRound(room, { winnerTeam, reason, buzzedWord = null, buzzerName = null }) {
  if (room.phase !== 'GUESS_PHASE') return;
  stopTimers(room);

  room.timerRemaining = Math.max(0, Math.ceil((room.timerEnd - Date.now()) / 1000));
  if (winnerTeam) {
    room.teams[winnerTeam].score += 1;
  }

  room.roundOutcome = {
    winnerTeam,
    reason, // 'found' | 'trapped' | 'timeout'
    buzzedWord,
    buzzerName,
  };

  room.history.push({
    round: room.roundNumber,
    targetWord: room.targetWord,
    activeTeam: room.activeTeam,
    winnerTeam,
    reason,
    bannedWords: [...room.bannedWords],
  });

  const target = room.settings.targetScore;
  if (target > 0 && (room.teams.A.score >= target || room.teams.B.score >= target)) {
    room.phase = 'GAME_OVER';
  } else {
    room.phase = 'ROUND_RESULT';
  }

  broadcastState(room);
}

function resetToLobby(room) {
  stopTimers(room);
  room.phase = 'LOBBY';
  room.roundNumber = 0;
  room.activeTeam = 'A';
  room.speakerId = null;
  room.targetWord = '';
  room.bannedWords = [];
  room.roundOutcome = null;
  room.history = [];
  room.teams.A.score = 0;
  room.teams.B.score = 0;
  room.teams.A.speakerQueue = [];
  room.teams.B.speakerQueue = [];
  room.teams.A.lastSpeakerId = null;
  room.teams.B.lastSpeakerId = null;
  room.usedWords.clear();
  broadcastState(room);
}

function scheduleRoomCleanupIfEmpty(room) {
  const connected = Array.from(room.players.values()).filter((p) => p.connected !== false);
  if (connected.length > 0) {
    if (room.cleanupTimeout) {
      clearTimeout(room.cleanupTimeout);
      room.cleanupTimeout = null;
    }
    return;
  }
  if (!room.cleanupTimeout) {
    // Garde le salon actif 5 minutes pour permettre une reconnexion
    room.cleanupTimeout = setTimeout(() => {
      stopTimers(room);
      rooms.delete(room.code);
    }, 5 * 60 * 1000);
  }
}

function disconnectSocket(ws) {
  const { roomCode, playerId } = ws._meta || {};
  if (!roomCode) return;
  const room = rooms.get(roomCode);
  ws._meta = {};
  if (!room) return;
  const player = room.players.get(playerId);
  if (!player || player.ws !== ws) return;

  player.connected = false;
  player.ws = null;
  scheduleRoomCleanupIfEmpty(room);
  broadcastState(room);
}

function leaveRoom(ws) {
  const { roomCode, playerId } = ws._meta || {};
  if (!roomCode) return;
  const room = rooms.get(roomCode);
  ws._meta = {};
  if (!room) return;

  room.players.delete(playerId);
  const remaining = Array.from(room.players.values());
  if (remaining.length === 0) {
    if (room.cleanupTimeout) clearTimeout(room.cleanupTimeout);
    stopTimers(room);
    rooms.delete(roomCode);
    return;
  }

  if (room.hostId === playerId) {
    const nextHost = remaining.find((p) => p.connected !== false) || remaining[0];
    room.hostId = nextHost.id;
  }

  if ((room.phase === 'TRAP_PHASE' || room.phase === 'GUESS_PHASE') && room.speakerId === playerId) {
    stopTimers(room);
    room.phase = 'LOBBY';
    room.targetWord = '';
    room.bannedWords = [];
  }

  scheduleRoomCleanupIfEmpty(room);
  broadcastState(room);
}

wss.on('connection', (ws) => {
  ws._meta = {};
  ws._cfMeta = null;
  ws._cnMeta = null;
  ws._isAdmin = false;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'admin_auth') {
      if (String(msg.code || '').trim() === ADMIN_CODE) {
        ws._isAdmin = true;
        send(ws, { type: 'admin_status', isAdmin: true });
      } else {
        send(ws, { type: 'admin_status', isAdmin: false, error: 'Code admin invalide.' });
      }
      return;
    }
    if (msg.type === 'admin_logout') {
      ws._isAdmin = false;
      send(ws, { type: 'admin_status', isAdmin: false });
      return;
    }

    if (msg.type === 'resolve_room') {
      const code = String(msg.code || '').trim().toUpperCase();
      if (code.length < 4) {
        send(ws, { type: 'room_resolved', game: null, code, error: 'Entrez un code à 4 caractères.' });
        return;
      }
      if (rooms.has(code)) {
        send(ws, { type: 'room_resolved', game: 'esquive', code });
      } else if (coupFatal.hasRoom(code)) {
        send(ws, { type: 'room_resolved', game: 'coupfatal', code });
      } else if (codenames.hasRoom(code)) {
        send(ws, { type: 'room_resolved', game: 'codenames', code });
      } else {
        send(ws, { type: 'room_resolved', game: null, code, error: `Aucun salon trouvé pour « ${code} ».` });
      }
      return;
    }

    if (coupFatal.handleMessage(ws, msg, wss.clients)) return;
    if (codenames.handleMessage(ws, msg)) return;

    if (msg.type === 'reconnect') {
      const code = String(msg.code || '').trim().toUpperCase();
      const token = String(msg.token || '').trim();
      const room = rooms.get(code);
      if (!room || !token) {
        send(ws, { type: 'session_invalid' });
        return;
      }
      const existing = Array.from(room.players.values()).find((p) => p.token === token);
      if (!existing) {
        send(ws, { type: 'session_invalid' });
        return;
      }
      if (existing.ws && existing.ws !== ws) {
        try { existing.ws.close(); } catch {}
      }
      existing.ws = ws;
      existing.connected = true;
      ws._meta = { roomCode: room.code, playerId: existing.id };
      if (room.cleanupTimeout) {
        clearTimeout(room.cleanupTimeout);
        room.cleanupTimeout = null;
      }
      send(ws, { type: 'joined', code: room.code, playerId: existing.id, token: existing.token, reconnected: true });
      broadcastState(room);
      return;
    }

    if (msg.type === 'create_room') {
      leaveRoom(ws);
      const id = makeId('p');
      const token = makeId('tok');
      const player = { id, token, name: sanitizeName(msg.name), avatar: sanitizeAvatar(msg.avatar), team: 'A', connected: true, ws };
      const room = createRoom(player);
      ws._meta = { roomCode: room.code, playerId: id };
      send(ws, { type: 'joined', code: room.code, playerId: id, token });
      broadcastState(room);
      return;
    }

    if (msg.type === 'join_room') {
      const code = String(msg.code || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        send(ws, { type: 'error', message: `Salon « ${code} » introuvable.` });
        return;
      }
      if (room.players.size >= 16) {
        send(ws, { type: 'error', message: 'Ce salon est complet (16 joueurs max).' });
        return;
      }
      leaveRoom(ws);
      const id = makeId('p');
      const token = makeId('tok');
      const team = pickBalancedTeam(room);
      const player = { id, token, name: sanitizeName(msg.name), avatar: sanitizeAvatar(msg.avatar), team, connected: true, ws };
      room.players.set(id, player);
      ws._meta = { roomCode: room.code, playerId: id };
      send(ws, { type: 'joined', code: room.code, playerId: id, token });
      broadcastState(room);
      return;
    }

    const { roomCode, playerId } = ws._meta || {};
    if (!roomCode) return;
    const room = rooms.get(roomCode);
    if (!room) return;
    const player = room.players.get(playerId);
    if (!player) return;

    const isHost = room.hostId === playerId;
    const role = getRoleForPlayer(room, player);

    if (msg.type === 'leave_room') {
      leaveRoom(ws);
      return;
    }

    if (msg.type === 'set_avatar') {
      player.avatar = sanitizeAvatar(msg.avatar);
      broadcastState(room);
      return;
    }

    if (msg.type === 'randomize_teams' && isHost && room.phase === 'LOBBY') {
      const shuffled = shuffleArray(Array.from(room.players.values()));
      shuffled.forEach((p, idx) => {
        p.team = idx % 2 === 0 ? 'A' : 'B';
      });
      broadcastState(room);
      return;
    }

    if (msg.type === 'switch_team' && room.phase === 'LOBBY') {
      const targetTeam = msg.team === 'A' || msg.team === 'B' ? msg.team : player.team === 'A' ? 'B' : 'A';
      player.team = targetTeam;
      broadcastState(room);
      return;
    }

    if (msg.type === 'add_bot' && ws._isAdmin && isHost && room.phase === 'LOBBY') {
      if (room.players.size >= 16) return;
      const team = msg.team === 'A' || msg.team === 'B' ? msg.team : pickBalancedTeam(room);
      const botId = makeId('bot');
      const num = Array.from(room.players.values()).filter((p) => p.isBot).length + 1;
      room.players.set(botId, { id: botId, name: `Bot ${num}`, avatar: 'ghost', team, isBot: true, connected: true, ws: null });
      broadcastState(room);
      return;
    }

    if (msg.type === 'remove_bot' && ws._isAdmin && isHost && room.phase === 'LOBBY') {
      const team = msg.team === 'A' || msg.team === 'B' ? msg.team : null;
      const bot = Array.from(room.players.values()).reverse().find((p) => p.isBot && (!team || p.team === team));
      if (bot) {
        room.players.delete(bot.id);
        broadcastState(room);
      }
      return;
    }

    if (msg.type === 'update_settings' && isHost && room.phase === 'LOBBY') {
      if ([3, 4, 5, 6].includes(Number(msg.banCount))) room.settings.banCount = Number(msg.banCount);
      if ([20, 30, 45, 60].includes(Number(msg.trapDuration))) room.settings.trapDuration = Number(msg.trapDuration);
      if ([45, 60, 90, 120].includes(Number(msg.guessDuration))) room.settings.guessDuration = Number(msg.guessDuration);
      if ([3, 5, 7, 10, 0].includes(Number(msg.targetScore))) room.settings.targetScore = Number(msg.targetScore);
      if (msg.trapScoreMode === 'opp' || msg.trapScoreMode === 'none') {
        room.settings.trapScoreMode = msg.trapScoreMode;
      }
      broadcastState(room);
      return;
    }

    if (msg.type === 'start_game' && isHost) {
      room.teams.A.score = 0;
      room.teams.B.score = 0;
      room.teams.A.speakerQueue = [];
      room.teams.B.speakerQueue = [];
      room.teams.A.lastSpeakerId = null;
      room.teams.B.lastSpeakerId = null;
      room.roundNumber = 0;
      room.activeTeam = Math.random() < 0.5 ? 'A' : 'B';
      room.history = [];
      room.usedWords.clear();
      const res = startTrapPhase(room, false);
      if (res.error) send(ws, { type: 'error', message: res.error });
      return;
    }

    if (msg.type === 'reroll_word' && room.phase === 'TRAP_PHASE' && role === 'trap') {
      room.targetWord = pickNextWord(room);
      room.usedWords.add(normalizeTrapWord(room.targetWord));
      room.bannedWords = [];
      broadcastState(room);
      return;
    }

    if (msg.type === 'add_ban_word' && room.phase === 'TRAP_PHASE' && role === 'trap') {
      if (room.bannedWords.length >= room.settings.banCount) return;
      const norm = normalizeTrapWord(msg.word);
      if (!norm) return;
      if (norm === normalizeTrapWord(room.targetWord)) {
        send(ws, { type: 'toast', message: 'Impossible de bannir le mot cible lui-même.' });
        return;
      }
      if (room.bannedWords.includes(norm)) {
        send(ws, { type: 'toast', message: 'Ce mot est déjà dans la liste.' });
        return;
      }
      room.bannedWords.push(norm);
      if (room.bannedWords.length >= room.settings.banCount) {
        enterGuessPhase(room);
      } else {
        broadcastState(room);
      }
      return;
    }

    if (msg.type === 'remove_ban_word' && room.phase === 'TRAP_PHASE' && role === 'trap') {
      const idx = Number(msg.index);
      if (idx >= 0 && idx < room.bannedWords.length) {
        room.bannedWords.splice(idx, 1);
        broadcastState(room);
      }
      return;
    }

    if (msg.type === 'lock_traps' && room.phase === 'TRAP_PHASE' && role === 'trap') {
      enterGuessPhase(room);
      return;
    }

    // Arbitrage strictement réservé à l'Équipe Adverse pendant GUESS_PHASE
    if (msg.type === 'word_found' && room.phase === 'GUESS_PHASE' && role === 'trap') {
      endRound(room, { winnerTeam: room.activeTeam, reason: 'found' });
      return;
    }

    if (msg.type === 'buzz' && room.phase === 'GUESS_PHASE' && role === 'trap') {
      const oppTeam = room.activeTeam === 'A' ? 'B' : 'A';
      const winnerTeam = room.settings.trapScoreMode === 'opp' ? oppTeam : null;
      const buzzedWord = msg.word ? normalizeTrapWord(msg.word) : null;
      endRound(room, {
        winnerTeam,
        reason: 'trapped',
        buzzedWord,
        buzzerName: player.name,
      });
      return;
    }

    if (msg.type === 'next_round' && room.phase === 'ROUND_RESULT' && (isHost || role === 'trap' || role === 'speaker')) {
      const res = startTrapPhase(room, true);
      if (res.error) send(ws, { type: 'error', message: res.error });
      return;
    }

    if (msg.type === 'back_to_lobby' && isHost) {
      resetToLobby(room);
      return;
    }
  });

  ws.on('close', () => {
    disconnectSocket(ws);
    coupFatal.disconnectCfSocket(ws);
    codenames.disconnectCnSocket(ws);
  });
});

server.listen(PORT, () => {
  console.log(`Serveur Esquive démarré sur http://localhost:${PORT}`);
});
