/* 온소리 자막 in YouTube 성과공유회 웹 발표: 장면별 전환 효과음, 구간별 배경음악, 소리 자막.
   Every sound is made in the browser with Web Audio; there are no sound files.
   The captions follow the product's own rules:
   - music and sound effects are separate, labelled lines; music sits above effects
   - 가치봄 marks: effects in ♪ … ♪, music in ♬ … ♬
   - the same music continuing is shown as ♬♬
   - three depths of information: 간결하게 · 기본 · 자세하게 (keys 1 · 2 · 3)
   - each kind can be switched on and off (Alt+2 effects, Alt+3 music, as in the extension)
   - the captions can be dragged anywhere; double-click puts them back */
(() => {
  'use strict';
  const DEPTHS = ['간결하게', '기본', '자세하게'];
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

  // ------------------------------------------------------------------ synth parts
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  const rnd = (a, b) => a + Math.random() * (b - a);

  function noiseBuffer(c, sec) {
    const b = c.createBuffer(1, Math.floor(c.sampleRate * sec), c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function impulse(c, sec, decay) {
    const len = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return b;
  }
  // effects bus and music bus share a soft room and a gentle compressor so nothing clips
  function makeGraph(c) {
    const g = { c };
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.25;
    comp.connect(c.destination);
    g.master = c.createGain(); g.master.gain.value = 0.9; g.master.connect(comp);
    g.verb = c.createConvolver(); g.verb.buffer = impulse(c, 2.2, 3);
    const wet = c.createGain(); wet.gain.value = 0.6; g.verb.connect(wet); wet.connect(g.master);
    g.sfx = c.createGain(); g.sfx.connect(g.master);
    const sfxSend = c.createGain(); sfxSend.gain.value = 0.1; g.sfx.connect(sfxSend); sfxSend.connect(g.verb);
    g.bgm = c.createGain(); g.bgm.gain.value = 0.3; g.bgm.connect(g.master);
    const bgmSend = c.createGain(); bgmSend.gain.value = 0.35; g.bgm.connect(bgmSend); bgmSend.connect(g.verb);
    g.noise = noiseBuffer(c, 2);
    return g;
  }
  function tone(g, dest, f, t, peak, dur, o) {
    o = o || {};
    const c = g.c, osc = c.createOscillator(), a = c.createGain();
    a.gain.value = 0;   // silent until the envelope starts: a gain left at 1 lets one raw sample through when the start rounds a frame early
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || dur));
    if (o.detune) osc.detune.value = o.detune;
    const at = o.attack || 0.005;
    a.gain.setValueAtTime(0.0001, t);
    a.gain.exponentialRampToValueAtTime(peak, t + at);
    if (o.hold) a.gain.setValueAtTime(peak, t + at + o.hold);
    a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(a);
    if (o.lp) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp; a.connect(lp); lp.connect(dest); }
    else a.connect(dest);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  function hiss(g, dest, t, peak, dur, o) {
    o = o || {};
    const c = g.c, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain();
    a.gain.value = 0;
    s.buffer = g.noise;
    f.type = o.type || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.f || 1000, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    const at = o.attack || 0.002;
    a.gain.setValueAtTime(0.0001, t);
    a.gain.exponentialRampToValueAtTime(peak, t + at);
    a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(a); a.connect(dest);
    s.start(t, Math.random() * 1.4); s.stop(t + dur + 0.05);
  }

  // ------------------------------------------------------------------ effects, one per destination slide
  // text: [간결하게, 기본, 자세하게]
  const SFX = {
    sparkle: { text: ['뾰로롱', '반짝이는 효과음', '뾰로롱, 높은 음이 빠르게 올라가며 반짝이는 소리'], play(g, t) {
      [84, 88, 91, 96, 100].forEach((n, i) => {
        tone(g, g.sfx, midi(n), t + i * 0.055, 0.1, 0.55);
        tone(g, g.sfx, midi(n) * 2, t + i * 0.055, 0.02, 0.25, { type: 'triangle' });
      });
      hiss(g, g.sfx, t + 0.05, 0.04, 0.35, { type: 'highpass', f: 7000, attack: 0.05 });
      return 0.8;
    } },
    knock: { text: ['똑똑', '문 두드리는 소리', '똑똑, 화면 밖에서 문을 두 번 두드리는 소리'], play(g, t) {
      [0, 0.19].forEach(d => {
        tone(g, g.sfx, 170, t + d, 0.28, 0.13, { to: 95, glide: 0.1, attack: 0.002 });
        hiss(g, g.sfx, t + d, 0.2, 0.05, { f: 1100, q: 1.4 });
      });
      return 0.45;
    } },
    steps: { text: ['저벅저벅', '걸어가는 발소리', '저벅저벅, 네 걸음 걸어가는 발소리'], play(g, t) {
      for (let i = 0; i < 4; i++) {
        const d = t + i * 0.27 + rnd(-0.01, 0.01), v = i % 2 ? 0.85 : 1;
        hiss(g, g.sfx, d, 0.32 * v, 0.11, { type: 'lowpass', f: 650, q: 0.7, attack: 0.004 });
        hiss(g, g.sfx, d + 0.015, 0.08 * v, 0.07, { f: 2200, q: 1.5 });
        tone(g, g.sfx, i % 2 ? 78 : 88, d, 0.2 * v, 0.12, { attack: 0.003 });
      }
      return 1.1;
    } },
    paper: { text: ['사락', '종이 넘기는 소리', '사락, 메모지를 한 장 넘기는 소리'], play(g, t) {
      hiss(g, g.sfx, t, 0.4, 0.24, { f: 2600, to: 5200, q: 0.9, attack: 0.07 });
      hiss(g, g.sfx, t + 0.16, 0.18, 0.14, { f: 4200, to: 2400, q: 1.2, attack: 0.02 });
      return 0.45;
    } },
    shutter: { text: ['찰칵', '카메라 셔터 소리', '찰칵, 카메라 셔터가 한 번 눌리는 소리'], play(g, t) {
      hiss(g, g.sfx, t, 0.45, 0.03, { f: 3800, q: 0.8 });
      tone(g, g.sfx, 1900, t, 0.06, 0.025, { type: 'square', attack: 0.001 });
      hiss(g, g.sfx, t + 0.075, 0.4, 0.05, { f: 2600, q: 0.9 });
      tone(g, g.sfx, 140, t + 0.075, 0.18, 0.06, { attack: 0.002 });
      return 0.3;
    } },
    notify: { text: ['띠링', '업데이트 알림음', '띠링, 새 버전을 알리는 두 음 알림음'], play(g, t) {
      tone(g, g.sfx, midi(88), t, 0.14, 0.5, { type: 'triangle' });
      tone(g, g.sfx, midi(88) * 2, t, 0.03, 0.2);
      tone(g, g.sfx, midi(93), t + 0.13, 0.15, 0.75, { type: 'triangle' });
      tone(g, g.sfx, midi(93) * 2, t + 0.13, 0.035, 0.3);
      return 0.9;
    } },
    rise: { text: ['쭈욱', '위로 올라가는 효과음', '쭈욱, 막대가 자라듯 음이 높아지는 소리'], play(g, t) {
      const c = g.c, o = c.createOscillator(), a = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      a.gain.value = 0;
      o.type = 'triangle';
      o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(1250, t + 0.6);
      lfo.frequency.value = 9; lg.gain.value = 14; lfo.connect(lg); lg.connect(o.frequency);
      a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(0.09, t + 0.05);
      a.gain.setValueAtTime(0.09, t + 0.5); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
      o.connect(a); a.connect(g.sfx);
      o.start(t); lfo.start(t); o.stop(t + 0.8); lfo.stop(t + 0.8);
      tone(g, g.sfx, 1250, t + 0.58, 0.06, 0.4);
      return 0.9;
    } },
    click: { text: ['딸깍', '마우스 클릭 소리', '딸깍, 마우스 버튼을 한 번 누르는 소리'], play(g, t) {
      hiss(g, g.sfx, t, 0.4, 0.014, { type: 'highpass', f: 2800, q: 0.7, attack: 0.001 });
      tone(g, g.sfx, 2300, t, 0.07, 0.018, { attack: 0.001 });
      hiss(g, g.sfx, t + 0.06, 0.22, 0.012, { type: 'highpass', f: 3400, q: 0.7, attack: 0.001 });
      return 0.2;
    } },
    applause: { text: ['짝짝짝', '박수 소리', '짝짝짝, 여러 사람이 손뼉 치는 소리'], play(g, t) {
      const len = 2.2;
      for (let i = 0; i < 170; i++) {
        const x = Math.random(), env = x < 0.15 ? x / 0.15 : x > 0.6 ? (1 - x) / 0.4 : 1;
        const v = rnd(0.12, 0.3) * env;
        if (v > 0.004) hiss(g, g.sfx, t + x * len, v, rnd(0.03, 0.06), { f: rnd(900, 2400), q: rnd(0.8, 1.6) });
      }
      return len;
    } },
    back: { text: ['휙', '이전 장으로 넘기는 소리', '휙, 바람이 지나가며 이전 장으로 넘어가는 소리'], play(g, t) {
      hiss(g, g.sfx, t, 0.6, 0.32, { f: 2800, to: 450, q: 1.1, attack: 0.08 });
      tone(g, g.sfx, 660, t + 0.2, 0.1, 0.22, { type: 'triangle' });
      return 0.45;
    } },
    fwd: { text: ['휙', '다음 장으로 넘기는 소리', '휙, 바람이 지나가며 다음 장으로 넘어가는 소리'], play(g, t) {
      hiss(g, g.sfx, t, 0.6, 0.32, { f: 450, to: 2800, q: 1.1, attack: 0.08 });
      tone(g, g.sfx, 880, t + 0.2, 0.1, 0.22, { type: 'triangle' });
      return 0.45;
    } },
  };
  // which effect greets each slide (going forward); going back always sounds 'back'
  const SFX_FOR = { product: 'sparkle', why: 'knock', journey: 'steps', advice: 'paper', field: 'shutter', reflect: 'notify', survey: 'rise', demo: 'click', thanks: 'applause' };

  // ------------------------------------------------------------------ background music, one tune per part of the talk
  function piano(g, d, n, t, v, dur) {
    const f = midi(n);
    tone(g, d, f, t, v, dur, { attack: 0.006 });
    tone(g, d, f * 2, t, v * 0.18, dur * 0.5, { type: 'triangle', attack: 0.004 });
    tone(g, d, f * 3, t, v * 0.05, dur * 0.25, { attack: 0.003 });
  }
  function marimba(g, d, n, t, v) {
    tone(g, d, midi(n), t, v, 0.32, { attack: 0.002 });
    tone(g, d, midi(n) * 4, t, v * 0.22, 0.07, { attack: 0.001 });
  }
  function pluck(g, d, n, t, v) {
    tone(g, d, midi(n), t, v, 0.28, { type: 'triangle', attack: 0.003, lp: 2600 });
    tone(g, d, midi(n) * 2, t, v * 0.25, 0.12, { attack: 0.002 });
  }
  function pad(g, d, notes, t, dur, v) {
    const c = g.c, lp = c.createBiquadFilter(), a = c.createGain();
    a.gain.value = 0;
    lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.3;
    a.gain.setValueAtTime(0.0001, t);
    a.gain.exponentialRampToValueAtTime(v, t + Math.min(0.8, dur * 0.4));
    a.gain.setValueAtTime(v, t + dur * 0.75);
    a.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.6);
    lp.connect(a); a.connect(d);
    notes.forEach(n => [-6, 6].forEach(dt => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midi(n); o.detune.value = dt;
      o.connect(lp); o.start(t); o.stop(t + dur + 0.7);
    }));
  }
  // chords: [bass note, [four chord tones]] per bar; step() is called on every eighth note
  const TRACKS = {
    calm: {
      text: ['피아노', '잔잔한 피아노 연주', '잔잔하고 따뜻한 피아노 연주, 느린 박자'],
      bpm: () => 72,
      chords: [[48, [60, 64, 67, 71]], [47, [59, 62, 67, 74]], [45, [57, 60, 64, 67]], [41, [53, 57, 60, 64]]],
      step(g, d, t, s, bar, e) {
        const [root, ch] = this.chords[bar % 4], pat = [0, 1, 2, 3, 2, 1, 2, 3];
        piano(g, d, ch[pat[s]] + 12, t + rnd(0, 0.012), (s === 0 ? 0.1 : 0.07) * rnd(0.85, 1.1), 1.8);
        if (s === 0) { piano(g, d, root, t, 0.09, 3.2); pad(g, d, ch, t, e * 8, 0.010); }
      },
    },
    walk: {
      text: ['마림바', '통통 튀는 마림바 연주', '가볍게 통통 튀는 마림바 연주, 걷는 듯한 박자'],
      bpm: () => 100,
      chords: [[41, [53, 57, 60, 65]], [48, [52, 55, 60, 64]], [38, [50, 57, 62, 65]], [46, [50, 53, 58, 62]]],
      step(g, d, t, s, bar, e) {
        const [root, ch] = this.chords[bar % 4], pat = [3, null, 1, 2, null, 3, 2, 1];
        if (pat[s] !== null) marimba(g, d, ch[pat[s]] + 12, t + rnd(0, 0.008), (s % 4 === 0 ? 0.16 : 0.12) * rnd(0.85, 1.1));
        if (s === 0 || s === 4) tone(g, d, midi(root), t, 0.2, e * 1.6, { attack: 0.01 });
        if (s === 2 || s === 6) hiss(g, d, t, 0.035, 0.05, { type: 'highpass', f: 6500, attack: 0.004 });
      },
    },
    bright: {
      text: ['경쾌한 연주', '밝고 경쾌한 연주', '밝고 경쾌한 신시사이저 연주, 점점 고조되는 분위기'],
      bpm: () => 112,
      chords: [[43, [55, 59, 62, 67]], [38, [54, 57, 62, 66]], [40, [55, 59, 64, 67]], [36, [55, 60, 64, 67]]],
      step(g, d, t, s, bar, e) {
        const [root, ch] = this.chords[bar % 4], pat = [0, 2, 1, 3, 2, 1, 3, 2];
        pluck(g, d, ch[pat[s]] + 12, t + rnd(0, 0.006), (s % 2 ? 0.072 : 0.1) * rnd(0.9, 1.1));
        if (s === 0) pad(g, d, ch, t, e * 8, 0.008);
        // the tune builds: bass joins on the third bar, a light hi-hat on the fifth
        if (bar >= 2 && (s === 0 || s === 3 || s === 6)) tone(g, d, midi(root + 12), t, 0.16, e * 1.4, { attack: 0.008, lp: 800 });
        if (bar >= 4 && s % 2 === 1) hiss(g, d, t, 0.03, 0.035, { type: 'highpass', f: 8000 });
      },
    },
    warm: {
      text: ['피아노', '따뜻한 피아노 연주', '따뜻하게 마무리하는 피아노 연주, 느려지는 박자'],
      bpm: bar => Math.max(54, 66 - bar * 1.5),
      chords: [[41, [53, 57, 60, 64]], [43, [55, 59, 62, 65]], [40, [52, 55, 59, 62]], [45, [57, 60, 64, 67]]],
      step(g, d, t, s, bar, e) {
        const [root, ch] = this.chords[bar % 4];
        if (s % 2 === 0) piano(g, d, ch[s / 2] + 12, t + rnd(0, 0.015), (s === 0 ? 0.095 : 0.07) * rnd(0.9, 1.1), 2.2);
        if (s === 0) { piano(g, d, root, t, 0.09, 3.6); pad(g, d, ch, t, e * 8, 0.011); }
        if (s === 5 && bar % 2 === 1) piano(g, d, ch[3] + 24, t, 0.04, 1.6);
      },
    },
  };
  const STOP_TEXT = ['음악 멈춤', '음악이 잦아들며 멈춤', '음악이 서서히 잦아들다 멈춤'];
  // the demo has its own sound, so the music steps aside there
  const SECTION = { cover: 'calm', product: 'calm', why: 'calm', journey: 'walk', advice: 'walk', field: 'walk', reflect: 'bright', survey: 'bright', demo: null, thanks: 'warm' };

  function startTrack(g, name, t0) {
    const gain = g.c.createGain();
    gain.gain.value = 0;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(1, t0 + 1.2);
    gain.connect(g.bgm);
    return { name, def: TRACKS[name], gain, t: t0 + 0.05, s: 0, bar: 0, stopped: false };
  }
  function scheduleUntil(g, tr, until) {
    while (!tr.stopped && tr.t < until) {
      const e = 60 / tr.def.bpm(tr.bar) / 2;
      tr.def.step(g, tr.gain, tr.t, tr.s, tr.bar, e);
      tr.t += e; tr.s++;
      if (tr.s === 8) { tr.s = 0; tr.bar++; }
    }
  }
  function fadeOutAt(tr, t, fade) {
    tr.stopped = true;
    const p = tr.gain.gain;
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else { p.cancelScheduledValues(t); p.setValueAtTime(1, t); }
    p.exponentialRampToValueAtTime(0.0001, t + fade);
    setTimeout(() => { try { tr.gain.disconnect(); } catch (e) { /* already gone */ } }, (fade + 3) * 1000);
  }

  // ------------------------------------------------------------------ live engine
  let g = null, track = null, musicName = null, lastId = null, lastSfx = null;
  function audio() {
    if (!g) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { g = makeGraph(new AC()); } catch (e) { return null; }
      setInterval(pump, 200);
    }
    if (g.c.state === 'suspended') g.c.resume();
    return g;
  }
  function pump() { if (g && track) scheduleUntil(g, track, g.c.currentTime + 1.2); }
  // returns 'new' | 'same' | 'stop' | null
  function setMusic(name) {
    if (!state.bgmOn) name = null;
    if (name === musicName) return musicName ? 'same' : null;
    const a = audio();
    if (!a) return null;
    const now = a.c.currentTime, prev = musicName;
    if (track) { fadeOutAt(track, now, name ? 1.0 : 2.2); track = null; }
    musicName = name;
    if (name) { track = startTrack(a, name, now + (prev ? 0.5 : 0.05)); pump(); return 'new'; }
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
      line.el.lastChild.textContent = text(line);
      line.el.classList.remove('on', 'leave');
      void line.el.offsetWidth;            // restart the arrival so every new caption is noticed
      line.el.classList.add('on');
      line.timer = setTimeout(() => hide(line), ms);
    }, delay || 0);
  }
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
      if (setMusic(here) === 'new') { say('배경음악 시작'); show(lines.music, TRACKS[musicName].text, 3200, 250); }
      return;
    }
    state.bgmOn = !state.bgmOn; store.set('bgm', state.bgmOn ? 'on' : 'off'); sync();
    say('배경음악 ' + (state.bgmOn ? '켬' : '끔'));
    const m = setMusic(here);
    if (m === 'new') show(lines.music, TRACKS[musicName].text, 3200, 250);
    if (!state.bgmOn) hide(lines.music);
  }
  function setDepth(d) {
    state.depth = d; store.set('depth', String(d)); sync();
    say('정보의 깊이 · ' + DEPTHS[d]);
    // show the difference straight away with the last captions
    if (musicName) show(lines.music, TRACKS[musicName].text, 2400);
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
    if (k === 'm') { e.preventDefault(); audio(); toggleSfx(); }
    else if (k === 'b') { e.preventDefault(); toggleBgm(); }
    else if (k === '1' || k === '2' || k === '3') { e.preventDefault(); setDepth(+k - 1); }
  });

  // ------------------------------------------------------------------ called by the deck on every slide change
  function slide(id, prevId, user, back) {
    lastId = id;
    if (!user) return;                    // page load or a link: stay quiet until someone presses something
    const a = audio();
    const m = setMusic(id in SECTION ? SECTION[id] : null);
    if (m === 'new') show(lines.music, TRACKS[musicName].text, 3200, 250);
    else if (m === 'same') show(lines.music, 'cont', 1500);
    else if (m === 'stop') show(lines.music, STOP_TEXT, 2600);
    if (state.sfxOn && a && prevId) {
      const key = back ? 'back' : (SFX_FOR[id] || 'fwd');
      const dur = SFX[key].play(a, a.c.currentTime + 0.02);
      lastSfx = SFX[key].text;
      show(lines.sfx, lastSfx, Math.max(1500, dur * 1000 + 1000));
    }
  }

  window.DeckSound = { slide, test: { makeGraph, tone, hiss, midi, SFX, SFX_FOR, TRACKS, SECTION, startTrack, scheduleUntil, fadeOutAt, state } };
})();
