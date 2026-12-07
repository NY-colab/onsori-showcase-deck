/* 온소리 자막 in YouTube 성과공유회 웹 발표: 장면별 전환 효과음, 장마다 다른 배경음악, 소리 자막.
   All sounds are real recordings released under CC0 or CC BY (Freesound, Jamendo, found through Openverse),
   trimmed and levelled for this deck; their credits are listed in the 출처 panel and in assets/credits.txt.
   The captions follow the product's own rules:
   - music and sound effects are separate, labelled lines; music sits above effects
   - 가치봄 marks: effects in ♪ … ♪, music in ♬ … ♬
   - the same music continuing is shown as ♬♬ (here: when a slide's tune comes round again)
   - three depths of information: 간결하게 · 기본 · 자세하게 (keys 1 · 2 · 3)
   - each kind can be switched on and off (Alt+2 effects, Alt+3 music, as in the extension)
   - the captions can be dragged anywhere; double-click puts them back */
(() => {
  'use strict';
  const DEPTHS = ['간결하게', '기본', '자세하게'];
  const BASE = (() => { try { return new URL('.', document.currentScript.src).href; } catch (e) { return 'assets/'; } })();
  const store = {
    get(k, d) { try { const v = localStorage.getItem('deck-' + k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('deck-' + k, v); } catch (e) { /* private mode */ } },
  };
  const state = {
    sfxOn: store.get('sfx', 'on') !== 'off',
    bgmOn: store.get('bgm', 'on') !== 'off',
    depth: Math.min(2, Math.max(0, parseInt(store.get('depth', '1'), 10) || 0)),
    capSfx: store.get('cap-sfx', 'on') !== 'off',
    capMusic: store.get('cap-music', 'on') !== 'off',
  };
  const dB = x => Math.pow(10, x / 20);

  // ------------------------------------------------------------------ the recordings
  // every file is peak-levelled to -3 dBTP; gain (dB) evens out how loud each one feels. text: [간결하게, 기본, 자세하게]
  const SFX = {
    // two recordings: a harp run up, raised a whole tone into slide 2's key (A major), capped by a crystal bell on its top note
    sparkle: { file: 'sfx/sparkle.mp3', gain: -5.1, text: ['반짝반짝', '하프와 맑은 종소리', '하프 소리가 빠르게 높이 올라가다 맑은 종소리로 반짝 마무리되는 소리'],
      credit: [['Harp harpo orchestral key glissando pitch up positive ui interface.wav', 'ryusa', 'CC BY 4.0', 'https://freesound.org/people/ryusa/sounds/531125', '하프'],
        ['Crystal Twinkle', 'LaurenPonder', 'CC0', 'https://freesound.org/people/LaurenPonder/sounds/639429', '종소리']] },
    knock: { file: 'sfx/knock.mp3', gain: 0, text: ['똑똑똑', '문 두드리는 소리', '똑똑똑, 나무 문을 조심스럽게 세 번 두드리는 소리'],
      credit: ['Cautious Door Knocking 02.wav', 'MATRIXXX_', 'CC0', 'https://freesound.org/people/MATRIXXX_/sounds/519418'] },
    steps: { file: 'sfx/steps.mp3', gain: 0, text: ['저벅저벅', '걸어가는 구두 발소리', '저벅저벅, 단단한 길을 구두로 네 걸음 걷는 소리'],
      credit: ['footsteps shoes walk road asphalt hard.flac', 'kyles', 'CC0', 'https://freesound.org/people/kyles/sounds/637556'] },
    paper: { file: 'sfx/paper.mp3', gain: 0, text: ['사락', '종이 넘기는 소리', '사락, 책장을 한 장 넘기는 소리'],
      credit: ['Page_Turn_24.wav', 'Koops', 'CC BY 4.0', 'https://freesound.org/people/Koops/sounds/20258'] },
    shutter: { file: 'sfx/shutter.mp3', gain: 0, text: ['찰칵', '카메라 셔터 소리', '찰칵, 필름 카메라 셔터가 한 번 열렸다 닫히는 소리'],
      credit: ['Camera shutter analogue film SLR 1/4 01', 'cabled_mess', 'CC0', 'https://freesound.org/people/cabled_mess/sounds/338220'] },
    notify: { file: 'sfx/notify.mp3', gain: -6.9, text: ['띠리링', '업데이트 알림음', '띠리링, 세 음이 차례로 올라가는 알림음'],
      credit: ['Up Chime 2', 'FoolBoyMedia', 'CC BY 4.0', 'https://freesound.org/people/FoolBoyMedia/sounds/352666'] },
    rise: { file: 'sfx/rise.mp3', gain: -4.7, text: ['쭈욱', '점점 커지는 효과음', '쭈욱, 숫자가 올라가는 동안 점점 커지는 소리'],
      credit: ['Riser', 'Rizzard', 'CC0', 'https://freesound.org/people/Rizzard/sounds/561207'] },
    click: { file: 'sfx/click.mp3', gain: -3, text: ['딸깍', '마우스 클릭 소리', '딸깍, 마우스 버튼을 눌렀다 떼는 소리'],
      credit: ['left mouse click', 'Gee-Jay', 'CC0', 'https://freesound.org/people/Gee-Jay/sounds/172503'] },
    applause: { file: 'sfx/applause.mp3', gain: -1.4, text: ['짝짝짝', '박수 소리', '짝짝짝, 관객이 함께 손뼉 치는 소리'],
      credit: ['Applause 1.WAV', 'Sandermotions', 'CC0', 'https://freesound.org/people/Sandermotions/sounds/277022'] },
    back: { file: 'sfx/back.mp3', gain: -3.4, text: ['휙', '이전 장으로 넘기는 소리', '휙, 바람을 가르며 이전 장으로 넘어가는 소리'],
      credit: ['Swosh swoosh whoosh air sound, free, high quality', 'qubodup', 'CC0', 'https://freesound.org/people/qubodup/sounds/60026'] },
    fwd: { file: 'sfx/fwd.mp3', gain: 0, text: ['휙', '다음 장으로 넘기는 소리', '휙, 바람을 가르며 다음 장으로 넘어가는 소리'],
      credit: ['Swipe Whoosh', 'qubodup', 'CC0', 'https://freesound.org/people/qubodup/sounds/60007'] },
  };
  // which effect greets each slide (going forward); going back always sounds 'back'
  const SFX_FOR = { product: 'sparkle', why: 'knock', journey: 'steps', advice: 'paper', field: 'shutter', reflect: 'notify', survey: 'rise', demo: 'click', thanks: 'applause' };

  // music files are levelled to -20 LUFS. native: the file is a seamless loop; otherwise each pass keeps
  // ringing for xf seconds past loopEnd while the next pass starts on the beat at loopStart.
  // captions name what each recording holds, from the uploader's description and tags and from measurement
  // (key and mode, tempo, share of drum/clap hits): ov/facts.json, ov/tags.json
  const TRACKS = {
    // loopStart skips the near-silent lead the source preview carries, so the loop does not stutter
    calm: { file: 'bgm/calm.mp3', native: true, loopStart: 0.076, loopEnd: 48.013,
      text: ['잔잔한 피아노', '느린 박자의 부드러운 피아노 연주', '피아노 한 대가 느린 박자로 부드러운 선율을 이어 가는 잔잔하고 따뜻한 연주'],
      credit: ['Soft Piano Loop #2', 'ispeakwaves', 'CC BY 4.0', 'https://freesound.org/people/ispeakwaves/sounds/384935'] },
    // slide 2 had a music box lullaby in C# minor that read as gloomy; nylon guitar, claps and Latin percussion in A major
    happy: { file: 'bgm/happy.mp3', loopStart: 0.303, loopEnd: 34.956, xf: 1.5,
      text: ['경쾌한 기타', '기타와 손뼉이 어우러진 경쾌한 연주', '나일론 기타가 밝은 선율을 튕기고 손뼉과 라틴 타악기가 신나는 박자를 더하는 연주'],
      credit: ['Happy Strings.wav', 'Bigvegie', 'CC0', 'https://freesound.org/people/Bigvegie/sounds/683104'] },
    keys: { file: 'bgm/keys.mp3', loopStart: 0.461, loopEnd: 19.623, xf: 2.5,
      text: ['통기타와 건반', '통기타에 건반을 얹은 편안한 연주', '되풀이되는 통기타 반주 위로 건반이 느긋한 선율을 얹는 평화롭고 여유로운 연주'],
      credit: ['Acoustic Guitar and Keys - Plains Soundtrack', 'tyballer92', 'CC0', 'https://freesound.org/people/tyballer92/sounds/449812'] },
    walk: { file: 'bgm/walk.mp3', loopStart: 0.37, loopEnd: 43.837, xf: 1.2,
      text: ['우쿨렐레', '통통 튀는 우쿨렐레 화음 연주', '우쿨렐레 한 대가 밝은 화음을 차례로 짚어 가는 소박하고 가벼운 연주, 걷는 듯한 빠르기'],
      credit: ['Ukulele short chorded melody', 'el_boss', 'CC0', 'https://freesound.org/people/el_boss/sounds/643566'] },
    lofi: { file: 'bgm/lofi.mp3', loopStart: 1.068, loopEnd: 25.269, xf: 1.2,
      text: ['로파이 기타', '차분한 로파이 기타 연주', '빈티지한 질감의 기타가 짧은 단조 선율을 되풀이하는 차분하고 편안한 로파이 연주'],
      credit: ['Lofi Guitar Loop EM 119 BPM(3).wav', 'holizna', 'CC0', 'https://freesound.org/people/holizna/sounds/629150'] },
    // the file's first 20 ms are the source preview's silent lead and attack ramp
    jazz: { file: 'bgm/jazz.mp3', native: true, loopStart: 0.02, loopEnd: 33.103,
      text: ['스무드 재즈', '기타와 베이스의 부드러운 재즈 연주', '재즈 기타 선율에 콘트라베이스와 브러시 드럼이 가볍게 스윙 리듬을 맞추는 스무드 재즈'],
      credit: ['Jazzy Vibes #36 - Loop - Smooth Jazz', 'Tri-Tachyon', 'CC BY 4.0', 'https://freesound.org/people/Tri-Tachyon/sounds/466478'] },
    bright: { file: 'bgm/bright.mp3', native: true, loopStart: 0.027, loopEnd: 57.633,
      text: ['신나는 연주', '빠른 박자의 밝고 신나는 연주', '힘찬 리듬이 빠른 박자로 이끌어 가는 밝고 신나는 연주, 기운이 넘치는 분위기'],
      credit: ['Upbeat loop', 'mistermender', 'CC0', 'https://freesound.org/people/mistermender/sounds/512340'] },
    lift: { file: 'bgm/lift.mp3', loopStart: 0.07, loopEnd: 48.065, xf: 1.5,
      text: ['희망찬 앰비언트', '드럼 박자가 이어지는 희망찬 앰비언트 음악', '넓게 퍼지는 신시사이저 위로 일정한 드럼 박자가 이어지며 희망차게 올라가는 앰비언트 음악'],
      credit: ['Overlook (uplifting ambient loop)', 'SondreDrakensson', 'CC0', 'https://freesound.org/people/SondreDrakensson/sounds/506495'] },
    warm: { file: 'bgm/warm.mp3', loopStart: 0.666, loopEnd: 52.635, xf: 3.0,
      text: ['피아노와 현악', '피아노와 현악기의 서정적인 연주', '피아노 선율에 현악기가 부드럽게 겹쳐지는 서정적이고 차분한 클래식풍 연주'],
      credit: ['Prélude', 'Ehma', 'CC BY 3.0', 'https://www.jamendo.com/track/1687390'] },
  };
  const STOP_TEXT = ['음악 멈춤', '음악이 잦아들며 멈춤', '음악이 서서히 잦아들다 멈춤'];
  // every slide has its own tune, in talk order; the demo has its own sound, so the music steps aside there
  const SECTION = { cover: 'calm', product: 'happy', why: 'keys', journey: 'walk', advice: 'lofi', field: 'jazz', reflect: 'bright', survey: 'lift', demo: null, thanks: 'warm' };
  const ORDER = Object.keys(SECTION);
  const SFX_BUS = -3, BGM_BUS = -13;   // effects stand about 12 dB above the music bed

  // ------------------------------------------------------------------ loading: fetched after the page has loaded, decoded without
  // waiting for a press (an OfflineAudioContext decodes without the autoplay rule); effects first, then music in talk order.
  // Music stays compressed until it is near: only the tunes of this slide and the slides on either side are decoded
  // (a decoded minute of stereo takes about 20 MB), and tunes left behind are let go.
  const bufs = {}, packed = {}, decoding = {};
  let decoder = null, lastId = null, musicName = null;
  function decode(ab) {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    decoder = decoder || new OAC(2, 1, 44100);
    return new Promise((res, rej) => { const p = decoder.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); });
  }
  const fetchFile = file => fetch(BASE + file).then(r => { if (!r.ok) throw new Error(file + ' ' + r.status); return r.arrayBuffer(); });
  function loadOne(key, file) {
    return fetchFile(file).then(decode).then(b => { bufs[key] = b; return b; }).catch(() => null);   // a missing file only means that sound stays silent
  }
  function decodeTrack(k) {
    if (bufs['bgm:' + k]) return Promise.resolve(bufs['bgm:' + k]);
    if (!packed[k]) return Promise.resolve(null);
    // decoding hands the bytes over, so decode a copy and keep the file for later visits
    return decoding[k] || (decoding[k] = decode(packed[k].slice(0)).then(b => { delete decoding[k]; bufs['bgm:' + k] = b; return b; },
      () => { delete decoding[k]; return null; }));
  }
  function nearby(id) {
    const i = Math.max(0, ORDER.indexOf(id)), keep = new Set();
    [i, i + 1, i - 1].forEach(j => { const t = SECTION[ORDER[j]]; if (t) keep.add(t); });   // this slide first, then the next
    if (musicName) keep.add(musicName);
    return keep;
  }
  let decodeChain = Promise.resolve();
  function want(id) {
    const keep = nearby(id);
    Object.keys(TRACKS).forEach(k => { if (!keep.has(k)) delete bufs['bgm:' + k]; });   // a fading track keeps its own reference
    decodeChain = decodeChain.then(() => [...keep].reduce((p, k) => p.then(() => decodeTrack(k)), Promise.resolve()));
    return decodeChain;
  }
  let readyP = null;
  function loadAll() {
    if (readyP) return readyP;
    const fx = Object.keys(SFX).map(k => loadOne('sfx:' + k, SFX[k].file));
    const tunes = [...new Set(ORDER.map(id => SECTION[id]).filter(Boolean))];
    readyP = Promise.all(fx).then(() => tunes.reduce((p, k) => p.then(() => fetchFile(TRACKS[k].file)
      .then(ab => { packed[k] = ab; if (nearby(lastId).has(k)) return want(lastId); }, () => null)), Promise.resolve()));
    return readyP;
  }
  // tests and the listen-through render need every tune at once
  const decodeAll = () => loadAll().then(() => Promise.all(Object.keys(TRACKS).map(decodeTrack)));
  if (document.readyState === 'complete') setTimeout(loadAll, 300); else addEventListener('load', () => setTimeout(loadAll, 300));

  // ------------------------------------------------------------------ playback
  function makeGraph(c) {
    const g = { c };
    g.master = c.createGain(); g.master.gain.value = 1; g.master.connect(c.destination);
    g.sfx = c.createGain(); g.sfx.gain.value = dB(SFX_BUS); g.sfx.connect(g.master);
    g.bgm = c.createGain(); g.bgm.gain.value = dB(BGM_BUS); g.bgm.connect(g.master);
    return g;
  }
  // returns how long the effect lasts, or 0 when its file is not ready (then no caption either)
  function playSfx(g, key, t) {
    const b = bufs['sfx:' + key];
    if (!b) return 0;
    const s = g.c.createBufferSource(), a = g.c.createGain();
    s.buffer = b; a.gain.value = dB(SFX[key].gain);
    s.connect(a); a.connect(g.sfx); s.start(t);
    return b.duration;
  }
  // fades run evenly in decibels between full level and -40 dB (inaudible under the bed's -33 LUFS), so the music
  // eases in and out instead of dropping most of its level in the first instant
  const FADE_IN = 1.2, FLOOR = 0.01;
  function fadeIn(tr, t) {
    const p = tr.gain.gain;
    p.cancelScheduledValues(0); p.setValueAtTime(FLOOR, t); p.exponentialRampToValueAtTime(1, t + FADE_IN);
    tr.fade = [t, t + FADE_IN];
  }
  // the track's own gain at time t, worked out from its fade-in (the AudioParam cannot be asked about a future time)
  function gainAt(tr, t) {
    const [a, b] = tr.fade;
    return t <= a ? FLOOR : t >= b ? 1 : FLOOR * Math.pow(1 / FLOOR, (t - a) / (b - a));
  }
  function startTrack(g, name, t0) {
    const gain = g.c.createGain();
    gain.gain.value = 0;
    gain.connect(g.bgm);
    const tr = { name, def: TRACKS[name], gain, next: t0, offset: TRACKS[name].loopStart, sources: [], stopped: false, started: false };
    fadeIn(tr, t0);
    return tr;
  }
  function scheduleUntil(g, tr, until) {
    const d = tr.def, b = bufs['bgm:' + tr.name];
    if (!b || tr.stopped) return false;
    const c = g.c;
    if (!tr.started && tr.next < c.currentTime) {   // the file arrived after the slide began: fade in from here
      tr.next = c.currentTime + 0.05;
      fadeIn(tr, tr.next);
    }
    if (!tr.started) tr.wrapAt = tr.next + d.loopEnd - d.loopStart;   // when the tune first comes round again
    if (d.native) {
      if (tr.started) return true;
      const s = c.createBufferSource();
      s.buffer = b; s.loop = true; s.loopStart = d.loopStart; s.loopEnd = d.loopEnd;
      s.connect(tr.gain); s.start(tr.next, d.loopStart);
      tr.sources.push(s); tr.started = true;
      return true;
    }
    while (tr.next < until) {
      const s = c.createBufferSource(), e = c.createGain(), t = tr.next, len = d.loopEnd - tr.offset;
      s.buffer = b; s.connect(e); e.connect(tr.gain);
      e.gain.value = 0;
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + 0.03);         // declick only: the downbeat keeps its attack
      e.gain.setValueAtTime(1, t + len); e.gain.linearRampToValueAtTime(0, t + len + d.xf);   // the old pass rings on under the new one
      s.start(t, tr.offset); s.stop(t + len + d.xf + 0.05);
      tr.sources.push(s);
      s.onended = () => { const i = tr.sources.indexOf(s); if (i >= 0) tr.sources.splice(i, 1); };
      tr.next = t + len; tr.offset = d.loopStart; tr.started = true;
    }
    return true;
  }
  // an explicit starting point is needed: once the fade-in has ended there is no event at t, and a ramp added then
  // would run from the fade-in's end (seconds ago), so the music would drop out at once instead of fading
  function fadeOutAt(tr, t, fade) {
    tr.stopped = true;
    const p = tr.gain.gain;
    const v = gainAt(tr, t);
    p.cancelScheduledValues(t);
    p.setValueAtTime(v, t);
    p.exponentialRampToValueAtTime(Math.min(FLOOR, v), t + fade);
    p.linearRampToValueAtTime(0, t + fade + 0.05);
    tr.sources.forEach(s => { try { s.stop(t + fade + 0.1); } catch (e) { /* already stopping */ } });
  }

  // ------------------------------------------------------------------ live engine
  let g = null, track = null, lastSfx = null;
  function audio() {
    if (!g) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { g = makeGraph(new AC()); } catch (e) { return null; }
      loadAll();
      setInterval(pump, 200);
    }
    if (g.c.state === 'suspended') g.c.resume();
    return g;
  }
  function pump() {
    if (!g || !track) return;
    const was = track.started;
    scheduleUntil(g, track, g.c.currentTime + 1.5);
    if (!was && track.started && track.onStart) { track.onStart(); track.onStart = null; }
    // the slide has outlasted one pass of its tune: the same music goes on, shown the product's way
    if (track.started && !track.wrapped && g.c.currentTime >= track.wrapAt) { track.wrapped = true; show(lines.music, 'cont', 1500); }
  }
  // returns 'new' | 'same' | 'stop' | null; 'new' fires onStart once the music really sounds
  function setMusic(name, onStart) {
    if (!state.bgmOn) name = null;
    if (name === musicName) return musicName ? 'same' : null;
    const a = audio();
    if (!a) return null;
    const now = a.c.currentTime, prev = musicName;
    if (track) { fadeOutAt(track, now, name ? 1.0 : 2.2); track = null; }
    musicName = name;
    // the next tune comes in while the last one is still easing out, under the slide's effect
    if (name) { track = startTrack(a, name, now + (prev ? 0.3 : 0.05)); track.onStart = onStart; pump(); return 'new'; }
    return prev ? 'stop' : null;
  }

  // ------------------------------------------------------------------ captions
  const cc = document.createElement('div');
  cc.className = 'cc'; cc.setAttribute('aria-hidden', 'true');
  cc.innerHTML = '<p class="cc-line cc-music"><span class="cc-k">음악</span><span class="cc-t"></span></p>'
    + '<p class="cc-line cc-sfx"><span class="cc-k">효과음</span><span class="cc-t"></span></p>';
  const toast = document.createElement('p');
  toast.className = 'cc-toast'; toast.setAttribute('role', 'status');
  document.body.append(cc, toast);
  const lines = {
    music: { kind: 'music', el: cc.children[0], src: null, timer: 0, wait: 0 },
    sfx: { kind: 'sfx', el: cc.children[1], src: null, timer: 0, wait: 0 },
  };
  function text(line) {
    const s = line.src;
    if (line.kind === 'music') return s === 'cont' ? '♬♬' : '♬ ' + s[state.depth] + ' ♬';
    return '♪ ' + s[state.depth] + ' ♪';
  }
  function hide(line) {
    clearTimeout(line.timer);
    if (!line.el.classList.contains('on')) return;
    line.el.classList.add('leave');
    line.timer = setTimeout(() => line.el.classList.remove('on', 'leave'), 200);
  }
  function show(line, src, ms, delay) {
    if (!(line.kind === 'music' ? state.capMusic : state.capSfx)) return;
    clearTimeout(line.wait);
    line.wait = setTimeout(() => {
      clearTimeout(line.timer);
      line.src = src;
      const t = text(line);
      line.el.lastChild.textContent = t;
      line.el.classList.remove('on', 'leave');
      void line.el.offsetWidth;            // restart the arrival so every new caption is noticed
      line.el.classList.add('on');
      // a long, detailed caption stays up long enough to be read (about 12 characters a second)
      line.timer = setTimeout(() => hide(line), Math.max(ms, 1000 + t.length * 85));
    }, delay || 0);
  }
  const showTune = () => { if (musicName) show(lines.music, TRACKS[musicName].text, 3200, 250); };
  let toastTimer = 0;
  function say(msg) {
    toast.textContent = msg;
    toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('on'), 1500);
  }

  // drag the captions anywhere, as in the extension; double-click resets
  let off = (() => { try { return JSON.parse(store.get('cc-pos', '[0,0]')); } catch (e) { return [0, 0]; } })();
  function place() { cc.style.transform = 'translate(calc(-50% + ' + (off[0] * innerWidth) + 'px), ' + (off[1] * innerHeight) + 'px)'; }
  place();
  addEventListener('resize', place);
  let drag = null;
  cc.addEventListener('pointerdown', e => {
    if (!e.target.closest('.cc-line')) return;
    e.preventDefault(); e.stopPropagation();
    drag = { x: e.clientX, y: e.clientY, o: off.slice() };
    cc.setPointerCapture(e.pointerId); cc.classList.add('drag');
    // keep a caption that is being moved on screen
    Object.values(lines).forEach(l => { if (l.el.classList.contains('on')) clearTimeout(l.timer); });
  });
  cc.addEventListener('pointermove', e => {
    if (!drag) return;
    off = [Math.max(-0.45, Math.min(0.45, drag.o[0] + (e.clientX - drag.x) / innerWidth)),
      Math.max(-0.88, Math.min(0, drag.o[1] + (e.clientY - drag.y) / innerHeight))];
    place();
  });
  const endDrag = () => {
    if (!drag) return;
    drag = null; cc.classList.remove('drag');
    store.set('cc-pos', JSON.stringify(off));
    Object.values(lines).forEach(l => { if (l.el.classList.contains('on')) l.timer = setTimeout(() => hide(l), 1200); });
  };
  cc.addEventListener('pointerup', endDrag);
  cc.addEventListener('pointercancel', endDrag);
  cc.addEventListener('dblclick', e => { e.stopPropagation(); off = [0, 0]; place(); store.set('cc-pos', '[0,0]'); say('자막 위치를 처음 자리로 돌렸습니다'); });
  cc.addEventListener('click', e => e.stopPropagation());

  // ------------------------------------------------------------------ credits panel (CC BY asks for the credit to travel with the sound)
  const panel = document.createElement('aside');
  panel.className = 'credits'; panel.id = 'credits'; panel.hidden = true; panel.setAttribute('aria-label', '음원 출처');
  const row = (kind, [title, who, lic, url, part]) => {
    if (part) kind += ' (' + part + ')';
    const licUrl = lic === 'CC0' ? 'https://creativecommons.org/publicdomain/zero/1.0/'
      : 'https://creativecommons.org/licenses/by/' + lic.split(' ')[2] + '/';
    const a = document.createElement('li');
    a.innerHTML = '<span class="ck"></span> <a target="_blank" rel="noopener"></a> · <span class="cw"></span> · <a class="cl" target="_blank" rel="noopener"></a>';
    a.children[0].textContent = kind; a.children[1].textContent = title; a.children[1].href = url;
    a.children[2].textContent = who; a.children[3].textContent = lic; a.children[3].href = licUrl;
    return a;
  };
  panel.innerHTML = '<h2>음원 출처</h2><p>Freesound와 Jamendo에 CC0·CC BY로 공개된 녹음입니다. 발표에 맞게 길이를 자르고 음량을 맞췄습니다.</p><ul></ul>';
  const ul = panel.querySelector('ul');
  // an effect layered from two recordings carries a list of credits, one row each
  const credits = c => Array.isArray(c[0]) ? c : [c];
  Object.keys(TRACKS).forEach(k => credits(TRACKS[k].credit).forEach(c => ul.append(row('음악 · ' + TRACKS[k].text[0], c))));
  Object.keys(SFX).forEach(k => credits(SFX[k].credit).forEach(c => ul.append(row('효과음 · ' + SFX[k].text[0], c))));
  panel.addEventListener('click', e => e.stopPropagation());
  document.body.append(panel);

  // ------------------------------------------------------------------ controls
  const hud = document.querySelector('.hud');
  function button(label, title, onClick, cls) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label; b.title = title; b.setAttribute('aria-label', title);
    if (cls) b.className = cls;
    b.addEventListener('click', e => { e.stopPropagation(); onClick(); });
    hud.append(b);
    return b;
  }
  const bSfx = button('♪', '효과음 소리 켜기·끄기 (M)', () => toggleSfx());
  const bBgm = button('♬', '배경음악 켜기·끄기 (B)', () => toggleBgm());
  const bDepth = button('', '자막 정보의 깊이 바꾸기 (1·2·3)', () => setDepth((state.depth + 1) % 3), 'txt');
  const bCredit = button('출처', '음원 출처 보기', () => toggleCredits(), 'txt');
  bCredit.setAttribute('aria-controls', 'credits'); bCredit.setAttribute('aria-expanded', 'false');
  function toggleCredits(force) {
    panel.hidden = force === undefined ? !panel.hidden : !force;
    bCredit.setAttribute('aria-expanded', String(!panel.hidden));
    document.body.classList.toggle('credits-open', !panel.hidden);
  }
  function sync() {
    bSfx.setAttribute('aria-pressed', String(state.sfxOn));
    bBgm.setAttribute('aria-pressed', String(state.bgmOn));
    bDepth.textContent = DEPTHS[state.depth];
  }
  sync();
  function toggleSfx() {
    state.sfxOn = !state.sfxOn; store.set('sfx', state.sfxOn ? 'on' : 'off'); sync();
    if (!state.sfxOn) hide(lines.sfx);
    say('효과음 소리 ' + (state.sfxOn ? '켬' : '끔'));
  }
  function toggleBgm() {
    const here = lastId && lastId in SECTION ? SECTION[lastId] : null;
    // music is on but has not started yet (browsers wait for the first press): B starts it instead of switching it off
    if (state.bgmOn && here && !musicName) {
      if (setMusic(here, showTune) === 'new') say('배경음악 시작');
      return;
    }
    state.bgmOn = !state.bgmOn; store.set('bgm', state.bgmOn ? 'on' : 'off'); sync();
    say('배경음악 ' + (state.bgmOn ? '켬' : '끔'));
    setMusic(here, showTune);
    if (!state.bgmOn) hide(lines.music);
  }
  function setDepth(d) {
    state.depth = d; store.set('depth', String(d)); sync();
    say('정보의 깊이 · ' + DEPTHS[d]);
    // show the difference straight away with the last captions
    if (musicName && track && track.started) show(lines.music, TRACKS[musicName].text, 2400);
    if (lastSfx) show(lines.sfx, lastSfx, 2400);
  }
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase(), code = e.code;
    if (e.altKey && (code === 'Digit2' || code === 'Digit3')) {
      e.preventDefault();
      if (code === 'Digit2') { state.capSfx = !state.capSfx; store.set('cap-sfx', state.capSfx ? 'on' : 'off'); if (!state.capSfx) hide(lines.sfx); say('효과음 자막 ' + (state.capSfx ? '켬' : '끔')); }
      else { state.capMusic = !state.capMusic; store.set('cap-music', state.capMusic ? 'on' : 'off'); if (!state.capMusic) hide(lines.music); say('음악 자막 ' + (state.capMusic ? '켬' : '끔')); }
      return;
    }
    if (e.altKey) return;
    if (k === 'escape' && !panel.hidden) { toggleCredits(false); return; }
    if (k === 'm') { e.preventDefault(); audio(); toggleSfx(); }
    else if (k === 'b') { e.preventDefault(); toggleBgm(); }
    else if (k === '1' || k === '2' || k === '3') { e.preventDefault(); setDepth(+k - 1); }
  });

  // ------------------------------------------------------------------ called by the deck on every slide change
  function slide(id, prevId, user, back) {
    lastId = id;
    want(id);
    if (!user) return;                    // page load or a link: stay quiet until someone presses something
    const a = audio();
    const m = setMusic(id in SECTION ? SECTION[id] : null, showTune);
    if (m === 'same' && track && track.started) show(lines.music, 'cont', 1500);
    else if (m === 'stop') show(lines.music, STOP_TEXT, 2600);
    if (state.sfxOn && a && prevId) {
      const key = back ? 'back' : (SFX_FOR[id] || 'fwd');
      const dur = playSfx(a, key, a.c.currentTime + 0.02);
      if (dur) { lastSfx = SFX[key].text; show(lines.sfx, lastSfx, Math.max(1500, Math.min(dur, 3) * 1000 + 1000)); }
    }
  }

  window.DeckSound = { slide, test: { makeGraph, playSfx, startTrack, scheduleUntil, fadeOutAt, loadAll, decodeAll, want, bufs, packed, SFX, SFX_FOR, TRACKS, SECTION, STOP_TEXT, state } };
})();
