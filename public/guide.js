/* =========================================================
   GUIDE PERSONNAGE PNG + BULLE DE DIALOGUE INTERACTIVE
   =========================================================
   Pour utiliser tes propres personnages PNG :
   1. Place tes images dans : public/assets/
      (ex : public/assets/mon-perso.png)
   2. Change les chemins `image` ci-dessous.
   3. Tu peux aussi modifier ou ajouter des textes dans HOVER_TIPS.
   ========================================================= */

(() => {
  const GUIDE_CONFIG = {
    storageKey: 'esquive_guide_hidden',
    characters: {
      esquive: {
        name: 'Guide',
        image: 'assets/guide-esquive.png',
        accent: 'a', // cyan (#5ec4d4)
        idleLine: 'Passe la souris sur un bouton pour que je t’explique.',
      },
      coupfatal: {
        name: 'Arbitre',
        image: 'assets/guide-cf.png',
        accent: 'b', // corail (#ec8a7d)
        idleLine: 'Prêt pour le quiz ? Survole un mode pour voir les règles.',
      },
    },
    // Sélecteur CSS -> message affiché dans la bulle au survol
    hoverTips: [
      // Hub
      { selector: '#hub-open-esquive', text: '2 équipes à l’oral. Piège secrètement des mots pour coincer l’orateur adverse.' },
      { selector: '#hub-open-cf', text: 'Quiz rapide en temps réel : Classique, Buzzer ou Présentateur.' },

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

  const widget = document.getElementById('guide-widget');
  const toggleBtn = document.getElementById('guide-toggle');
  const spriteImg = document.getElementById('guide-sprite');
  const bubbleEl = document.getElementById('guide-bubble');
  const bubbleName = document.getElementById('guide-name');
  const bubbleText = document.getElementById('guide-text');
  const hideBtn = document.getElementById('guide-hide');

  if (!widget || !spriteImg || !bubbleEl) return;

  let activeCharKey = 'esquive';
  let currentTip = '';
  let hideBubbleTimer = null;
  let isHidden = false;

  try {
    isHidden = localStorage.getItem(GUIDE_CONFIG.storageKey) === '1';
  } catch {}

  function applyVisibility() {
    widget.classList.toggle('is-hidden', isHidden);
    if (toggleBtn) toggleBtn.classList.toggle('hidden', !isHidden);
  }

  function setCharacter(key) {
    const char = GUIDE_CONFIG.characters[key] || GUIDE_CONFIG.characters.esquive;
    if (activeCharKey === key && spriteImg.getAttribute('src') === char.image) return;
    activeCharKey = key;
    widget.dataset.accent = char.accent;
    bubbleName.textContent = char.name;

    spriteImg.classList.add('is-swapping');
    setTimeout(() => {
      spriteImg.src = char.image;
      spriteImg.alt = char.name;
      spriteImg.classList.remove('is-swapping');
    }, 140);

    if (!currentTip) {
      bubbleText.textContent = char.idleLine;
    }
  }

  function showBubble(text) {
    if (isHidden || !text) return;
    clearTimeout(hideBubbleTimer);
    if (currentTip !== text) {
      currentTip = text;
      bubbleText.textContent = text;
      widget.classList.remove('is-reacting');
      void widget.offsetWidth;
      widget.classList.add('is-reacting');
    }
    bubbleEl.classList.add('is-visible');
  }

  function scheduleHideBubble(delay = 220) {
    clearTimeout(hideBubbleTimer);
    hideBubbleTimer = setTimeout(() => {
      bubbleEl.classList.remove('is-visible');
      currentTip = '';
    }, delay);
  }

  function detectCharacterFromScreen() {
    const activeScreen = document.querySelector('.screen.active');
    if (!activeScreen) return;
    const id = activeScreen.id || '';
    if (id.startsWith('screen-cf-')) {
      setCharacter('coupfatal');
    } else {
      setCharacter('esquive');
    }
  }

  // Fallback propre si l'utilisateur supprime ou renomme une image PNG
  spriteImg.addEventListener('error', () => {
    spriteImg.classList.add('is-missing');
  });
  spriteImg.addEventListener('load', () => {
    spriteImg.classList.remove('is-missing');
  });

  // Survol des éléments de l'interface
  let lastMatched = null;
  document.addEventListener('mouseover', (e) => {
    if (isHidden) return;
    const target = e.target;
    if (!target || typeof target.closest !== 'function') return;

    // Survol du personnage lui-même -> phrase d'accueil
    if (target.closest('#guide-sprite')) {
      const char = GUIDE_CONFIG.characters[activeCharKey];
      showBubble(char.idleLine);
      lastMatched = spriteImg;
      return;
    }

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
      if (related.closest('#guide-sprite')) return;
      for (const rule of GUIDE_CONFIG.hoverTips) {
        if (related.closest(rule.selector)) return;
      }
    }
    lastMatched = null;
    scheduleHideBubble(240);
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
      const char = GUIDE_CONFIG.characters[activeCharKey];
      showBubble(char.idleLine);
      scheduleHideBubble(2600);
    });
  }

  // Observe automatiquement le changement d'écran pour changer de personnage
  const observer = new MutationObserver(() => {
    detectCharacterFromScreen();
    lastMatched = null;
    scheduleHideBubble(120);
  });
  document.querySelectorAll('.screen').forEach((s) => {
    observer.observe(s, { attributes: true, attributeFilter: ['class'] });
  });

  // Init
  const initialChar = GUIDE_CONFIG.characters.esquive;
  widget.dataset.accent = initialChar.accent;
  bubbleName.textContent = initialChar.name;
  bubbleText.textContent = initialChar.idleLine;
  spriteImg.src = initialChar.image;
  spriteImg.alt = initialChar.name;
  detectCharacterFromScreen();
  applyVisibility();
})();
