/* =========================================================
   GUIDE PERSONNAGE PNG PAR PAGE + BULLE INTERACTIVE
   =========================================================
   Pour mettre tes propres personnages PNG :
   1. Place tes images transparentes dans : public/assets/
   2. Configure chaque page dans `GUIDE_CONFIG.pages` ci-dessous :
      - image    : chemin du PNG (ex: 'assets/mon-perso.png')
      - side     : 'left' (gauche) ou 'right' (droite)
      - accent   : 'a' (cyan) ou 'b' (corail)
      - name     : nom affiché dans la bulle
      - idleLine : phrase affichée quand on survole le perso
   ========================================================= */

(() => {
  const GUIDE_CONFIG = {
    storageKey: 'esquive_guide_hidden',
    pages: {
      'screen-hub': {
        name: 'Gojo',
        image: 'assets/perso-hub.png',
        side: 'right',
        accent: 'a',
        idleLine: 'Choisis un mode et je t’explique comment jouer.',
      },
      'screen-home': {
        name: 'Kirito',
        image: 'assets/perso-esquive-home.png',
        side: 'left',
        accent: 'a',
        idleLine: 'Crée un salon ou entre un code à 4 lettres.',
      },
      'screen-lobby': {
        name: 'Gabimaru',
        image: 'assets/perso-esquive-lobby.png',
        side: 'right',
        accent: 'a',
        idleLine: 'Répartissez-vous en 2 équipes avant de lancer.',
      },
      'screen-game': {
        name: 'Bardock',
        image: 'assets/perso-esquive-game.png',
        side: 'right',
        accent: 'a',
        idleLine: 'Attention aux mots piégés !',
      },
      'screen-cf-home': {
        name: 'All Might',
        image: 'assets/perso-cf-home.png',
        side: 'left',
        accent: 'b',
        idleLine: 'Rejoins un salon public ou crée le tien.',
      },
      'screen-cf-lobby': {
        name: 'Saitama',
        image: 'assets/perso-cf-lobby.png',
        side: 'right',
        accent: 'b',
        idleLine: 'Choisis ton mode : Classique, Buzzer ou Présentateur.',
      },
      'screen-cf-game': {
        name: 'Sukuna',
        image: 'assets/perso-cf-game.png',
        side: 'left',
        accent: 'b',
        idleLine: 'Concentre-toi, le chrono tourne.',
      },
      'screen-cn-home': {
        name: 'Makima',
        image: 'assets/perso-cn-home.png',
        side: 'left',
        accent: 'c',
        idleLine: 'Édition Anime & Manga : forme 2 équipes !',
      },
      'screen-cn-lobby': {
        name: 'Eren',
        image: 'assets/perso-cn-lobby.png',
        side: 'right',
        accent: 'c',
        idleLine: '1 Maître-Espion par équipe et au moins 1 Agent.',
      },
      'screen-cn-game': {
        name: 'Makima',
        image: 'assets/perso-cn-game.png',
        side: 'right',
        accent: 'c',
        idleLine: 'Ne touchez jamais l’Assassin…',
      },
    },
    // Sélecteur CSS -> texte affiché dans la bulle au survol
    hoverTips: [
      // Hub
      { selector: '#hub-open-esquive', text: '2 équipes à l’oral. Piège secrètement des mots pour coincer l’orateur adverse.' },
      { selector: '#hub-open-cf', text: 'Quiz rapide en temps réel : Classique, Buzzer ou Présentateur.' },
      { selector: '#hub-open-cn', text: 'Grille 5×5 Anime & Manga : trouve les cartes de ton équipe grâce aux indices.' },

      // Accueil Esquive
      { selector: '#btn-create', text: 'Ouvre un salon privé et partage le code à 4 lettres à tes amis.' },
      { selector: '#btn-join', text: 'Entre le code d’un ami pour rejoindre directement son salon.' },
      { selector: '#btn-resume', text: 'Retrouve instantanément ta partie là où tu l’avais laissée.' },
      { selector: '#btn-esquive-back-hub', text: 'Retourne au choix des deux modes de jeu.' },

      // Salon Esquive
      { selector: '#btn-copy', text: 'Copie le lien d’invitation direct avec le code du salon.' },
      { selector: '#btn-join-a', text: 'Rejoins l’Équipe A pour jouer avec eux.' },
      { selector: '#btn-join-b', text: 'Rejoins l’Équipe B pour jouer avec eux.' },
      { selector: '#set-bans', text: 'Nombre de mots interdits que l’équipe adverse peut piéger par manche.' },
      { selector: '#set-trap-duration', text: 'Temps donné à l’équipe adverse pour choisir ses mots pièges.' },
      { selector: '#set-guess-duration', text: 'Temps pour faire deviner le mot cible avant la fin du chrono.' },
      { selector: '#set-target', text: 'Score à atteindre pour remporter la partie (∞ = partie infinie).' },
      { selector: '#set-trap-mode', text: 'Choisis si un mot piégé donne +1 à l’équipe adverse ou 0 point.' },
      { selector: '#btn-start', text: 'Il faut au moins 2 joueurs dans chaque équipe pour lancer.' },

      // Phase de jeu Esquive
      { selector: '#btn-reroll', text: 'Tire un autre mot cible si celui-ci ne vous inspire pas.' },
      { selector: '#btn-lock', text: 'Verrouille les mots interdits et lance le chrono pour l’orateur.' },
      { selector: '#ban-form', text: 'Les mots sont automatiquement mis en minuscules et sans accents.' },
      { selector: '#btn-buzz', text: 'L’orateur a dit un mot interdit ou de la même famille ? Buzz ici !' },
      { selector: '#btn-found', text: 'L’équipe active a trouvé le mot à l’oral avant la fin du temps.' },
      { selector: '.chip-buzz', text: 'Clique directement sur ce mot piégé si l’orateur vient de le prononcer.' },
      { selector: '#btn-next-round', text: 'Inverse les équipes et passe à la manche suivante.' },

      // Accueil & Salon Coup Fatal
      { selector: '#cf-btn-create', text: 'Crée un salon de quiz et choisis ton mode dans le lobby.' },
      { selector: '#cf-btn-join', text: 'Rejoins un salon Coup Fatal avec son code à 4 lettres.' },
      { selector: '#cf-btn-resume', text: 'Reviens dans ta partie de Coup Fatal en cours.' },
      { selector: '#btn-cf-back-hub', text: 'Retourne au menu de sélection des jeux.' },
      { selector: '#cf-public-list', text: 'Liste des salons ouverts en direct. Un clic pour rejoindre !' },
      { selector: '#cf-btn-copy', text: 'Copie le lien d’invitation direct vers ce salon.' },
      { selector: '#cf-set-mode', text: 'Classique (tour par tour), Buzzer (+10 / −5) ou Présentateur (juge).' },
      { selector: '#cf-set-time', text: 'Chrono de départ attribué à chaque joueur.' },
      { selector: '#cf-set-public', text: 'Public : visible par tous. Privé : accessible uniquement par code.' },
      { selector: '#cf-btn-start', text: 'Lance immédiatement le quiz avec les joueurs présents.' },

      // Jeu Coup Fatal
      { selector: '#cf-btn-buzz', text: 'Clique vite pour prendre la main ! Tu as 5 secondes pour répondre.' },
      { selector: '#cf-btn-skip', text: 'Passe à la question suivante (vote majoritaire en mode Buzzer).' },
      { selector: '#cf-btn-ok', text: 'Valide la réponse du joueur actif.' },
      { selector: '#cf-btn-no', text: 'Refuse la réponse et passe à la question suivante.' },
      { selector: '#cf-btn-pause', text: 'Met le chrono en pause pour tout le salon.' },
      { selector: '#cf-answer-form', text: '3 fausses réponses comptent la question comme fausse (en Classique).' },
    ],
  };

  const stage = document.getElementById('guide-stage');
  const bubbleWrap = document.getElementById('guide-bubble-wrap');
  const toggleBtn = document.getElementById('guide-toggle');
  const bubbleEl = document.getElementById('guide-bubble');
  const bubbleName = document.getElementById('guide-name');
  const bubbleText = document.getElementById('guide-text');
  const hideBtn = document.getElementById('guide-hide');

  if (!stage || !bubbleWrap || !bubbleEl) return;

  // Crée une balise <img> par page dès le départ -> 0 flash au changement de page
  const spriteMap = new Map();
  Object.entries(GUIDE_CONFIG.pages).forEach(([pageId, cfg]) => {
    const img = document.createElement('img');
    img.className = 'guide-sprite';
    img.src = cfg.image;
    img.alt = cfg.name;
    img.decoding = 'async';
    img.loading = 'eager';
    img.addEventListener('error', () => {
      img.dataset.missing = '1';
      img.classList.remove('is-active');
    });
    stage.appendChild(img);
    spriteMap.set(pageId, img);
  });

  let activePageId = null;
  let currentTip = '';
  let hideBubbleTimer = null;
  let isHidden = false;

  try {
    isHidden = localStorage.getItem(GUIDE_CONFIG.storageKey) === '1';
  } catch {}

  function getActiveConfig() {
    return GUIDE_CONFIG.pages[activePageId] || GUIDE_CONFIG.pages['screen-hub'];
  }

  function applyVisibility() {
    stage.classList.toggle('is-hidden', isHidden);
    bubbleWrap.classList.toggle('is-hidden', isHidden);
    if (toggleBtn) toggleBtn.classList.toggle('hidden', !isHidden);
  }

  function applyPage(pageId) {
    const cfg = GUIDE_CONFIG.pages[pageId];
    if (!cfg || activePageId === pageId) return;
    activePageId = pageId;

    const side = cfg.side || 'right';
    stage.dataset.side = side;
    bubbleWrap.dataset.side = side;
    bubbleWrap.dataset.accent = cfg.accent || 'a';
    bubbleName.textContent = cfg.name;

    // Affiche uniquement l'image déjà décodée de cette page
    spriteMap.forEach((img, id) => {
      const active = id === pageId && img.dataset.missing !== '1';
      img.classList.toggle('is-active', active);
    });

    if (!currentTip) {
      bubbleText.textContent = cfg.idleLine;
    }
  }

  function positionBubbleAboveActive() {
    const activeImg = spriteMap.get(activePageId);
    if (!activeImg || !activeImg.classList.contains('is-active')) return;
    const rect = activeImg.getBoundingClientRect();
    if (rect.height > 0) {
      const bottomPx = Math.max(120, Math.round(window.innerHeight - rect.top + 14));
      bubbleWrap.style.bottom = `${bottomPx}px`;
    }
  }

  function showBubble(text) {
    if (isHidden || !text) return;
    clearTimeout(hideBubbleTimer);
    if (currentTip !== text) {
      currentTip = text;
      bubbleText.textContent = text;
    }
    positionBubbleAboveActive();
    bubbleEl.classList.add('is-visible');
  }

  window.addEventListener('resize', () => {
    if (bubbleEl.classList.contains('is-visible')) positionBubbleAboveActive();
  });

  function scheduleHideBubble(delay = 200) {
    clearTimeout(hideBubbleTimer);
    hideBubbleTimer = setTimeout(() => {
      bubbleEl.classList.remove('is-visible');
      currentTip = '';
    }, delay);
  }

  function detectPage() {
    const activeScreen = document.querySelector('.screen.active');
    if (activeScreen && activeScreen.id) {
      applyPage(activeScreen.id);
    }
  }

  // Survol des éléments de l'interface
  let lastMatched = null;
  document.addEventListener('mouseover', (e) => {
    if (isHidden) return;
    const target = e.target;
    if (!target || typeof target.closest !== 'function') return;

    for (const rule of GUIDE_CONFIG.hoverTips) {
      const matched = target.closest(rule.selector);
      if (matched) {
        if (matched !== lastMatched) {
          lastMatched = matched;
          showBubble(rule.text);
        } else {
          clearTimeout(hideBubbleTimer);
          bubbleEl.classList.add('is-visible');
        }
        return;
      }
    }
  });

  document.addEventListener('mouseout', (e) => {
    if (!lastMatched) return;
    const related = e.relatedTarget;
    if (related && typeof related.closest === 'function') {
      for (const rule of GUIDE_CONFIG.hoverTips) {
        if (related.closest(rule.selector)) return;
      }
    }
    lastMatched = null;
    scheduleHideBubble(220);
  });

  if (hideBtn) {
    hideBtn.addEventListener('click', () => {
      isHidden = true;
      try { localStorage.setItem(GUIDE_CONFIG.storageKey, '1'); } catch {}
      bubbleEl.classList.remove('is-visible');
      applyVisibility();
    });
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      isHidden = false;
      try { localStorage.setItem(GUIDE_CONFIG.storageKey, '0'); } catch {}
      applyVisibility();
      showBubble(getActiveConfig().idleLine);
      scheduleHideBubble(2400);
    });
  }

  const observer = new MutationObserver(() => {
    detectPage();
    lastMatched = null;
    scheduleHideBubble(100);
  });
  document.querySelectorAll('.screen').forEach((s) => {
    observer.observe(s, { attributes: true, attributeFilter: ['class'] });
  });

  // Init
  detectPage();
  applyVisibility();
})();
