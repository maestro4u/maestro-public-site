'use strict';
(() => {
  const $ = s => document.querySelector(s);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motion.matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const progress = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)); };

  // hero video: pick 16:9 or 9:16, fall back to image slides if file is missing
  const video = $('#heroVideo'), media = $('#heroMedia');
  const portrait = matchMedia('(max-aspect-ratio: 3/4)').matches;
  const name = portrait ? 'hero-9x16' : 'hero-16x9';
  video.poster = `/assets/maestro/intro/editorial/hero/${name}-poster.jpg`;
  video.src = `/assets/maestro/intro/media/${name}.mp4`;
  video.addEventListener('loadeddata', () => { media.classList.add('has-video'); if (!paused) video.play().catch(() => {}); });
  video.addEventListener('error', () => media.classList.remove('has-video'));

  // Assign the file only once the closing section reaches half visibility.
  const closing = $('#closing'), film = $('#closingFilm');
  let inView = false;
  let unavailable = false;
  function syncClosing() {
    const still = paused || motion.matches || unavailable;
    closing.classList.toggle('still', still);
    closing.classList.toggle('waiting', !still && film.currentTime < 16);
    closing.classList.toggle('shade', !still && film.currentTime >= 14.3 && film.currentTime < 24);
    if (still) {
      film.pause();
    } else if (inView && film.paused && !film.ended) {
      if (!film.hasAttribute('src')) {
        const aspect = matchMedia('(orientation: portrait)').matches ? '9x16' : '16x9';
        film.src = `/assets/maestro/intro/media/ending-${aspect}-v3.mp4`;
      }
      film.play().catch(error => {
        if (error.name !== 'AbortError') showPoster();
      });
    }
  }
  function showPoster() {
    unavailable = true;
    syncClosing();
  }
  film.addEventListener('error', showPoster);
  film.addEventListener('timeupdate', syncClosing);
  film.addEventListener('ended', syncClosing);
  motion.addEventListener('change', syncClosing);
  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= 0.5;
    syncClosing();
  }, {threshold: 0.5}).observe(closing);

  // motion toggle
  const btn = $('#motionBtn');
  const setPaused = v => {
    paused = v; document.documentElement.classList.toggle('paused', v);
    btn.setAttribute('aria-pressed', v); $('#motionIcon').textContent = v ? '▶' : 'Ⅱ';
    $('#motionText').textContent = v ? '움직임 다시 보기' : '움직임 멈추기';
    if (v) video.pause(); else video.play().catch(() => {});
    syncClosing();
    tick();
  };
  btn.addEventListener('click', () => setPaused(!paused));


  // seasonal playlist (_data/main_music.yml): off by default, the visitor picks a track,
  // the choice is remembered, and the next track follows when one ends.
  const music = $('#heroMusic'), sBtn = $('#soundBtn'), vol = $('#soundVol'), ctrls = $('#controls'), sErr = $('#soundError');
  const tBtn = $('#trackBtn'), list = $('#playlist'), tName = $('#trackName');
  const tracks = JSON.parse($('#musicData').textContent || '[]');
  const trackButtons = [...list.querySelectorAll('[data-track]')];
  const KEY = 'maestro.mainTrack';
  // target = the track the visitor asked for last; switching = a fade-out before a track change is pending
  let cur = 0, target = 0, switching = false, musicOn = false, turn = 0, fadeTimer = 0;
  try { const saved = tracks.findIndex(t => t.id === localStorage.getItem(KEY)); if (saved >= 0) cur = target = saved; } catch (e) {}
  const level = () => vol.value / 100;
  function fade(target, done) {
    clearInterval(fadeTimer); const from = music.volume, t0 = performance.now();
    fadeTimer = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / 600); music.volume = from + (target - from) * k; if (k === 1) { clearInterval(fadeTimer); done && done(); } }, 30);
  }
  function reflectMusic() {
    ctrls.classList.toggle('is-playing', musicOn); sBtn.setAttribute('aria-pressed', musicOn);
    sBtn.setAttribute('aria-label', musicOn ? '배경음악 끄기' : '배경음악 켜기'); $('#soundText').textContent = musicOn ? '음악 끄기' : '음악 켜기';
    tName.textContent = tracks[cur] ? tracks[cur].title : '';
    trackButtons.forEach((b, i) => b.setAttribute('aria-pressed', i === cur));
  }
  function load(i) { cur = target = i; switching = false; music.src = tracks[i].src; try { localStorage.setItem(KEY, tracks[i].id); } catch (e) {} reflectMusic(); }
  async function playMusic() {
    const my = ++turn; sErr.textContent = '';
    if (!music.src) load(cur);
    musicOn = true; reflectMusic();
    try {
      music.volume = 0; await music.play();
      if (my !== turn || !musicOn) { if (!musicOn) music.pause(); return; }
      fade(level());
    } catch (e) {
      if (my !== turn) return;
      musicOn = false; reflectMusic(); sErr.textContent = '음악을 불러오지 못했습니다.';
    }
  }
  function stopMusic() {
    // stopping cancels any pending change, so the requested track falls back to the one loaded
    const my = ++turn; musicOn = false; switching = false; target = cur; reflectMusic();
    fade(0, () => { if (!musicOn && my === turn) music.pause(); });
  }
  function choose(i) {
    closeList();
    if (!musicOn) { switching = false; load(i); return playMusic(); }
    if (i === target) return;
    // back to the track still playing: cancel the pending change and fade it back in
    if (i === cur) { target = i; switching = false; ++turn; fade(level()); reflectMusic(); return; }
    target = i; switching = true; const my = ++turn;
    fade(0, () => { if (my !== turn) return; switching = false; load(i); playMusic(); });
  }
  function closeList() { list.hidden = true; tBtn.setAttribute('aria-expanded', 'false'); }
  sBtn.addEventListener('click', () => musicOn ? stopMusic() : playMusic());
  tBtn.addEventListener('click', e => { e.stopPropagation(); const open = list.hidden; list.hidden = !open; tBtn.setAttribute('aria-expanded', open); });
  trackButtons.forEach(b => b.addEventListener('click', () => choose(+b.dataset.track)));
  document.addEventListener('click', e => { if (!list.hidden && !list.contains(e.target)) closeList(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeList(); });
  // a track that ends during a pending change goes straight to the requested track
  music.addEventListener('ended', () => { if (musicOn && tracks.length) { load(switching ? target : (cur + 1) % tracks.length); playMusic(); } });
  // while a track change is fading out, keep its timer; the new level applies when the next track fades in
  vol.addEventListener('input', () => { if (musicOn && !switching) { clearInterval(fadeTimer); music.volume = level(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && musicOn) stopMusic(); });
  reflectMusic();

  // word split
  const wt = $('#wordsText'); const gold = wt.dataset.gold.split(',');
  wt.innerHTML = wt.textContent.split(' ').map(w => `<span class="${gold.some(g => w.includes(g)) ? 'gold' : ''}">${w}</span>`).join(' ');
  const words = [...wt.children];

  // tiles
  const tiles = $('#tiles');
  $('#tPrev').onclick = () => tiles.scrollBy({ left: -400, behavior: 'smooth' });
  $('#tNext').onclick = () => tiles.scrollBy({ left: 400, behavior: 'smooth' });

  // reveal
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: .15 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  const hero = $('#hero'), heroCopy = $('#heroCopy'), heroAfter = $('#heroAfter'), cue = $('#scrollCue');
  const seq = $('#field'), frames = [...document.querySelectorAll('.seq-frame')], labels = [...$('#seqLabel').children], bars = [...document.querySelectorAll('#seqBar b')];
  const wordsSec = $('#learning'), wordsBg = $('#wordsBg');
  const exp = $('#life'), win = $('#expandWin'), expImg = $('#expandImg'), expCopy = $('#expandCopy');

  function tick() {
    const still = paused;
    // hero: full-bleed -> framed card
    const p = progress(hero);
    const k = still ? 0 : seg(p, .1, .7);
    const mobile = innerWidth < 760;
    const s = 1 - k * (mobile ? .16 : .3);
    media.style.transform = `scale(${s})`;
    media.style.borderRadius = `${k * 28 / s}px`;
    heroCopy.style.opacity = 1 - seg(p, .05, .35);
    heroCopy.style.transform = `translateY(${-seg(p, 0, .4) * 80}px)`;
    const a = seg(p, .45, .75);
    heroAfter.style.opacity = a; heroAfter.style.transform = `translateY(${(1 - a) * 30}px)`;
    cue.style.opacity = 1 - seg(p, 0, .08);

    // sequence: crossfade 3 frames
    const q = progress(seq) * 3;
    frames.forEach((f, i) => {
      const local = q - i;
      const op = i === 0 ? 1 - clamp(local - .85, 0, .3) / .3 : clamp((local + .15) / .3) * (i === 2 ? 1 : 1 - clamp(local - .85, 0, .3) / .3);
      f.style.opacity = op;
      f.style.transform = still ? 'none' : `scale(${1.15 - clamp(local + .15, 0, 1.15) * .13})`;
    });
    const idx = Math.min(2, Math.floor(q));
    labels.forEach((l, i) => l.classList.toggle('on', i === idx));
    $('#seqNum').textContent = '0' + (idx + 1);
    bars.forEach((b, i) => b.style.transform = `scaleX(${clamp(q - i)})`);

    // words
    const w = seg(progress(wordsSec), .08, .85);
    const lit = Math.round(w * words.length);
    words.forEach((el, i) => el.classList.toggle('lit', still || i < lit));
    wordsBg.style.transform = still ? 'none' : `scale(${1.12 - w * .12})`;

    // expanding window
    const e = still ? 1 : seg(progress(exp), .05, .6);
    const iy = 18 * (1 - e), ix = (mobile ? 8 : 22) * (1 - e), rr = 28 * (1 - e);
    win.style.clipPath = `inset(${iy}% ${ix}% ${iy}% ${ix}% round ${rr}px)`;
    expImg.style.transform = `scale(${1.25 - e * .25})`;
    const c = still ? 1 : seg(progress(exp), .45, .75);
    expCopy.style.opacity = c; exp.style.setProperty('--shade', c); expCopy.style.transform = `translateY(${(1 - c) * 30}px)`;
  }
  let raf = 0;
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; tick(); }); }, { passive: true });
  addEventListener('resize', tick);
  if (paused) setPaused(true);
  else { syncClosing(); tick(); }
})();
