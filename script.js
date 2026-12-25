/* ============================================================
   FELIZ NAVIDAD — nieve, música, árbol y regalos interactivos
   ============================================================ */
(() => {
  'use strict';

  // Foto usada en el rompecabezas (cambia esta ruta si la foto correcta es otra)
  const PUZZLE_PHOTO = 'imagenes/Image 2026-12-24 at 6.20.16 PM.jpeg';

  /* ------------------------------------------------------------
     1. NIEVE ANIMADA (se conserva igual)
     ------------------------------------------------------------ */
  const canvas = document.getElementById('snow');
  const ctx = canvas.getContext('2d');
  let flakes = [];
  let snowBoost = 1;

  function resizeSnow() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = window.innerWidth < 720 ? 70 : 130;
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1 + Math.random() * 2.8,
      vy: 0.35 + Math.random() * 1.15,
      sway: 0.4 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.6
    }));
  }

  function drawSnow(time) {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    snowBoost += (1 - snowBoost) * 0.02;
    for (const f of flakes) {
      f.y += f.vy * snowBoost;
      f.x += Math.sin(time * 0.0007 * f.sway + f.phase) * 0.35;
      if (f.y > window.innerHeight + 6) { f.y = -6; f.x = Math.random() * window.innerWidth; }
      if (f.x < -6) f.x = window.innerWidth + 6;
      if (f.x > window.innerWidth + 6) f.x = -6;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
      ctx.fill();
    }
    requestAnimationFrame(drawSnow);
  }
  resizeSnow();
  requestAnimationFrame(drawSnow);

  /* ------------------------------------------------------------
     2. MÚSICA NAVIDEÑA (Web Audio — "Noche de Paz", sin archivos)
     ------------------------------------------------------------ */
  const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

  const MELODY = [
    [67, 1.5], [69, 0.5], [67, 1], [64, 2],
    [67, 1.5], [69, 0.5], [67, 1], [64, 2],
    [74, 2],   [74, 1],   [71, 1],
    [72, 2],   [72, 1],   [67, 1],
    [69, 2],   [69, 1],   [72, 1],
    [71, 1.5], [67, 0.5], [69, 2],
    [67, 1.5], [69, 0.5], [67, 1], [64, 2],
    [74, 2],   [74, 1],   [71, 1],
    [72, 2],   [72, 1],   [67, 1],
    [69, 2],   [69, 1],   [72, 1],
    [71, 1.5], [67, 0.5], [72, 3],
    [72, 2],   [76, 1],   [72, 1], [67, 4]
  ];
  const CHORDS = [[48, 55, 60], [43, 50, 55], [45, 52, 57], [41, 48, 53]];
  const BEAT = 60 / 92;

  class ChristmasMusic {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.enabled = true;
      this.started = false;
      this.timer = null;
      this.step = 0;
      this.nextTime = 0;
      this.nextChordTime = 0;
      this.chordIndex = 0;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.enabled ? 0.6 : 0.0001;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }

    start() {
      if (!this.ensureContext() || this.started) return;
      this.started = true;
      this.nextTime = this.ctx.currentTime + 0.12;
      this.nextChordTime = this.nextTime;
      this.timer = setInterval(() => this.schedule(), 90);
    }

    setEnabled(on) {
      this.enabled = on;
      if (this.ctx && this.master) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(on ? 0.6 : 0.0001, now, 0.08);
      }
    }

    schedule() {
      if (!this.ctx || !this.enabled) {
        if (this.ctx) this.nextTime = Math.max(this.nextTime, this.ctx.currentTime + 0.05);
        return;
      }
      while (this.nextTime < this.ctx.currentTime + 0.35) {
        const [note, beats] = MELODY[this.step % MELODY.length];
        const dur = beats * BEAT;
        this.bell(note, this.nextTime, dur, 0.16);
        while (this.nextChordTime <= this.nextTime + 0.02) {
          this.pad(CHORDS[this.chordIndex % CHORDS.length], this.nextChordTime, BEAT * 4);
          this.chordIndex++;
          this.nextChordTime += BEAT * 4;
        }
        this.nextTime += dur;
        this.step++;
        if (this.step % MELODY.length === 0) {
          this.nextTime += BEAT * 0.8;
          this.nextChordTime = this.nextTime;
        }
      }
    }

    bell(midi, time, dur, volume) {
      const f = midiToFreq(midi);
      const osc = this.ctx.createOscillator();
      const harm = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const gh = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, time);
      harm.type = 'triangle';
      harm.frequency.setValueAtTime(f * 2, time);
      const total = dur + 0.45;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(volume, time + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, time + total);
      gh.gain.setValueAtTime(0.0001, time);
      gh.gain.linearRampToValueAtTime(volume * 0.2, time + 0.012);
      gh.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(total, dur + 0.16));
      osc.connect(g); harm.connect(gh);
      g.connect(this.master); gh.connect(this.master);
      osc.start(time); osc.stop(time + total + 0.05);
      harm.start(time); harm.stop(time + total + 0.05);
    }

    pad(notes, time, dur) {
      for (const midi of notes) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(midiToFreq(midi), time);
        g.gain.setValueAtTime(0.0001, time);
        g.gain.linearRampToValueAtTime(0.032, time + 0.35);
        g.gain.setValueAtTime(0.032, time + Math.max(0.4, dur - 0.5));
        g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
        osc.connect(g); g.connect(this.master);
        osc.start(time); osc.stop(time + dur + 0.05);
      }
    }

    playChime() {
      if (!this.ensureContext() || !this.enabled) return;
      const now = this.ctx.currentTime + 0.02;
      [72, 76, 79, 84].forEach((n, i) => this.bell(n, now + i * 0.085, 0.7, 0.13));
    }

    playPlugClick() {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.06);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      osc.connect(g); g.connect(this.master);
      osc.start(now); osc.stop(now + 0.09);
    }
  }

  const music = new ChristmasMusic();
  const musicToggle = document.getElementById('music-toggle');

  function updateMusicButton() {
    const pressed = music.started && music.enabled;
    musicToggle.setAttribute('aria-pressed', String(pressed));
    musicToggle.querySelector('.music-icon').textContent = pressed ? '♫' : '♪';
  }
  musicToggle.addEventListener('click', () => {
    if (!music.started) { music.setEnabled(true); music.start(); }
    else { music.setEnabled(!music.enabled); }
    updateMusicButton();
  });

  /* ------------------------------------------------------------
     3. TRANSICIONES ENTRE PANTALLAS
     ------------------------------------------------------------ */
  const pages = Array.from(document.querySelectorAll('.page'));
  const veil = document.getElementById('transition-veil');
  let transitioning = false;

  function goToPage(id) {
    if (transitioning) return;
    transitioning = true;
    snowBoost = 3.6;
    veil.classList.remove('is-active');
    void veil.offsetWidth;
    veil.classList.add('is-active');

    setTimeout(() => {
      pages.forEach((p) => p.classList.toggle('page--active', p.id === id));
      if (id === 'arbol') requestAnimationFrame(drawCable);
      if (id === 'regalo-2') playHug();
    }, 430);

    setTimeout(() => {
      veil.classList.remove('is-active');
      transitioning = false;
    }, 1080);
  }

  document.getElementById('start-btn').addEventListener('click', () => {
    music.setEnabled(true);
    music.start();
    updateMusicButton();
    goToPage('arbol');
  });
  document.getElementById('back-home').addEventListener('click', () => goToPage('inicio'));
  document.querySelectorAll('[data-back]').forEach((btn) => {
    btn.addEventListener('click', () => goToPage('arbol'));
  });

  /* ------------------------------------------------------------
     4. LUCES DEL ÁRBOL SOBRE LA IMAGEN DE REFERENCIA
     ------------------------------------------------------------ */
  const treeLights = document.getElementById('tree-lights');
  const LIGHT_ROWS = [
    { y: 8,  n: 2, spread: 11 },
    { y: 20, n: 3, spread: 21 },
    { y: 34, n: 4, spread: 30 },
    { y: 48, n: 5, spread: 38 },
    { y: 62, n: 6, spread: 44 },
    { y: 76, n: 6, spread: 47 },
    { y: 88, n: 5, spread: 42 }
  ];
  const LIGHT_COLORS = ['#ffe07a', '#ff8fa3', '#9ef0bc', '#9ed8ff', '#fff2b0'];
  let lightDots = [];
  let dotIndex = 0;

  LIGHT_ROWS.forEach((row) => {
    for (let i = 0; i < row.n; i++) {
      const t = row.n === 1 ? 0.5 : i / (row.n - 1);
      const dot = document.createElement('span');
      dot.className = 'tree-light';
      dot.style.left = `${50 + (t - 0.5) * 2 * row.spread}%`;
      dot.style.top = `${row.y}%`;
      dot.style.setProperty('--light-color', LIGHT_COLORS[(dotIndex + Math.floor(row.y / 10)) % LIGHT_COLORS.length]);
      dot.style.setProperty('--delay', `${(dotIndex * 0.17) % 2.4}s`);
      dot.style.setProperty('--dur', `${1.6 + (dotIndex % 5) * 0.3}s`);
      treeLights.appendChild(dot);
      lightDots.push(dot);
      dotIndex++;
    }
  });

  /* ------------------------------------------------------------
     5. ENCHUFE / TOMACORRIENTE: ENCENDER Y APAGAR CUANDO QUIERA
     ------------------------------------------------------------ */
  const arbolSection = document.getElementById('arbol');
  const stage = document.getElementById('tree-stage');
  const cable = document.getElementById('cable');
  const cableShadow = document.getElementById('cable-shadow');
  const plug = document.getElementById('plug');
  const socket = document.getElementById('socket');
  const socketPlate = socket.querySelector('.socket-plate');
  const socketAction = document.getElementById('socket-action');
  const hint = document.getElementById('arbol-hint');
  const gifts = document.getElementById('gifts');
  const giftButtons = Array.from(document.querySelectorAll('.gift'));

  let plugged = false;
  let powered = false;
  let giftsUnlocked = false;
  let lightTimers = [];
  let dragging = false;
  let moved = false;
  let startPointer = { x: 0, y: 0 };
  let wasPlugged = false;

  function relCenter(el) {
    const r = el.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2 };
  }

  function drawCable() {
    const s = stage.getBoundingClientRect();
    const o = { x: s.width * 0.5, y: s.height * 0.8 }; // base del árbol en la imagen
    const p = relCenter(plug);
    const end = { x: p.x, y: p.y - 8 };
    const dx = end.x - o.x;
    const dy = end.y - o.y;
    const d = `M ${o.x.toFixed(1)} ${o.y.toFixed(1)} C ${(o.x + dx * 0.25).toFixed(1)} ${(o.y + 70).toFixed(1)}, ${(end.x - Math.max(24, dx * 0.3)).toFixed(1)} ${(end.y + 45).toFixed(1)}, ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
    cable.setAttribute('d', d);
    cableShadow.setAttribute('d', d);
  }

  function setPlugPosition(x, y) {
    plug.style.left = `${x}px`;
    plug.style.top = `${y}px`;
    drawCable();
  }

  function spawnSparks(x, y) {
    for (let i = 0; i < 14; i++) {
      const s = document.createElement('span');
      s.className = 'spark-burst';
      s.style.left = `${x}px`;
      s.style.top = `${y}px`;
      const angle = (Math.PI * 2 * i) / 14 + Math.random() * 0.3;
      const dist = 28 + Math.random() * 48;
      s.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      s.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
      stage.appendChild(s);
      setTimeout(() => s.remove(), 800);
    }
  }

  function clearLightTimers() {
    lightTimers.forEach((t) => clearTimeout(t));
    lightTimers = [];
  }

  function setPower(on) {
    powered = on;
    clearLightTimers();
    arbolSection.classList.toggle('tree--on', on);
    socket.classList.toggle('is-on', on);

    if (on) {
      lightDots.forEach((dot, i) => {
        lightTimers.push(setTimeout(() => dot.classList.add('is-lit'), 100 + i * 22));
      });
      music.playPlugClick();
      setTimeout(() => music.playChime(), 120);
      const target = relCenter(socketPlate);
      spawnSparks(target.x, target.y);
      hint.textContent = '¡Encendido! Toca el tomacorriente para apagarlo';
      socketAction.textContent = 'toca para apagar';
    } else {
      lightDots.forEach((dot) => dot.classList.remove('is-lit'));
      music.playPlugClick();
      hint.textContent = 'Apagado. Toca el tomacorriente para encenderlo';
      socketAction.textContent = 'toca para encender';
    }
    hint.classList.add('is-success');

    if (on && !giftsUnlocked) {
      giftsUnlocked = true;
      setTimeout(() => {
        gifts.classList.remove('gifts--locked');
        giftButtons.forEach((btn, i) => {
          btn.disabled = false;
          btn.animate(
            [{ transform: 'translateY(18px) scale(0.85)', opacity: 0.4 },
             { transform: 'translateY(-8px) scale(1.04)', opacity: 1 },
             { transform: 'translateY(0) scale(1)', opacity: 1 }],
            { duration: 550, delay: i * 120, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }
          );
        });
      }, 650);
    }
  }

  function plugIn() {
    const target = relCenter(socketPlate);
    plugged = true;
    plug.classList.remove('is-dragging', 'is-target');
    plug.classList.add('is-plugged');
    plug.setAttribute('aria-label', 'Enchufe conectado: toca el tomacorriente para apagar o enciende y apaga cuando quieras');
    setPlugPosition(target.x, target.y + 4);
    socket.classList.add('is-target');
    setTimeout(() => socket.classList.remove('is-target'), 900);
    setPower(true);
  }

  function unplug() {
    plugged = false;
    powered = false;
    clearLightTimers();
    plug.classList.remove('is-plugged', 'is-target');
    plug.setAttribute('aria-label', 'Enchufe del árbol: arrástralo al tomacorriente');
    plug.style.left = '';
    plug.style.top = '';
    arbolSection.classList.remove('tree--on');
    socket.classList.remove('is-on');
    lightDots.forEach((dot) => dot.classList.remove('is-lit'));
    hint.textContent = 'Arrastra el enchufe al tomacorriente para encender el árbol';
    hint.classList.remove('is-success');
    socketAction.textContent = 'encender / apagar';
    requestAnimationFrame(drawCable);
  }

  function togglePower() {
    if (!plugged) plugIn();
    else setPower(!powered);
  }

  function isNearSocket() {
    const p = relCenter(plug);
    const s = relCenter(socketPlate);
    return Math.hypot(p.x - s.x, p.y - s.y) < Math.max(78, stage.clientWidth * 0.09);
  }

  plug.addEventListener('pointerdown', (e) => {
    dragging = true;
    moved = false;
    wasPlugged = plugged;
    startPointer = { x: e.clientX, y: e.clientY };
    plug.classList.add('is-dragging');
    try { plug.setPointerCapture(e.pointerId); } catch (_) {}
  });

  plug.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    if (Math.hypot(e.clientX - startPointer.x, e.clientY - startPointer.y) > 6) moved = true;
    const s = stage.getBoundingClientRect();
    const x = Math.max(24, Math.min(s.width - 24, e.clientX - s.left));
    const y = Math.max(24, Math.min(s.height - 24, e.clientY - s.top));
    setPlugPosition(x, y);
    socket.classList.toggle('is-target', isNearSocket());
  });

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    plug.classList.remove('is-dragging');
    try { plug.releasePointerCapture(e.pointerId); } catch (_) {}
    if (isNearSocket()) {
      plugIn();
    } else if (moved) {
      if (wasPlugged) unplug();
      else {
        plug.style.left = '';
        plug.style.top = '';
        socket.classList.remove('is-target');
        requestAnimationFrame(drawCable);
      }
    }
  }
  plug.addEventListener('pointerup', endDrag);
  plug.addEventListener('pointercancel', endDrag);

  plug.addEventListener('click', () => {
    if (!moved) togglePower();
    moved = false;
  });
  socket.addEventListener('click', () => { if (!dragging) togglePower(); });
  socket.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); togglePower(); }
  });

  window.addEventListener('resize', () => {
    resizeSnow();
    if (plugged) {
      const target = relCenter(socketPlate);
      setPlugPosition(target.x, target.y + 4);
    } else if (!plug.style.left) {
      drawCable();
    } else {
      const s = stage.getBoundingClientRect();
      setPlugPosition(
        Math.min(s.width - 24, parseFloat(plug.style.left)),
        Math.min(s.height - 24, parseFloat(plug.style.top))
      );
    }
  });
  requestAnimationFrame(() => requestAnimationFrame(drawCable));

  /* ------------------------------------------------------------
     6. REGALOS -> PANTALLAS DE OBSEQUIOS
     ------------------------------------------------------------ */
  giftButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      btn.classList.remove('is-opening');
      void btn.offsetWidth;
      btn.classList.add('is-opening');
      music.playChime();
      const num = btn.dataset.gift;
      if (num === '1') resetPuzzle();
      setTimeout(() => goToPage(`regalo-${num}`), 460);
    });
  });

  /* ------------------------------------------------------------
     7. REGALO 1: ROMPECABEZAS INTERACTIVO (3x3, arrastrar e intercambiar)
     ------------------------------------------------------------ */
  const board = document.getElementById('puzzle-board');
  const progressEl = document.getElementById('puzzle-progress');
  const successEl = document.getElementById('puzzle-success');
  const hintBtn = document.getElementById('puzzle-hint');
  const shuffleBtn = document.getElementById('puzzle-shuffle');
  const GRID = 3;
  const TOTAL = GRID * GRID;
  let slots = [];
  let locked = [];
  let selected = null;
  let drag = null;

  board.style.setProperty('--puzzle-photo', `url("${PUZZLE_PHOTO}")`);

  function shuffleUnlocked() {
    const freePos = [];
    for (let p = 0; p < TOTAL; p++) if (!locked[slots[p]]) freePos.push(p);
    const freePieces = freePos.map((p) => slots[p]);
    for (let i = freePieces.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [freePieces[i], freePieces[j]] = [freePieces[j], freePieces[i]];
    }
    // Evita que queden piezas ya acertadas sin fijar
    if (freePieces.length > 1) {
      for (let i = 0; i < freePos.length; i++) {
        if (freePieces[i] === freePos[i]) {
          const k = (i + 1) % freePos.length;
          [freePieces[i], freePieces[k]] = [freePieces[k], freePieces[i]];
        }
      }
    }
    freePos.forEach((p, i) => { slots[p] = freePieces[i]; });
  }

  function updateProgress() {
    const count = locked.filter(Boolean).length;
    progressEl.textContent = `${count} / ${TOTAL} piezas`;
    if (count === TOTAL) {
      successEl.hidden = false;
      snowBoost = 3;
      music.playChime();
    }
  }

  function renderPuzzle() {
    board.innerHTML = '';
    slots.forEach((target, pos) => {
      const piece = document.createElement('button');
      piece.type = 'button';
      piece.className = 'puzzle-piece';
      if (locked[target]) piece.classList.add('is-locked');
      if (selected === pos) piece.classList.add('is-selected');
      const col = target % GRID;
      const row = Math.floor(target / GRID);
      piece.style.setProperty('--pos-x', `${(col / (GRID - 1)) * 100}%`);
      piece.style.setProperty('--pos-y', `${(row / (GRID - 1)) * 100}%`);
      piece.dataset.pos = String(pos);
      piece.dataset.target = String(target);
      piece.setAttribute('aria-label', `Pieza ${target + 1} en la casilla ${pos + 1}`);
      board.appendChild(piece);
    });
    updateProgress();
  }

  function swapPieces(a, b) {
    if (a === b || a == null || b == null) return;
    if (locked[slots[a]] || locked[slots[b]]) return;
    [slots[a], slots[b]] = [slots[b], slots[a]];
    let gained = false;
    [a, b].forEach((p) => {
      if (slots[p] === p && !locked[p]) { locked[p] = true; gained = true; }
    });
    if (gained) music.playChime();
    selected = null;
    renderPuzzle();
  }

  function resetPuzzle() {
    slots = Array.from({ length: TOTAL }, (_, i) => i);
    locked = Array(TOTAL).fill(false);
    selected = null;
    successEl.hidden = true;
    board.classList.remove('show-hint');
    hintBtn.setAttribute('aria-pressed', 'false');
    hintBtn.textContent = 'Ver pista';
    shuffleUnlocked();
    renderPuzzle();
  }

  board.addEventListener('pointerdown', (e) => {
    const piece = e.target.closest('.puzzle-piece');
    if (!piece || locked[Number(piece.dataset.target)]) return;
    const pos = Number(piece.dataset.pos);
    drag = { from: pos, startX: e.clientX, startY: e.clientY, moved: false, ghost: null, piece };
    try { piece.setPointerCapture(e.pointerId); } catch (_) {}
  });

  board.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 6) {
      drag.moved = true;
      const r = drag.piece.getBoundingClientRect();
      const ghost = document.createElement('div');
      ghost.className = 'puzzle-drag-ghost';
      ghost.style.setProperty('--puzzle-photo', `url("${PUZZLE_PHOTO}")`);
      ghost.style.backgroundPosition = drag.piece.style.backgroundPosition;
      ghost.style.width = `${r.width}px`;
      ghost.style.height = `${r.height}px`;
      document.body.appendChild(ghost);
      drag.ghost = ghost;
      drag.piece.style.opacity = '0.25';
    }
    if (drag.ghost) {
      drag.ghost.style.left = `${e.clientX}px`;
      drag.ghost.style.top = `${e.clientY}px`;
    }
  });

  function finishPuzzleDrag(e) {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.ghost) {
      d.ghost.remove();
      d.piece.style.opacity = '';
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const target = under && under.closest('.puzzle-piece');
      if (target) swapPieces(d.from, Number(target.dataset.pos));
      else renderPuzzle();
    } else {
      // Sin arrastre: seleccionar y luego tocar otra pieza para intercambiar
      if (selected === null) {
        selected = d.from;
        renderPuzzle();
      } else if (selected === d.from) {
        selected = null;
        renderPuzzle();
      } else {
        swapPieces(selected, d.from);
      }
    }
  }
  board.addEventListener('pointerup', finishPuzzleDrag);
  board.addEventListener('pointercancel', finishPuzzleDrag);

  hintBtn.addEventListener('click', () => {
    const on = board.classList.toggle('show-hint');
    hintBtn.setAttribute('aria-pressed', String(on));
    hintBtn.textContent = on ? 'Ocultar pista' : 'Ver pista';
  });
  shuffleBtn.addEventListener('click', () => {
    selected = null;
    shuffleUnlocked();
    renderPuzzle();
    music.playChime();
  });
  resetPuzzle();

  /* ------------------------------------------------------------
     8. REGALO 2: ANIMACIÓN DE LOS GATITOS ABRAZÁNDOSE
     ------------------------------------------------------------ */
  const catsStage = document.getElementById('cats-stage');
  const hugBtn = document.getElementById('hug-btn');

  function playHug() {
    catsStage.classList.remove('is-hugging');
    void catsStage.offsetWidth;
    setTimeout(() => catsStage.classList.add('is-hugging'), 160);
  }
  hugBtn.addEventListener('click', playHug);

  /* ------------------------------------------------------------
     9. REGALO 3: SOBRE Y CARTA
     ------------------------------------------------------------ */
  const envelope = document.getElementById('envelope');
  const letter = document.getElementById('letter');
  const letterHint = document.getElementById('letter-hint');
  const closeLetter = document.getElementById('close-letter');

  envelope.addEventListener('click', () => {
    envelope.classList.add('is-open');
    letterHint.textContent = 'Para ti, con todo mi cariño';
    setTimeout(() => { letter.hidden = false; }, 420);
    music.playChime();
  });
  closeLetter.addEventListener('click', () => {
    letter.hidden = true;
    envelope.classList.remove('is-open');
    letterHint.textContent = 'Toca el sobre para abrirlo';
  });
})();
