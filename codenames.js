const ANIME_WORDS = [
  // Univers, genres & culture manga
  'Shonen', 'Seinen', 'Shojo', 'Isekai', 'Mecha', 'Slice of Life', 'Opening', 'Ending',
  'OST', 'Filler', 'Arc', 'Flashback', 'Power-up', 'Cliffhanger', 'Scan', 'Tome',
  'Cosplay', 'Mangaka', 'Studio', 'Ghibli', 'MAPPA', 'Ufotable', 'Toei', 'OAV',
  'Tournoi', 'Examen', 'Épreuve', 'Rivalité', 'Alliance', 'Traîtrise', 'Vengeance', 'Sacrifice',
  'Prophétie', 'Résurrection', 'Boss final', 'Entraînement', 'Déguisement', 'Évasion', 'Infiltration', 'Enquête',

  // Lieux & factions cultes
  'Konoha', 'Akatsuki', 'Vallée de la Fin', 'Grand Line', 'Marineford', 'Wano', 'Skypiea', 'Impel Down',
  'Marine', 'Yonko', 'Namek', 'Salle du Temps', 'Shibuya', 'Paradis', 'Mur Maria', 'Soul Society',
  'Hueco Mundo', 'Las Noches', 'Yorkshin', 'Tour Céleste', 'Yuei', 'Train de l’Infini', 'Aincrad', 'Amestris',
  'Guilde', 'Armée', 'Royaume', 'Sanctuaire', 'Forteresse', 'Village caché', 'Arène', 'Cimetière',
  'Temple', 'Prison', 'Navire', 'Île flottante', 'Monde parallèle', 'Labyrinthe', 'Académie', 'Toit du lycée',

  // Pouvoirs, techniques & énergie
  'Sharingan', 'Rinnegan', 'Byakugan', 'Rasengan', 'Chidori', 'Amaterasu', 'Tsukuyomi', 'Susanoo',
  'Kage Bunshin', 'Bankai', 'Shikai', 'Getsuga Tensho', 'Kamehameha', 'Genkidama', 'Kaioken', 'Ultra Instinct',
  'Super Saiyan', 'Fusion', 'Haki', 'Gear 5', 'Fruit du Démon', 'Nen', 'Hatsu', 'Geass',
  'Stand', 'Arrêt du temps', 'Alter', 'One For All', 'Alchimie', 'Transmutation', 'Extension du Territoire', 'Fléau',
  'Souffle du Soleil', 'Respiration', 'Grimoire', 'Magie', 'Malédiction', 'Invocation', 'Illusion', 'Sceau',
  'Téléportation', 'Régénération', 'Lévitation', 'Transformation', 'Absorption', 'Foudre', 'Flamme', 'Ombre',
  'Glace', 'Vent', 'Poison', 'Gravité', 'Dimension', 'Aura', 'Chakra', 'Ki', 'Reiatsu', 'Mana',

  // Objets, armes & reliques
  'Death Note', 'Dragon Ball', 'Senzu', 'Zanpakuto', 'Kunai', 'Shuriken', 'Katana', 'Épée',
  'Faux', 'Hache', 'Arc', 'Dague', 'Bouclier', 'Armure', 'Équipement 3D', 'Poneglyphe',
  'Log Pose', 'Boussole', 'Chapeau de paille', 'Bandeau', 'Masque', 'Grigri', 'Amulette', 'Anneau',
  'Potion', 'Élixir', 'Parchemin', 'Clé', 'Coffre', 'Trésor', 'Miroir', 'Couronne',
  'Talisman', 'Montre', 'Pendentif', 'Lunettes', 'Manteau', 'Cape', 'Bottes', 'Cristal',

  // Rôles, créatures & archétypes
  'Ninja', 'Samouraï', 'Pirate', 'Shinigami', 'Hollow', 'Exorciste', 'Alchimiste', 'Chasseur',
  'Démon', 'Ange', 'Dragon', 'Phénix', 'Titan', 'Titan Colossal', 'Cyborg', 'Android',
  'Kaiju', 'Esprit', 'Fantôme', 'Vampire', 'Loup-garou', 'Fée', 'Elfe', 'Golem',
  'Roi', 'Empereur', 'Sensei', 'Disciple', 'Héros', 'Antihéros', 'Mercenaire', 'Espion',
  'Assassin', 'Général', 'Capitaine', 'Rival', 'Clone', 'Ombre', 'Bête', 'Gardien',

  // Quelques figures cultes (sans saturer la grille)
  'Naruto', 'Sasuke', 'Itachi', 'Kakashi', 'Luffy', 'Zoro', 'Shanks', 'Goku',
  'Vegeta', 'Freezer', 'Gojo', 'Sukuna', 'Eren', 'Livaï', 'Ichigo', 'Aizen',
  'Killua', 'Hisoka', 'Light', 'L', 'Saitama', 'Tanjiro', 'Muzan', 'Deku',
  'All Might', 'Edward', 'Guts', 'Makima', 'Denji', 'Kaneki', 'Kirito', 'Frieren',
];

const cnRooms = new Map();
let cnSeq = 1;

function makeId(prefix = 'cn') {
  return `${prefix}_${cnSeq++}_${Math.random().toString(36).slice(2, 6)}`;
}

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  } while (cnRooms.has(code));
  return code;
}

function sanitizeName(name) {
  const cleaned = String(name || '').trim().slice(0, 18);
  return cleaned || `Joueur ${Math.floor(Math.random() * 90 + 10)}`;
}

function normalize(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function send(ws, payload) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(payload));
}

function createBoard(startingTeam) {
  const words = shuffle(ANIME_WORDS).slice(0, 25);
  const otherTeam = startingTeam === 'A' ? 'B' : 'A';
  const roles = [
    ...Array(9).fill(startingTeam),
    ...Array(8).fill(otherTeam),
    ...Array(7).fill('neutral'),
    'assassin',
  ];
  const shuffledRoles = shuffle(roles);
  return words.map((word, index) => ({
    index,
    word,
    role: shuffledRoles[index], // 'A' | 'B' | 'neutral' | 'assassin'
    revealed: false,
  }));
}

function createRoom(hostPlayer) {
  const code = makeCode();
  const room = {
    code,
    hostId: hostPlayer.id,
    phase: 'LOBBY', // LOBBY | PLAYING | GAME_OVER
    players: new Map([[hostPlayer.id, hostPlayer]]),
    board: [],
    startingTeam: 'A',
    turnTeam: 'A',
    turnStep: 'CLUE', // CLUE | GUESS
    currentClue: null, // { word, count }
    guessesLeft: 0,
    guessesMade: 0,
    winnerTeam: null,
    winReason: null, // 'cards' | 'assassin'
    history: [], // { team, text, kind }
    botTimeout: null,
    cleanupTimeout: null,
  };
  cnRooms.set(code, room);
  return room;
}

function countRemaining(room, teamKey) {
  return room.board.filter((c) => c.role === teamKey && !c.revealed).length;
}

function pickBalancedTeam(room) {
  const a = Array.from(room.players.values()).filter((p) => p.team === 'A').length;
  const b = Array.from(room.players.values()).filter((p) => p.team === 'B').length;
  return a <= b ? 'A' : 'B';
}

function sanitizeAvatar(av) {
  const s = String(av || '').trim().toLowerCase().slice(0, 20);
  return /^[a-z0-9_-]+$/.test(s) ? s : 'kitsune';
}

function buildStateFor(room, player) {
  const isSpymaster = player.role === 'spymaster';
  const canSeeAllRoles = isSpymaster || room.phase === 'GAME_OVER';

  return {
    type: 'cn_state',
    code: room.code,
    hostId: room.hostId,
    myId: player.id,
    isHost: player.id === room.hostId,
    myTeam: player.team,
    myRole: player.role, // 'agent' | 'spymaster'
    phase: room.phase,
    startingTeam: room.startingTeam,
    turnTeam: room.turnTeam,
    turnStep: room.turnStep,
    currentClue: room.currentClue,
    guessesLeft: room.guessesLeft,
    guessesMade: room.guessesMade,
    remainingA: countRemaining(room, 'A'),
    remainingB: countRemaining(room, 'B'),
    winnerTeam: room.winnerTeam,
    winReason: room.winReason,
    history: room.history.slice(-8).reverse(),
    board: room.board.map((c) => ({
      index: c.index,
      word: c.word,
      revealed: c.revealed,
      role: c.revealed || canSeeAllRoles ? c.role : null,
      prepicks:
        !c.revealed && room.turnStep === 'GUESS' && player.team === room.turnTeam && Array.isArray(c.prepicks)
          ? c.prepicks
              .map((pid) => room.players.get(pid))
              .filter(Boolean)
              .map((pl) => ({ id: pl.id, name: pl.name }))
          : [],
    })),
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar || 'kitsune',
      team: p.team,
      role: p.role,
      isBot: !!p.isBot,
      connected: p.isBot ? true : p.connected !== false,
      isHost: p.id === room.hostId,
    })),
  };
}

function broadcastState(room) {
  for (const p of room.players.values()) {
    send(p.ws, buildStateFor(room, p));
  }
}

function scheduleCleanup(room) {
  const alive = Array.from(room.players.values()).filter((p) => p.connected !== false);
  if (alive.length > 0) {
    if (room.cleanupTimeout) {
      clearTimeout(room.cleanupTimeout);
      room.cleanupTimeout = null;
    }
    return;
  }
  if (!room.cleanupTimeout) {
    room.cleanupTimeout = setTimeout(() => {
      cnRooms.delete(room.code);
    }, 5 * 60 * 1000);
  }
}

function leaveCnRoom(ws) {
  const meta = ws._cnMeta;
  if (!meta || !meta.code) return;
  const room = cnRooms.get(meta.code);
  ws._cnMeta = null;
  if (!room) return;

  room.players.delete(meta.playerId);
  if (room.players.size === 0) {
    if (room.cleanupTimeout) clearTimeout(room.cleanupTimeout);
    cnRooms.delete(room.code);
    return;
  }
  if (room.hostId === meta.playerId) {
    const next = Array.from(room.players.values()).find((p) => p.connected !== false) || room.players.values().next().value;
    room.hostId = next.id;
  }
  broadcastState(room);
}

function disconnectCnSocket(ws) {
  const meta = ws._cnMeta;
  if (!meta || !meta.code) return;
  const room = cnRooms.get(meta.code);
  ws._cnMeta = null;
  if (!room) return;
  const p = room.players.get(meta.playerId);
  if (!p || p.ws !== ws) return;
  p.connected = false;
  p.ws = null;
  scheduleCleanup(room);
  broadcastState(room);
}

function scheduleBotActionIfNeeded(room) {
  if (room.botTimeout) {
    clearTimeout(room.botTimeout);
    room.botTimeout = null;
  }
  if (room.phase !== 'PLAYING') return;

  if (room.turnStep === 'CLUE') {
    const spy = Array.from(room.players.values()).find((p) => p.team === room.turnTeam && p.role === 'spymaster');
    if (!spy || !spy.isBot) return;

    room.botTimeout = setTimeout(() => {
      if (room.phase !== 'PLAYING' || room.turnStep !== 'CLUE') return;
      const rem = countRemaining(room, room.turnTeam);
      const count = Math.min(2, Math.max(1, rem));
      room.currentClue = { word: 'ANIME', count };
      room.turnStep = 'GUESS';
      room.guessesLeft = count + 1;
      room.guessesMade = 0;
      room.history.push({
        team: room.turnTeam,
        actor: spy.name,
        action: 'clue',
        word: 'ANIME',
        count,
        kind: 'clue',
      });
      broadcastState(room);
      scheduleBotActionIfNeeded(room);
    }, 250);
    return;
  }

  // Si tous les Agents de l'équipe active sont des bots, ils jouent instantanément
  const agents = Array.from(room.players.values()).filter((p) => p.team === room.turnTeam && p.role === 'agent');
  if (agents.length === 0 || !agents.every((p) => p.isBot)) return;

  room.botTimeout = setTimeout(() => {
    if (room.phase !== 'PLAYING' || room.turnStep !== 'GUESS') return;
    const pool = room.board.filter((c) => !c.revealed && c.role !== 'assassin');
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    pick.revealed = true;
    room.guessesMade += 1;
    room.guessesLeft = Math.max(0, room.guessesLeft - 1);

    const botActor = agents[0];
    room.history.push({
      team: room.turnTeam,
      actor: botActor.name,
      action: 'reveal',
      word: pick.word,
      kind: pick.role,
    });

    if (countRemaining(room, 'A') === 0) {
      room.phase = 'GAME_OVER';
      room.winnerTeam = 'A';
      room.winReason = 'cards';
      broadcastState(room);
      return;
    }
    if (countRemaining(room, 'B') === 0) {
      room.phase = 'GAME_OVER';
      room.winnerTeam = 'B';
      room.winReason = 'cards';
      broadcastState(room);
      return;
    }
    if (pick.role !== room.turnTeam || room.guessesLeft <= 0) {
      switchTurn(room);
    } else {
      scheduleBotActionIfNeeded(room);
    }
    broadcastState(room);
  }, 300);
}

function startNewGame(room) {
  room.startingTeam = Math.random() < 0.5 ? 'A' : 'B';
  room.turnTeam = room.startingTeam;
  room.turnStep = 'CLUE';
  room.currentClue = null;
  room.guessesLeft = 0;
  room.guessesMade = 0;
  room.winnerTeam = null;
  room.winReason = null;
  room.history = [];
  room.board = createBoard(room.startingTeam);
  room.phase = 'PLAYING';
  broadcastState(room);
  scheduleBotActionIfNeeded(room);
}

function clearAllPrepicks(room) {
  for (const c of room.board) {
    c.prepicks = [];
  }
}

function switchTurn(room) {
  clearAllPrepicks(room);
  room.turnTeam = room.turnTeam === 'A' ? 'B' : 'A';
  room.turnStep = 'CLUE';
  room.currentClue = null;
  room.guessesLeft = 0;
  room.guessesMade = 0;
  scheduleBotActionIfNeeded(room);
}

function handleMessage(ws, msg) {
  if (!msg || typeof msg.type !== 'string' || !msg.type.startsWith('cn_')) return false;

  if (msg.type === 'cn_reconnect') {
    const code = String(msg.code || '').trim().toUpperCase();
    const token = String(msg.token || '').trim();
    const room = cnRooms.get(code);
    if (!room || !token) {
      send(ws, { type: 'cn_session_invalid' });
      return true;
    }
    const existing = Array.from(room.players.values()).find((p) => p.token === token);
    if (!existing) {
      send(ws, { type: 'cn_session_invalid' });
      return true;
    }
    if (existing.ws && existing.ws !== ws) {
      try { existing.ws.close(); } catch {}
    }
    existing.ws = ws;
    existing.connected = true;
    ws._cnMeta = { code: room.code, playerId: existing.id };
    if (room.cleanupTimeout) {
      clearTimeout(room.cleanupTimeout);
      room.cleanupTimeout = null;
    }
    send(ws, { type: 'cn_joined', code: room.code, playerId: existing.id, token: existing.token, reconnected: true });
    broadcastState(room);
    return true;
  }

  if (msg.type === 'cn_create_room') {
    leaveCnRoom(ws);
    const id = makeId('cnp');
    const token = makeId('cnt');
    const player = { id, token, name: sanitizeName(msg.name), avatar: sanitizeAvatar(msg.avatar), team: 'A', role: 'spymaster', connected: true, ws };
    const room = createRoom(player);
    ws._cnMeta = { code: room.code, playerId: id };
    send(ws, { type: 'cn_joined', code: room.code, playerId: id, token });
    broadcastState(room);
    return true;
  }

  if (msg.type === 'cn_join_room') {
    const code = String(msg.code || '').trim().toUpperCase();
    const room = cnRooms.get(code);
    if (!room) {
      send(ws, { type: 'cn_error', message: `Salon « ${code} » introuvable.` });
      return true;
    }
    if (room.players.size >= 16) {
      send(ws, { type: 'cn_error', message: 'Ce salon est complet.' });
      return true;
    }
    leaveCnRoom(ws);
    const id = makeId('cnp');
    const token = makeId('cnt');
    const team = pickBalancedTeam(room);
    const player = { id, token, name: sanitizeName(msg.name), avatar: sanitizeAvatar(msg.avatar), team, role: 'agent', connected: true, ws };
    room.players.set(id, player);
    ws._cnMeta = { code: room.code, playerId: id };
    send(ws, { type: 'cn_joined', code: room.code, playerId: id, token });
    broadcastState(room);
    return true;
  }

  const meta = ws._cnMeta;
  if (!meta || !meta.code) return true;
  const room = cnRooms.get(meta.code);
  if (!room) return true;
  const player = room.players.get(meta.playerId);
  if (!player) return true;
  const isHost = room.hostId === player.id;

  if (msg.type === 'cn_set_avatar') {
    player.avatar = sanitizeAvatar(msg.avatar);
    broadcastState(room);
    return true;
  }

  if (msg.type === 'cn_leave_room') {
    leaveCnRoom(ws);
    return true;
  }

  if (msg.type === 'cn_set_team_role' && room.phase === 'LOBBY') {
    const team = msg.team === 'A' || msg.team === 'B' ? msg.team : player.team;
    const role = msg.role === 'spymaster' || msg.role === 'agent' ? msg.role : player.role;
    if (role === 'spymaster') {
      // Un seul Maître-Espion par équipe
      for (const other of room.players.values()) {
        if (other.id !== player.id && other.team === team && other.role === 'spymaster') {
          other.role = 'agent';
        }
      }
    }
    player.team = team;
    player.role = role;
    broadcastState(room);
    return true;
  }

  if (msg.type === 'cn_move_player' && isHost && room.phase === 'LOBBY') {
    const target = room.players.get(String(msg.playerId || ''));
    if (!target) return true;
    const team = msg.team === 'A' || msg.team === 'B' ? msg.team : target.team;
    const role = msg.role === 'spymaster' || msg.role === 'agent' ? msg.role : target.role;
    if (role === 'spymaster') {
      for (const other of room.players.values()) {
        if (other.id !== target.id && other.team === team && other.role === 'spymaster') {
          other.role = 'agent';
        }
      }
    }
    target.team = team;
    target.role = role;
    broadcastState(room);
    return true;
  }

  if (msg.type === 'cn_add_bot' && ws._isAdmin && isHost && room.phase === 'LOBBY') {
    if (room.players.size >= 16) return true;
    const team = msg.team === 'A' || msg.team === 'B' ? msg.team : pickBalancedTeam(room);
    const hasSpy = Array.from(room.players.values()).some((p) => p.team === team && p.role === 'spymaster');
    const role = hasSpy ? 'agent' : 'spymaster';
    const num = Array.from(room.players.values()).filter((p) => p.isBot).length + 1;
    const botId = makeId('cnbot');
    room.players.set(botId, { id: botId, token: makeId('cnt'), name: `Bot ${num}`, avatar: 'ghost', team, role, isBot: true, connected: true, ws: null });
    broadcastState(room);
    return true;
  }

  if (msg.type === 'cn_remove_bot' && ws._isAdmin && isHost && room.phase === 'LOBBY') {
    const team = msg.team === 'A' || msg.team === 'B' ? msg.team : null;
    const bot = Array.from(room.players.values()).reverse().find((p) => p.isBot && (!team || p.team === team));
    if (bot) {
      room.players.delete(bot.id);
      broadcastState(room);
    }
    return true;
  }

  if (msg.type === 'cn_randomize_teams' && isHost && room.phase === 'LOBBY') {
    const all = shuffle(Array.from(room.players.values()));
    all.forEach((p, idx) => {
      p.team = idx % 2 === 0 ? 'A' : 'B';
      p.role = 'agent';
    });
    const teamA = all.filter((p) => p.team === 'A');
    const teamB = all.filter((p) => p.team === 'B');
    if (teamA.length > 0) teamA[Math.floor(Math.random() * teamA.length)].role = 'spymaster';
    if (teamB.length > 0) teamB[Math.floor(Math.random() * teamB.length)].role = 'spymaster';
    broadcastState(room);
    return true;
  }

  if (msg.type === 'cn_start_game' && isHost) {
    const teamA = Array.from(room.players.values()).filter((p) => p.team === 'A');
    const teamB = Array.from(room.players.values()).filter((p) => p.team === 'B');
    if (teamA.length < 2 || teamB.length < 2) {
      send(ws, { type: 'cn_error', message: 'Il faut au moins 2 joueurs par équipe (1 Maître-Espion + 1 Agent).' });
      return true;
    }
    if (!teamA.some((p) => p.role === 'spymaster') || !teamB.some((p) => p.role === 'spymaster')) {
      send(ws, { type: 'cn_error', message: 'Chaque équipe doit avoir un Maître-Espion.' });
      return true;
    }
    startNewGame(room);
    return true;
  }

  if (msg.type === 'cn_give_clue' && room.phase === 'PLAYING' && room.turnStep === 'CLUE') {
    if (player.team !== room.turnTeam || player.role !== 'spymaster') return true;
    const word = String(msg.word || '').trim().replace(/\s+/g, ' ').slice(0, 24);
    const count = Math.max(0, Math.min(9, Number(msg.count) || 1));
    if (!word) {
      send(ws, { type: 'cn_toast', message: 'Entrez un mot-indice.' });
      return true;
    }
    const normClue = normalize(word);
    const exactMatch = room.board.some((c) => !c.revealed && normalize(c.word) === normClue);
    if (exactMatch) {
      send(ws, { type: 'cn_toast', message: 'Votre indice ne peut pas être un mot visible sur la grille.' });
      return true;
    }
    room.currentClue = { word, count };
    room.turnStep = 'GUESS';
    room.guessesLeft = count === 0 ? 9 : count + 1;
    room.guessesMade = 0;
    room.history.push({
      team: room.turnTeam,
      actor: player.name,
      action: 'clue',
      word,
      count,
      kind: 'clue',
    });
    broadcastState(room);
    scheduleBotActionIfNeeded(room);
    return true;
  }

  if (msg.type === 'cn_toggle_prepick' && room.phase === 'PLAYING' && room.turnStep === 'GUESS') {
    if (player.team !== room.turnTeam || player.role !== 'agent') return true;
    const idx = Number(msg.index);
    const card = room.board[idx];
    if (!card || card.revealed) return true;
    if (!Array.isArray(card.prepicks)) card.prepicks = [];
    const pos = card.prepicks.indexOf(player.id);
    if (pos >= 0) {
      card.prepicks.splice(pos, 1);
    } else {
      card.prepicks.push(player.id);
    }
    broadcastState(room);
    return true;
  }

  if (msg.type === 'cn_reveal_card' && room.phase === 'PLAYING' && room.turnStep === 'GUESS') {
    if (player.team !== room.turnTeam || player.role !== 'agent') return true;
    const idx = Number(msg.index);
    const card = room.board[idx];
    if (!card || card.revealed) return true;

    card.revealed = true;
    card.prepicks = [];
    room.guessesMade += 1;
    room.guessesLeft = Math.max(0, room.guessesLeft - 1);

    room.history.push({
      team: room.turnTeam,
      actor: player.name,
      action: 'reveal',
      word: card.word,
      kind: card.role,
    });

    const oppTeam = room.turnTeam === 'A' ? 'B' : 'A';

    if (card.role === 'assassin') {
      room.phase = 'GAME_OVER';
      room.winnerTeam = oppTeam;
      room.winReason = 'assassin';
      broadcastState(room);
      return true;
    }

    if (countRemaining(room, 'A') === 0) {
      room.phase = 'GAME_OVER';
      room.winnerTeam = 'A';
      room.winReason = 'cards';
      broadcastState(room);
      return true;
    }

    if (countRemaining(room, 'B') === 0) {
      room.phase = 'GAME_OVER';
      room.winnerTeam = 'B';
      room.winReason = 'cards';
      broadcastState(room);
      return true;
    }

    if (card.role !== room.turnTeam || room.guessesLeft <= 0) {
      switchTurn(room);
    }

    broadcastState(room);
    return true;
  }

  if (msg.type === 'cn_end_turn' && room.phase === 'PLAYING' && room.turnStep === 'GUESS') {
    if (player.team !== room.turnTeam || player.role !== 'agent') return true;
    if (room.guessesMade < 1) {
      send(ws, { type: 'cn_toast', message: 'Retournez au moins 1 carte avant de passer.' });
      return true;
    }
    switchTurn(room);
    broadcastState(room);
    return true;
  }

  if (msg.type === 'cn_back_to_lobby' && isHost) {
    room.phase = 'LOBBY';
    room.board = [];
    room.currentClue = null;
    room.winnerTeam = null;
    room.winReason = null;
    room.history = [];
    broadcastState(room);
    return true;
  }

  return true;
}

module.exports = {
  handleMessage,
  disconnectCnSocket,
  hasRoom: (code) => cnRooms.has(String(code || '').trim().toUpperCase()),
  getRoomCount: () => cnRooms.size,
};
