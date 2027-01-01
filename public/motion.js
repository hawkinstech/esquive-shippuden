/* =========================================================
   MOTEUR DE MOTION — STUDIO TACTILE (60 FPS)
   Tilt 3D · Magnétisme · Ripple · Parallax · Score Pop · Replay
   ========================================================= */
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const SPOTLIGHT_SEL = '.card, .mode-card, .team-panel, .lobby-sidebar, .cn-roster, .hub-quick-bar';
  const TILT_SEL = '.mode-card';
  const MAGNETIC_SEL = '.btn-primary, .btn-cf, .btn-cn, .cf-buzzer-btn';
  const RIPPLE_SEL = '.btn, .mode-card, .cn-card, .segmented button, .avatar-option';

  // 1) Spotlight curseur + Tilt 3D doux sur les cartes de mode
  let activeTilt = null;
  document.addEventListener('pointermove', (e) => {
    const target = e.target && typeof e.target.closest === 'function' ? e.target : null;
    if (!target) return;

    const spot = target.closest(SPOTLIGHT_SEL);
    if (spot) {
      const r = spot.getBoundingClientRect();
      spot.style.setProperty('--mx', `${e.clientX - r.left}px`);
      spot.style.setProperty('--my', `${e.clientY - r.top}px`);
    }

    const tiltCard = target.closest(TILT_SEL);
    if (activeTilt && activeTilt !== tiltCard) {
      activeTilt.style.setProperty('--rx', '0deg');
      activeTilt.style.setProperty('--ry', '0deg');
      activeTilt = null;
    }
    if (tiltCard) {
      activeTilt = tiltCard;
      const r = tiltCard.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      tiltCard.style.setProperty('--rx', `${(-py * 7).toFixed(2)}deg`);
      tiltCard.style.setProperty('--ry', `${(px * 7).toFixed(2)}deg`);
    }
  }, { passive: true });

  document.addEventListener('pointerleave', () => {
    if (activeTilt) {
      activeTilt.style.setProperty('--rx', '0deg');
      activeTilt.style.setProperty('--ry', '0deg');
      activeTilt = null;
    }
  });

  // 2) Boutons magnétiques discrets (attirés vers le curseur)
  let activeMag = null;
  document.addEventListener('pointermove', (e) => {
    const target = e.target && typeof e.target.closest === 'function' ? e.target : null;
    const mag = target ? target.closest(MAGNETIC_SEL) : null;
    if (activeMag && activeMag !== mag) {
      activeMag.style.setProperty('--mag-x', '0px');
      activeMag.style.setProperty('--mag-y', '0px');
      activeMag = null;
    }
    if (mag && !mag.disabled) {
      activeMag = mag;
      const r = mag.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
      const dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
      mag.style.setProperty('--mag-x', `${dx.toFixed(1)}px`);
      mag.style.setProperty('--mag-y', `${dy.toFixed(1)}px`);
    }
  }, { passive: true });

  // 3) Onde Ripple au clic sur boutons & cartes
  document.addEventListener('pointerdown', (e) => {
    const target = e.target && typeof e.target.closest === 'function' ? e.target : null;
    const host = target ? target.closest(RIPPLE_SEL) : null;
    if (!host || host.disabled) return;

    const r = host.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 1.45;
    const ripple = document.createElement('span');
    ripple.className = 'motion-ripple';
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - r.left - size / 2}px`;
    ripple.style.top = `${e.clientY - r.top - size / 2}px`;
    host.appendChild(ripple);
    setTimeout(() => ripple.remove(), 520);
  });

  // 4) Parallax fluide sur les orbes de fond + le personnage guide
  const bg = document.querySelector('.ambient-bg');
  const guideStage = document.getElementById('guide-stage');
  const orbs = bg ? bg.querySelectorAll('.orb') : [];
  let tx = 0, ty = 0, cx = 0, cy = 0;

  window.addEventListener('pointermove', (e) => {
    tx = (e.clientX / window.innerWidth - 0.5) * 44;
    ty = (e.clientY / window.innerHeight - 0.5) * 34;
  }, { passive: true });

  function tickParallax() {
    cx += (tx - cx) * 0.065;
    cy += (ty - cy) * 0.065;
    orbs.forEach((orb, idx) => {
      const depth = (idx + 1) * 0.55;
      orb.style.marginLeft = `${cx * depth}px`;
      orb.style.marginTop = `${cy * depth}px`;
    });
    if (guideStage) {
      guideStage.style.marginLeft = `${(-cx * 0.28).toFixed(1)}px`;
      guideStage.style.marginTop = `${(-cy * 0.24).toFixed(1)}px`;
    }
    requestAnimationFrame(tickParallax);
  }
  requestAnimationFrame(tickParallax);

  // 5) Micro-rebond automatique quand un score / compteur change
  const scoreIds = ['sb-score-a', 'sb-score-b', 'cn-rem-a', 'cn-rem-b', 'hud-round'];
  scoreIds.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    let prev = el.textContent;
    const obs = new MutationObserver(() => {
      if (el.textContent === prev) return;
      prev = el.textContent;
      el.classList.remove('motion-score-pop');
      void el.offsetWidth;
      el.classList.add('motion-score-pop');
    });
    obs.observe(el, { childList: true, characterData: true, subtree: true });
  });

  // 6) Replay propre des animations de cascade lors d'un changement d'écran
  const screenObs = new MutationObserver((mutations) => {
    mutations.forEach((m) => {
      if (m.type !== 'attributes' || m.attributeName !== 'class') return;
      const el = m.target;
      if (!el.classList.contains('screen') || !el.classList.contains('active')) return;
      el.querySelectorAll('.stagger-item').forEach((item) => {
        item.style.animation = 'none';
        void item.offsetWidth;
        item.style.animation = '';
      });
    });
  });
  document.querySelectorAll('.screen').forEach((s) => {
    screenObs.observe(s, { attributes: true, attributeFilter: ['class'] });
  });
})();
