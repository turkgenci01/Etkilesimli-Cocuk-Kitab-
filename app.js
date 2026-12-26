/* Yıldız Tohumunun İzinde — etkileşimli dijital hikâye kitabı
   Tek sayfa, 16:9, sentetik + isteğe bağlı dosya tabanlı ses sistemi. */

"use strict";

/* ---------------- SAYFA AYARLARI ---------------- */
/* Görseller: assets/pages/page-01.jpg ... page-14.jpg */
const PAGE_COUNT = 14;
const IMG = i => `assets/pages/page-${String(i).padStart(2, "0")}.jpg`;

/* Özel sayfalar — PDF sayfa numarası (kapak = 1).
   Plan metnindeki "Sayfa N" = buradaki PDF sayfası N+1. */
const DECISION_PAGE = 4;   // Sayfa 3: Büyük Yol Ayrımı
const BRIDGE_PAGE   = 9;   // Sayfa 8: Köprü Onarımı
const SIGN_PAGE     = 14;  // Sayfa 13: İmza sayfası
const LAST_PAGE     = 14;

const QUESTIONS = {
  2:  "Fındık'a ne emanet edildi? Görevi neydi?",
  3:  "Siz ormana girseniz en çok neyi merak ederdiniz?",
  4:  "Hangi yolu seçerdin? Neden? Yalnız kalan bir arkadaş görsen ne yapardın?",
  5:  "Fındık korktu mu? Korktuğu hâlde ne yaptı?",
  6:  "Pıtır neden teşekkür etti? Yardım etmek nasıl bir duygu?",
  7:  "Bir arkadaşla yolculuk etmek nasıl farklıdır?",
  8:  "Şimdi karşıya nasıl geçeceğiz? Fikirlerin neler?",
  9:  "Tahtaları köprüye birlikte yerleştirelim! Sıra kimde?",
  10: "Birlikte başarmak nasıl hissettirdi?",
  11: "Şimdi ne olacak sizce? Gözlerini kapatıp sihirli bir şey dile!",
  12: "Ağaca ne oldu? Sihir nereden geldi sence?",
  13: "Bu masaldan ne öğrendik? En sevdiğin an hangisiydi?",
  14: "Bu maceranın kahramanları sizsiniz! Parmak izini bırak."
};
const DEFAULT_QUESTION = "Bu sayfada ne görüyoruz? Fındık ne hissediyor olabilir?";

const AMBIENCE = {
  1:"calm", 2:"calm", 3:"forest", 4:"wind", 5:"cave", 6:"forest",
  7:"water", 8:"water", 9:"calm", 10:"forest", 11:"star", 12:"star",
  13:"calm", 14:"star"
};

/* Sayfa bazlı fon müziği: [sounds/ dosya adı, sentetik yedek atmosfer].
   Sıra: adlandırılmış MP3 -> amb-<atmosfer>.mp3 -> sentetik pad.
   "Sayfa N" = ekrandaki sayfa göstergesi; anahtar PDF sayfası (N+1). */
const PAGE_MUSIC = {
  1:["orman_neseli","forest"],    2:["orman_neseli","forest"],
  3:["orman_neseli","forest"],      4:["yol_ayrimi_gizem","wind"],
  5:["yol_ayrimi_gizem","cave"],    6:["kurtarma","forest"],
  7:["kurtarma","forest"],          8:["kopru_oyun","water"],
  9:["kopru_oyun","calm"],          10:["kopru_oyun","forest"],
  11:["bilge_agac_final","star"],   12:["bilge_agac_final","star"],
  13:["bilge_agac_final","calm"],   14:["imza_sayfasi","star"]
};

/* ---------------- SES YÖNETİCİSİ ----------------
   1) sounds/ klasöründe aynı adlı dosya varsa onu çalar
      (ör. sounds/page-turn.mp3, sounds/amb-forest.mp3).
   2) Yoksa zenginleştirilmiş sentetik sürüme düşer.
   Ayarlar: Müzik ve Efekt kanalları ayrı; sesler localStorage'da saklanır. */
const AudioManager = {
  ctx: null, master: null, musicBus: null, sfxBus: null, reverb: null,
  muted: false, volumes: { music: 0.7, sfx: 0.8 },
  buffers: {}, amb: null, ambKind: null, ambTimer: null, ambFileSrc: null,

  FILES: {
    click:      "sounds/click.mp3",
    pageTurn:   "sounds/page-turn.mp3",
    woodPlace:  "sounds/wood-place.mp3",
    success:    "sounds/success.mp3",
    sparkle:    "sounds/sparkle.mp3",
    applause:   "sounds/applause.mp3",
    softNo:     "sounds/soft-no.mp3",
    fanfare:    "sounds/fanfare.mp3"
  },

  init() {
    if (this.ctx) { this.ctx.resume && this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
    this.musicBus = this.ctx.createGain();
    this.sfxBus = this.ctx.createGain();
    this.musicBus.connect(this.master);
    this.sfxBus.connect(this.master);
    this.master.gain.value = this.muted ? 0.0001 : 0.9;
    this.musicBus.gain.value = this.volumes.music;
    this.sfxBus.gain.value = this.volumes.sfx;
    this.buildReverb();
    this.preloadFiles();
  },
  buildReverb() {
    const ctx = this.ctx;
    this.reverb = ctx.createConvolver();
    const dur = 1.9, rate = ctx.sampleRate,
          len = Math.floor(dur * rate),
          buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6) * 0.5;
      }
    }
    this.reverb.buffer = buf;
    this.musicVerb = ctx.createGain(); this.musicVerb.gain.value = 0.22;
    this.sfxVerb = ctx.createGain();   this.sfxVerb.gain.value = 0.18;
    this.musicBus.connect(this.musicVerb).connect(this.reverb);
    this.sfxBus.connect(this.sfxVerb).connect(this.reverb);
    this.reverb.connect(this.master);
  },
  async preloadFiles() {
    for (const [name, url] of Object.entries(this.FILES)) {
      try {
        const r = await fetch(url, { cache: "force-cache" });
        if (!r.ok) continue;
        this.buffers[name] = await this.ctx.decodeAudioData(await r.arrayBuffer());
      } catch (e) { /* sentetik sürüm kullanılacak */ }
    }
  },

  get t() { return this.ctx ? this.ctx.currentTime : 0; },

  setMuted(m) {
    this.muted = m;
    if (this.master) {
      this.master.gain.cancelScheduledValues(this.t);
      this.master.gain.setTargetAtTime(m ? 0.0001 : 0.9, this.t, 0.06);
    }
    this.applyMusicVolume();
  },
  setVolume(kind, v) {
    this.volumes[kind] = v;
    const bus = kind === "music" ? this.musicBus : this.sfxBus;
    if (bus) bus.gain.setTargetAtTime(v, this.t, 0.05);
    if (kind === "music") this.applyMusicVolume();
    try { localStorage.setItem("kitap_vol_" + kind, String(v)); } catch (e) {}
  },
  loadVolumes() {
    ["music", "sfx"].forEach(k => {
      try {
        const v = parseFloat(localStorage.getItem("kitap_vol_" + k));
        if (!isNaN(v)) this.volumes[k] = Math.min(1, Math.max(0, v));
      } catch (e) {}
    });
  },

  /* dosya varsa çal; yoksa sentetik işleve düş */
  play(name, synthFn) {
    if (!this.ctx || this.muted) return;
    const buf = this.buffers[name];
    if (buf) {
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const g = this.ctx.createGain(); g.gain.value = 0.9;
      src.connect(g).connect(this.sfxBus);
      src.start();
      return;
    }
    if (synthFn) synthFn.call(this);
  },

  /* ---------- sentetik sesler (zengin) ---------- */
  env(g, t0, peak, a, d) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0011), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  },
  tone(freq, t0, dur, { type = "sine", vol = 0.2, glideTo = null,
                        verb = 0, bus = null } = {}) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
    this.env(g, t0, vol, Math.min(0.04, dur / 4), dur);
    o.connect(g);
    const out = bus || this.sfxBus;
    g.connect(out);
    if (verb && this.sfxVerb) { const vg = this.ctx.createGain();
      vg.gain.value = verb; g.connect(vg).connect(this.reverb); }
    o.start(t0); o.stop(t0 + dur + 0.1);
  },
  noise(t0, dur, { vol = 0.2, freq = 900, q = 1, sweepTo = null,
                   type = "bandpass" } = {}) {
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = type;
    f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
    if (sweepTo) f.frequency.linearRampToValueAtTime(sweepTo, t0 + dur);
    const g = this.ctx.createGain();
    this.env(g, t0, vol, Math.min(0.06, dur / 3), dur);
    src.connect(f).connect(g).connect(this.sfxBus);
    src.start(t0); src.stop(t0 + dur + 0.05);
  },

  click() { this.play("click", () => {
    const t0 = this.t;
    this.tone(640, t0, 0.06, { type: "triangle", vol: 0.10, glideTo: 520 });
    this.noise(t0, 0.03, { vol: 0.03, freq: 3200, q: 2 });
  }); },
  pageTurn() { this.play("pageTurn", () => {
    const t0 = this.t;
    this.noise(t0, 0.5, { vol: 0.10, freq: 500, sweepTo: 2400, q: 0.7 });
    this.noise(t0 + 0.18, 0.3, { vol: 0.06, freq: 1800, sweepTo: 700, q: 0.8 });
  }); },
  woodPlace() { this.play("woodPlace", () => {
    const t0 = this.t;
    this.tone(150, t0, 0.10, { type: "sine", vol: 0.30, glideTo: 55, verb: 0.3 });
    this.noise(t0, 0.05, { vol: 0.16, freq: 2200, q: 1.4 });
    this.tone(120, t0 + 0.07, 0.08, { type: "sine", vol: 0.12, glideTo: 60 });
    this.noise(t0 + 0.07, 0.04, { vol: 0.08, freq: 1600, q: 1.2 });
  }); },
  sparkle() { this.play("sparkle", () => {
    const t0 = this.t;
    [1568, 1976, 2349, 2794, 3136].forEach((f, i) =>
      this.tone(f, t0 + i * 0.06, 0.55, { type: "sine", vol: 0.07,
        glideTo: f * 1.25, verb: 0.5 }));
  }); },
  success() { this.play("success", () => {
    const t0 = this.t;
    const seq = [[523,0],[659,.16],[784,.32],[1047,.5],[784,.72],[1047,.88]];
    seq.forEach(([f, dt]) => {
      this.tone(f, t0 + dt, 0.4, { type: "triangle", vol: 0.16, verb: 0.4 });
      this.tone(f / 2, t0 + dt, 0.45, { type: "sine", vol: 0.05 });
    });
  }); },
  fanfare() { this.play("fanfare", () => {
    const t0 = this.t;
    [[392,0],[523,.18],[659,.36],[784,.52],[1047,.7]].forEach(([f, dt]) => {
      this.tone(f, t0 + dt, 0.38, { type: "triangle", vol: 0.18, verb: 0.35 });
      this.tone(f / 2, t0 + dt, 0.4, { type: "sawtooth", vol: 0.05 });
    });
  }); },
  applause() { this.play("applause", () => {
    const t0 = this.t;
    for (let i = 0; i < 44; i++) {
      const dt = Math.random() * 1.9;
      this.noise(t0 + dt, 0.045, {
        vol: 0.05 + Math.random() * 0.06,
        freq: 1100 + Math.random() * 1400, q: 1.1 });
    }
  }); },
  softNo() { this.play("softNo", () => {
    const t0 = this.t;
    this.tone(392, t0, 0.24, { type: "sine", vol: 0.16, glideTo: 300, verb: 0.4 });
    this.tone(311, t0 + 0.28, 0.4, { type: "sine", vol: 0.16, glideTo: 233, verb: 0.4 });
  }); },

  /* ---------- müzik: HTML5 <audio> + yumuşak geçiş ---------- */
  trackKey: null, failed: {}, musicEls: null, _elIdx: 0, introEl: null,

  musicTarget() { return this.muted ? 0 : Math.min(1, this.volumes.music * 0.95); },
  ensureAudioEls() {
    if (this.musicEls) return this.musicEls;
    this.musicEls = [];
    for (let i = 0; i < 2; i++) {
      const a = new Audio();
      a.loop = true; a.preload = "auto"; a.volume = 0;
      a.addEventListener("error", () => {
        const src = a.dataset.src || "";
        if (src) this.failed[src] = true;
        /* bu eleman aktif parçayı çalıyorsa sentetik yedeğe düş */
        if (src && a.dataset.key === this.trackKey) {
          this.stopAmbience(1.2);
          this.ambKind = a.dataset.kind || "calm";
          this.synthAmbience(this.ambKind);
        }
      });
      this.musicEls.push(a);
    }
    return this.musicEls;
  },
  fadeAudio(el, to, dur) {
    if (!el) return;
    clearInterval(el._fadeT);
    const from = el.volume, steps = Math.max(1, Math.round(dur / 0.08));
    let i = 0;
    el._fadeT = setInterval(() => {
      i++;
      el.volume = Math.min(1, Math.max(0, from + (to - from) * (i / steps)));
      if (i >= steps) {
        clearInterval(el._fadeT);
        if (to === 0) {
          el.pause();
          el.dataset.src = ""; el.dataset.key = "";
          el.removeAttribute("src"); try { el.load(); } catch (e) {}
        }
      }
    }, 80);
  },
  applyMusicVolume() {
    const t = this.musicTarget();
    (this.musicEls || []).forEach(el => {
      if (el.dataset.src) el.volume = t;
    });
    if (this.introEl && this.introEl.dataset.src) this.introEl.volume = t;
  },
  setMusic(page) {
    const pair = PAGE_MUSIC[page] || ["orman_neseli", "forest"];
    const key = pair[0], kind = pair[1];
    if (!this.ctx) return;                        // AudioContext henüz yok
    if (this.trackKey === key) return;
    this.trackKey = key;
    this.stopAmbience(1.2);
    const url = `./sounds/${key}.mp3`;
    if (this.failed[url]) { this.startSynthMusic(kind); return; }
    const els = this.ensureAudioEls();
    this._elIdx ^= 1;
    const el = els[this._elIdx], old = els[1 - this._elIdx];
    this.fadeAudio(old, 0, 1.2);
    el.dataset.key = key; el.dataset.kind = kind; el.dataset.src = url;
    el.src = url; el.volume = 0;
    const p = el.play();
    if (p && p.catch) {
      p.then(() => this.fadeAudio(el, this.musicTarget(), 1.6))
       .catch(err => {
          console.error(`[Müzik] "${url}" çalınamadı:`, err);
          this.failed[url] = true;
          this.startSynthMusic(kind);
       });
    }
  },
  startSynthMusic(kind) {
    this.ambKind = kind;
    this.synthAmbience(kind);
  },

  /* ---------- açılış (giriş) müziği: giris.mp3 ---------- */
  introStart() {
    if (this.intro) return;
    if (!this.ctx) this.init();
    const url = "./sounds/giris.mp3";
    this.introEl = new Audio(url);
    this.introEl.loop = true; this.introEl.volume = 0;
    this.introEl.dataset.src = url;
    this.introEl.addEventListener("error", () => {
      console.error(`[Müzik] "${url}" yüklenemedi, sentetik yedek çalıyor.`);
      this.failed[url] = true;
      this.introEl = null;
      this.intro = null;
      hideMusicStart();
      if (this.ctx) this.introSynth();
    });
    this.intro = { audio: true };
    const p = this.introEl.play();
    if (p && p.catch) {
      p.then(() => {
        this.fadeAudio(this.introEl, this.musicTarget(), 1.4);
        hideMusicStart();
      }).catch(err => {
        console.warn("[Müzik] Autoplay engellendi:", err);
        showMusicStart();
      });
    }
  },
  introSynth() {
    if (!this.ctx || this.intro) return;
    const ctx = this.ctx;
    const g = ctx.createGain(); g.gain.value = 0.0001;
    g.gain.setTargetAtTime(0.16, this.t, 0.8);
    g.connect(this.musicBus);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass";
    lp.frequency.value = 1500; lp.connect(g);
    const oscs = [], prog = [[261,329,392],[196,247,294],
                             [220,277,329],[174,220,261]];
    let step = 0;
    const pad = prog[0].map(f => {
      const o = ctx.createOscillator(); o.type = "triangle";
      const og = ctx.createGain(); og.gain.value = 0.3;
      o.connect(og).connect(lp); o.start();
      oscs.push(o); return o;
    });
    const setChord = () => {
      const ch = prog[step % prog.length]; step++;
      pad.forEach((o, i) =>
        o.frequency.setTargetAtTime(ch[i], this.t, 0.35));
      // neşeli mırıldanma
      const pluckAt = this.t + 0.05;
      this.tone(ch[2] * 2, pluckAt, 0.22, { vol: 0.05, verb: 0.5 });
      this.tone(ch[1] * 2, pluckAt + 0.28, 0.2, { vol: 0.04, verb: 0.5 });
    };
    setChord();
    const timer = setInterval(setChord, 2500);
    this.intro = { g, oscs, timer };
  },
  introStop() {
    const it = this.intro; this.intro = null;
    if (this.introEl) {
      this.fadeAudio(this.introEl, 0, 1.2);       // yumuşak kapanış
      const el = this.introEl; this.introEl = null;
      setTimeout(() => { try { el.pause(); } catch (e) {} }, 1400);
    }
    if (!it) return;
    clearInterval(it.timer);
    if (it.g) it.g.gain.setTargetAtTime(0.0001, this.t, 0.7);
    setTimeout(() => (it.oscs || []).forEach(o => { try { o.stop(); } catch (e) {} }), 2600);
  },

  /* ---------- ambiyans: yumuşak fade geçişli kanal ---------- */
  stopAmbience(fade = 1.6) {
    if (this.ambTimer) { clearTimeout(this.ambTimer); this.ambTimer = null; }
    const amb = this.amb; this.amb = null; this.ambKind = null;
    this.ambFileSrc = null;
    if (!amb) return;
    const t0 = this.t;
    try { amb.g.gain.setTargetAtTime(0.0001, t0, fade / 3); } catch (e) {}
    setTimeout(() => {
      amb.stops.forEach(s => { try { s(); } catch (e) {} });
    }, fade * 1000 + 300);
  },
  synthAmbience(kind) {
    if (this.amb || this.ambKind !== kind) return;
    const chords = {
      calm:   [174, 220, 261, 329],
      forest: [196, 247, 294, 392],
      wind:   [164, 207, 246, 311],
      cave:   [155, 185, 233, 277],
      water:  [196, 261, 329, 392],
      star:   [261, 329, 415, 523]
    };
    const freqs = chords[kind] || chords.calm;
    const g = this.ctx.createGain(); g.gain.value = 0.0001;
    g.gain.setTargetAtTime(0.09, this.t, 2.2);          // fade-in
    g.connect(this.musicBus);
    const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass";
    lp.frequency.value = 760; lp.Q.value = 0.4; lp.connect(g);
    const stops = [];
    freqs.forEach((f, i) => {
      const o = this.ctx.createOscillator();
      o.type = i < 2 ? "sine" : "triangle";
      o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.003);
      const og = this.ctx.createGain(); og.gain.value = 0.4 / (1 + i * 0.6);
      o.connect(og).connect(lp); o.start();
      stops.push(() => { try { o.stop(); } catch (e) {} });
    });
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lg = this.ctx.createGain(); lg.gain.value = 0.025;
    lfo.connect(lg).connect(g.gain); lfo.start();
    stops.push(() => { try { lfo.stop(); } catch (e) {} });
    this.amb = { g, stops };
    this.scheduleTexture(kind);
  },
  scheduleTexture(kind) {
    const next = () => {
      if (this.ambKind !== kind || !this.ctx) return;
      if (kind === "forest" && Math.random() < 0.85) {   // kuş
        const t0 = this.t;
        this.tone(1900 + Math.random() * 700, t0, 0.1,
          { vol: 0.045, glideTo: 2600 + Math.random() * 400, verb: 0.6 });
        this.tone(2800, t0 + 0.16, 0.08, { vol: 0.035, glideTo: 2200, verb: 0.6 });
      }
      if (kind === "wind")
        this.noise(this.t, 2.2, { vol: 0.045, freq: 260, sweepTo: 640, q: 0.5 });
      if (kind === "water" && Math.random() < 0.6)        // damla
        this.tone(900 + Math.random() * 500, this.t, 0.3,
          { vol: 0.035, glideTo: 220, verb: 0.8 });
      if (kind === "cave" && Math.random() < 0.45)
        this.tone(88, this.t, 1.1, { vol: 0.05, glideTo: 62, verb: 0.7 });
      if (kind === "star" && Math.random() < 0.4) this.sparkle();
      this.ambTimer = setTimeout(next, 3800 + Math.random() * 4200);
    };
    this.ambTimer = setTimeout(next, 2000);
  }
};

/* kısa ad */
const S = AudioManager;

/* ---------------- UYGULAMA ---------------- */
const el = id => document.getElementById(id);
const state = { page: 1, busy: false, bridgeFilled: 0, started: false };

function showOverlayFor(p) {
  el("decisionUi").classList.toggle("hidden", p !== DECISION_PAGE);
  el("bridgeEntryUi").classList.toggle("hidden", p !== BRIDGE_PAGE);
  el("signUi").classList.toggle("hidden", p !== SIGN_PAGE);
}

const STATIC_PAGES = new Set([BRIDGE_PAGE, SIGN_PAGE]);

function render(p, animate) {
  const cur = el("pageImgCur"), prev = el("pageImgPrev");
  const useKenBurns = animate && !STATIC_PAGES.has(p);
  if (animate) {
    prev.src = cur.src; prev.classList.remove("hidden");
    cur.src = IMG(p);
    cur.classList.remove("anim-in", "ken-burns"); void cur.offsetWidth;
    cur.classList.add(useKenBurns ? "ken-burns" : "anim-in");
    setTimeout(() => prev.classList.add("hidden"), 750);
    S.pageTurn();
  } else {
    cur.src = IMG(p);
    cur.classList.remove("anim-in", "ken-burns");
  }
  el("pageIndicator").textContent =
    p === 1 ? "Kapak" : `Sayfa ${p - 1} / 13`;
  showOverlayFor(p);
  if (p === BRIDGE_PAGE) resetBridge();
  resetSignIfNeeded(p);
  S.setMusic(p);
  if (p === DECISION_PAGE) setTimeout(() => {
    if (state.page === DECISION_PAGE) {
      const t0 = S.t;   // uzak yardım çağrısı
      S.tone(392, t0, 0.5, { vol: 0.07, verb: 0.9 });
      S.tone(523, t0 + 0.6, 0.7, { vol: 0.06, verb: 0.9 });
    }
  }, 1200);
}

function go(target) {
  if (state.busy) return;
  if (!el("bridgeGame").classList.contains("hidden")) return; // oyun açıkken sayfa çevrilmez
  const p = Math.min(LAST_PAGE, Math.max(1, target));
  if (p === state.page) return;
  state.page = p;
  state.busy = true;
  render(p, true);
  setTimeout(() => { state.busy = false; }, 700);
}

function flash() {
  const f = document.createElement("div");
  f.className = "flash-fx";
  el("stage").appendChild(f);
  setTimeout(() => f.remove(), 950);
}

/* ---- başlangıç: otomatik müzik denemesi + ilk dokunuş ---- */
S.loadVolumes();
el("volMusic").value = Math.round(S.volumes.music * 100);
el("volSfx").value = Math.round(S.volumes.sfx * 100);

/* Açılış ekranında ses ikonu her zaman görünür — kullanıcı tıklayabilsin */
function showMusicStart() { el("btnMusicStart").classList.remove("hidden"); }
function hideMusicStart() { el("btnMusicStart").classList.add("hidden"); }
showMusicStart(); // baştan görünür

/* Sayfa açılır açılmaz autoplay dene; başarısız olursa ikon zaten görünür */
(function tryAutoplay() {
  const a = new Audio("./sounds/giris.mp3");
  a.volume = 0.001;
  const p = a.play();
  if (p && p.then) {
    p.then(() => {
      a.pause();
      /* tarayıcı izin verdi: gerçek müziği başlat */
      S.init();
      if (!S.intro) S.introStart();
    }).catch(() => { /* engellendi: ikon görünür, kullanıcı tıklar */ });
  }
})();

el("btnMusicStart").addEventListener("click", () => {
  hideMusicStart();
  S.init();
  if (!S.intro) S.introStart();
});

/* açılış ekranına herhangi bir dokunuş da müziği başlatır */
el("startOverlay").addEventListener("pointerdown", () => {
  if (state.started || S.intro) return;
  S.init(); if (!S.intro) S.introStart();
}, { once: true });

el("btnStart").addEventListener("click", () => {
  S.init();
  state.started = true;
  hideMusicStart();
  S.introStop();
  el("startOverlay").classList.add("hidden");
  S.fanfare();
  S.setMusic(state.page);
});

/* ---- gezinme ---- */
el("btnNext").addEventListener("click", () => { S.click(); go(state.page + 1); });
el("btnPrev").addEventListener("click", () => { S.click(); go(state.page - 1); });
document.addEventListener("keydown", e => {
  if (e.key === "ArrowRight") go(state.page + 1);
  else if (e.key === "ArrowLeft") go(state.page - 1);
  else if (e.key === "f" || e.key === "F") toggleFullscreen();
  else if (e.key === "m" || e.key === "M") toggleMute();
  else if (e.key === "?") {
    el("shortcutBox").classList.toggle("hidden");
    el("questionBox").classList.add("hidden");
  }
});

/* ---- tam ekran ---- */
function toggleFullscreen() {
  if (!document.fullscreenElement) {
    (document.documentElement.requestFullscreen ||
     document.documentElement.webkitRequestFullscreen).call(document.documentElement);
  } else {
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  }
}
el("btnFullscreen").addEventListener("click", () => { S.click(); toggleFullscreen(); });

/* ---- ses: mute + müzik/efekt dengesi ---- */
function setMuteIcon() {
  const use = el("btnMute").querySelector("use");
  if (use) use.setAttribute("href", S.muted ? "#i-mute" : "#i-vol");
}
function toggleMute() {
  S.setMuted(!S.muted);
  setMuteIcon();
}
el("btnMute").addEventListener("click", () => { toggleMute(); if (!S.muted) S.click(); });
el("btnVolume").addEventListener("click", () => {
  el("volumePanel").classList.toggle("hidden");
  S.click();
});
el("volMusic").addEventListener("input", e =>
  S.setVolume("music", e.target.value / 100));
el("volSfx").addEventListener("input", e => {
  S.setVolume("sfx", e.target.value / 100);
});

/* ---- öğretmen sorusu ---- */
el("btnQuestion").addEventListener("click", () => {
  S.click();
  el("questionText").textContent = QUESTIONS[state.page] || DEFAULT_QUESTION;
  el("questionBox").classList.remove("hidden");
});
el("btnCloseQuestion").addEventListener("click", () => {
  S.click();
  el("questionBox").classList.add("hidden");
});
el("btnCloseShortcut").addEventListener("click", () => {
  S.click();
  el("shortcutBox").classList.add("hidden");
});

/* ---- öğretmen: hızlı sayfa geçişi ---- */
(function buildPagesPanel() {
  const panel = el("pagesPanel");
  const items = [{ label: "Kapak", page: 1, wide: true }];
  for (let n = 1; n <= 13; n++) items.push({ label: String(n), page: n + 1 });
  items.forEach(it => {
    const b = document.createElement("button");
    b.textContent = it.label;
    if (it.wide) b.classList.add("wide");
    b.addEventListener("click", () => {
      S.click();
      panel.classList.add("hidden");
      el("questionBox").classList.add("hidden");
      el("bridgeGame").classList.add("hidden");
      go(it.page);
    });
    panel.appendChild(b);
  });
})();
el("btnPages").addEventListener("click", () => {
  S.click();
  el("pagesPanel").classList.toggle("hidden");
});

/* ---- SAYFA 3: yol ayrımı ---- */
document.querySelectorAll(".decision-zone").forEach(z => {
  z.addEventListener("pointerenter", () => z.classList.add("touched"));
  z.addEventListener("pointerleave", () => z.classList.remove("touched"));
});
el("btnPathRight").addEventListener("click", () => {
  if (!S.ctx) return;
  S.softNo();
  const toast = el("decisionToast");
  toast.textContent =
    "Çok rahat görünüyor ama yardıma ihtiyacı olan arkadaşımızı orada " +
    "bırakalım mı? Kalbinin sesini dinleyip tekrar düşünelim!";
  toast.classList.remove("hidden");
  toast.classList.remove("shake"); void toast.offsetWidth;
  toast.classList.add("shake");
  el("btnPathRight").classList.add("shake");
  setTimeout(() => el("btnPathRight").classList.remove("shake"), 600);
  setTimeout(() => toast.classList.add("hidden"), 4400);
});
el("btnPathLeft").addEventListener("click", () => {
  S.fanfare(); S.sparkle(); S.applause();
  confetti();
  flash();
  setTimeout(() => go(DECISION_PAGE + 1), 900);
});

/* ---- SAYFA 8: köprü oyun katmanı ---- */
const slots = Array.from(document.querySelectorAll(".slot"));
const planks = Array.from(document.querySelectorAll(".plank"));

function resetBridge() {
  state.bridgeFilled = 0;
  el("bridgeGame").classList.add("hidden");
  slots.forEach(s => s.classList.remove("filled"));
  planks.forEach(b => { b.classList.remove("used", "selected"); b.style.visibility = ""; });
  el("btnCrossBridge").classList.add("hidden");
  ghost.classList.add("hidden"); dragging = null; clearSelection();
}
function placePlankInto(slot, plankBtn) {
  slot.classList.add("filled");
  /* tahta DOM'dan kaldırılır — suda asılı kalmaz */
  plankBtn.style.visibility = "hidden";
  plankBtn.classList.add("used");
  state.bridgeFilled++;
  S.woodPlace();
  if (state.bridgeFilled === slots.length) {
    setTimeout(() => {
      S.success(); S.sparkle(); S.applause();
      confetti();
      el("btnCrossBridge").classList.remove("hidden");
    }, 420);
  }
}
el("btnBridgeStart").addEventListener("click", () => {
  S.click();
  el("bridgeGame").classList.remove("hidden");
});
el("btnBridgeClose").addEventListener("click", () => {
  S.click();
  el("bridgeGame").classList.add("hidden");
});
el("btnCrossBridge").addEventListener("click", () => {
  S.fanfare();
  el("bridgeGame").classList.add("hidden");
  flash();
  setTimeout(() => go(BRIDGE_PAGE + 1), 900);
});

/* sayı eşleştirme: her tahta kendi numarasındaki boşluğa gider */
function slotForPlank(btn) {
  const num = btn.dataset.num;
  return slots.find(s => s.dataset.num === num && !s.classList.contains("filled"));
}
function rejectPlank(btn) {
  /* 1) sallanma animasyonu */
  btn.classList.remove("shake"); void btn.offsetWidth;
  btn.classList.add("shake");
  setTimeout(() => btn.classList.remove("shake"), 540);
  /* 2) uyarı bip sesi */
  S.softNo();
  /* 3) görünürlüğü geri ver — tahta hiçbir yerde asılı kalmasın */
  btn.style.visibility = "";
  btn.classList.remove("used");
}

/* dokunarak tıkla-seç ve sürükle-bırak + snap hitbox */
const ghost = el("dragGhost");
let dragging = null;
let selectedPlank = null;   // tıkla-seç modu

const SNAP_PX = 90;         // slot merkezine bu kadar yakına bırakılırsa snap yapar

function getSlotCenter(slot) {
  const r = slot.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
function nearestMatchingSlot(btn, clientX, clientY) {
  let best = null, bestD = Infinity;
  slots.forEach(s => {
    if (s.classList.contains("filled")) return;
    if (s.dataset.num !== btn.dataset.num) return;
    const { x, y } = getSlotCenter(s);
    const d = Math.hypot(clientX - x, clientY - y);
    if (d < bestD) { bestD = d; best = s; }
  });
  return bestD <= SNAP_PX ? best : null;
}
function anySlotAt(clientX, clientY, btn) {
  /* genişletilmiş hitbox: slot merkezine SNAP_PX içinde herhangi bir boş slot */
  let matched = null;
  slots.forEach(s => {
    if (s.classList.contains("filled")) return;
    const { x, y } = getSlotCenter(s);
    if (Math.hypot(clientX - x, clientY - y) <= SNAP_PX) matched = s;
  });
  return matched;
}

/* tıkla-seç modu */
function selectPlank(btn) {
  if (selectedPlank) {
    selectedPlank.classList.remove("selected");
    if (selectedPlank === btn) { selectedPlank = null; return; }
  }
  selectedPlank = btn;
  btn.classList.add("selected");
  S.click();
}
function clearSelection() {
  if (selectedPlank) { selectedPlank.classList.remove("selected"); selectedPlank = null; }
}

planks.forEach(btn => {
  btn.addEventListener("click", e => {
    if (btn.classList.contains("used")) return;
    if (selectedPlank && selectedPlank !== btn) {
      /* başka tahta seçiliyken bu tahtaya tıklandı: seçimi değiştir */
      clearSelection();
      selectPlank(btn);
      return;
    }
    /* önceden seçili değil: seç */
    selectPlank(btn);
  });
});

/* boşluğa tıkla: seçili tahta varsa yerleştir */
slots.forEach(slot => {
  slot.addEventListener("click", () => {
    if (!selectedPlank) return;
    if (slot.classList.contains("filled")) return;
    const btn = selectedPlank; clearSelection();
    if (slot.dataset.num === btn.dataset.num) {
      placePlankInto(slot, btn);
    } else {
      rejectPlank(btn);
    }
  });
});

function moveGhost(e) {
  ghost.style.left = (e.clientX - 55) + "px";
  ghost.style.top = (e.clientY - 35) + "px";
}
planks.forEach(btn => {
  btn.addEventListener("pointerdown", e => {
    if (btn.classList.contains("used")) return;
    clearSelection();
    dragging = btn;
    ghost.classList.remove("hidden");
    moveGhost(e);
    if (btn.setPointerCapture) btn.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
});
document.addEventListener("pointermove", e => {
  if (!dragging) return;
  moveGhost(e);
}, { passive: true });
document.addEventListener("pointerup", e => {
  if (!dragging) return;
  ghost.classList.add("hidden");
  const btn = dragging; dragging = null;
  /* snap: en yakın uyumlu slota bak */
  const snap = nearestMatchingSlot(btn, e.clientX, e.clientY);
  if (snap) {
    placePlankInto(snap, btn);
    return;
  }
  /* genişletilmiş hitbox: numarasız herhangi bir slot yakınında mı? */
  const anySlot = anySlotAt(e.clientX, e.clientY, btn);
  if (anySlot) {
    if (anySlot.dataset.num === btn.dataset.num) {
      placePlankInto(anySlot, btn);
    } else {
      rejectPlank(btn);
    }
    return;
  }
  /* tam isabetsiz bırakma: eleme yok, tahta geri döner */
});

/* ---- SAYFA 13: parmak izi imza alanı ---- */
const signCanvas = el("signCanvas");
const signCtx = signCanvas.getContext("2d");
let stamps = [];
const sign = { color: "#e63946", last: null };
const BASE_MIN = 28, BASE_MAX = 54;   // tamamen rastgele boyut aralığı

/* parmak izi doku görseli: parmak-izi.png mevcut mu? */
const FP_IMG = new Image();
FP_IMG.src = "./assets/parmak-izi.png";
let fpReady = false;
FP_IMG.onload = () => { fpReady = true; };
FP_IMG.onerror = () => { fpReady = false; }; // dosya yoksa sentetik devam eder

/* poster çıktısı için imza sayfası arka planı önceden yüklenir */
const signPosterImg = new Image();
signPosterImg.src = IMG(SIGN_PAGE);

function resizeSignCanvas() {
  const r = signCanvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  signCanvas.width = Math.max(1, Math.round(r.width * dpr));
  signCanvas.height = Math.max(1, Math.round(r.height * dpr));
  signCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function resetSignIfNeeded(p) {
  if (p === SIGN_PAGE) {
    stamps = []; sign.last = null;
    resizeSignCanvas();
    drawSign();
  }
}
window.addEventListener("resize", () => {
  if (!el("signUi").classList.contains("hidden")) {
    const keep = stamps; resizeSignCanvas(); stamps = keep; drawSign();
  }
});

/* alt araç çubuğu: sadece renk paleti */
document.querySelectorAll("#colorRow .color-dot").forEach(dot => {
  dot.addEventListener("click", () => {
    document.querySelectorAll("#colorRow .color-dot")
      .forEach(d => d.classList.remove("sel"));
    dot.classList.add("sel");
    sign.color = dot.dataset.color;
    S.click();
  });
});

/* sınıf adı ve tarih: canlı önizleme + poster içine girer */
el("inpClassName").addEventListener("input", drawSign);
el("inpClassDate").addEventListener("input", drawSign);
function signMetaText() {
  const cls = el("inpClassName").value.trim();
  const dt = el("inpClassDate").value.trim();
  if (cls && dt) return `${cls}  •  ${dt}`;
  return cls || dt || "";
}

function stampAt(clientX, clientY) {
  const r = signCanvas.getBoundingClientRect();
  const x = clientX - r.left, y = clientY - r.top;
  const rot = (Math.random() - .5) * Math.PI * .5; // tamamen rastgele açı
  const rad = BASE_MIN + Math.random() * (BASE_MAX - BASE_MIN);
  stamps.push({ x, y, r: rad, color: sign.color, rot });
  drawStamp(stamps[stamps.length - 1]);
  S.sparkle();
}

/* parmak izi çizimi: parmak-izi.png zorunlu; dosya yoksa basit daire */
function drawStamp(s) {
  const c = signCtx;
  if (fpReady && FP_IMG.complete && FP_IMG.naturalWidth) {
    /* offscreen canvas: görseli seçilen renge boya (source-in) */
    const size = Math.round(s.r * 2.2);
    const off = document.createElement("canvas");
    off.width = off.height = size + 4;
    const oc = off.getContext("2d");
    const cx = off.width / 2, cy = off.height / 2;
    /* adım 1: parmak izi görselini döndürerek çiz */
    oc.save();
    oc.translate(cx, cy);
    oc.rotate(s.rot);
    oc.drawImage(FP_IMG, -size / 2, -size / 2, size, size);
    oc.restore();
    /* adım 2: source-in → görselin alpha maskesi, renk katmanı üstte kalır */
    oc.globalCompositeOperation = "source-in";
    oc.fillStyle = s.color;
    oc.fillRect(0, 0, off.width, off.height);
    /* adım 3: ana tuvale şeffaf zemin olmadan yapıştır */
    c.save();
    c.globalAlpha = .92;
    c.drawImage(off, Math.round(s.x - cx), Math.round(s.y - cy));
    c.restore();
  } else {
    /* dosya yüklenmediyse basit renkli daire — hiç çizgi yok */
    c.save();
    c.globalAlpha = .82;
    c.fillStyle = s.color;
    c.beginPath();
    c.ellipse(s.x, s.y, s.r * .82, s.r, s.rot, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
}
function drawSign() {
  const r = signCanvas.getBoundingClientRect();
  signCtx.clearRect(0, 0, r.width, r.height);
  stamps.forEach(drawStamp);
  /* sınıf adı + tarih: şerit üstünde, okunur tipografi */
  const meta = signMetaText();
  if (meta) {
    const fs = Math.max(18, Math.round(r.width * 0.028));
    signCtx.save();
    signCtx.font = `700 ${fs}px "Segoe UI", system-ui, sans-serif`;
    signCtx.textAlign = "center"; signCtx.textBaseline = "top";
    signCtx.lineWidth = Math.max(3, fs * 0.16);
    signCtx.strokeStyle = "rgba(46,28,6,.85)";
    signCtx.strokeText(meta, r.width / 2, fs * 0.4);
    signCtx.fillStyle = "rgba(255,248,235,.96)";
    signCtx.fillText(meta, r.width / 2, fs * 0.4);
    signCtx.restore();
  }
}
signCanvas.addEventListener("pointerdown", e => {
  e.preventDefault();
  stampAt(e.clientX, e.clientY);
});
el("btnClearSign").addEventListener("click", () => {
  stamps = []; sign.last = null; drawSign(); S.click();
});
el("btnSaveSign").addEventListener("click", () => {
  const img = signPosterImg;
  const W = (img.naturalWidth && img.complete) ? img.naturalWidth : 1920;
  const H = (img.naturalHeight && img.complete) ? img.naturalHeight : 1080;
  const out = document.createElement("canvas");
  out.width = W; out.height = H;
  const c = out.getContext("2d");
  c.fillStyle = "#fffaf0"; c.fillRect(0, 0, W, H);
  if (img.complete && img.naturalWidth) c.drawImage(img, 0, 0, W, H);
  const dpr = window.devicePixelRatio || 1;
  const rect = { x: W * .06, y: H * .16, w: W * .88, h: H * .58 };
  /* imza tuvalini gerçek boyutuna ölçekleyerek çiz */
  c.drawImage(signCanvas, 0, 0, signCanvas.width, signCanvas.height,
              rect.x, rect.y, rect.w, rect.h);
  /* sınıf adı + tarih */
  const meta = signMetaText();
  if (meta) {
    const fs = Math.round(W * 0.028);
    c.save();
    c.font = `700 ${fs}px "Segoe UI", system-ui, sans-serif`;
    c.textAlign = "center"; c.textBaseline = "top";
    c.lineWidth = Math.max(3, fs * 0.14);
    c.strokeStyle = "rgba(46,28,6,.85)";
    c.strokeText(meta, W / 2, rect.y + fs * 0.3);
    c.fillStyle = "rgba(255,248,235,.96)";
    c.fillText(meta, W / 2, rect.y + fs * 0.3);
    c.restore();
  }
  const a = document.createElement("a");
  a.download = "finduk-hatira-posteri.png";
  a.href = out.toDataURL("image/png");
  a.click();
  S.sparkle();
});

/* ---- konfeti ---- */
const confettiCanvas = el("confettiCanvas");
function confetti() {
  const dpr = window.devicePixelRatio || 1;
  const r = confettiCanvas.getBoundingClientRect();
  confettiCanvas.width = r.width * dpr; confettiCanvas.height = r.height * dpr;
  const c = confettiCanvas.getContext("2d");
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  const parts = Array.from({ length: 150 }, () => ({
    x: W / 2 + (Math.random() - .5) * W * .5,
    y: H * .42,
    vx: (Math.random() - .5) * 9,
    vy: -6 - Math.random() * 7,
    s: 5 + Math.random() * 7,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - .5) * .3,
    star: Math.random() < .3,                      // yumuşak yıldız yağmuru
    col: ["#e63946", "#f4a261", "#2a9d8f", "#457b9d", "#c77dff",
          "#ffd166"][Math.floor(Math.random() * 6)]
  }));
  const t0 = performance.now();
  (function frame(now) {
    const dt = (now - t0) / 1000;
    c.clearRect(0, 0, W, H);
    parts.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += .25; p.rot += p.vr;
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
      c.fillStyle = p.col;
      if (p.star) {
        c.beginPath();
        for (let k = 0; k < 5; k++) {
          const a = k * 2 * Math.PI / 5 - Math.PI / 2;
          c.lineTo(Math.cos(a) * p.s, Math.sin(a) * p.s);
          const a2 = a + Math.PI / 5;
          c.lineTo(Math.cos(a2) * p.s * .45, Math.sin(a2) * p.s * .45);
        }
        c.closePath(); c.fill();
      } else {
        c.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .6);
      }
      c.restore();
    });
    if (dt < 2.8) requestAnimationFrame(frame);
    else c.clearRect(0, 0, W, H);
  })(t0);
}

/* ---- ilk yükleme ---- */
setMuteIcon();
render(1, false);

/* --- sayfa resimlerini sessizce ön yükle --- */
(function preloadPages() {
  for (let i = 1; i <= PAGE_COUNT; i++) {
    const img = new Image(); img.src = IMG(i);
  }
})();

/* --- ses dosyalarını ön yükle (preload="auto") --- */
(function preloadAudio() {
  const files = [
    "giris", "orman_neseli", "yol_ayrimi_gizem",
    "kurtarma", "kopru_oyun", "bilge_agac_final", "imza_sayfasi"
  ];
  files.forEach(name => {
    const a = new Audio();
    a.preload = "auto";
    a.src = `./sounds/${name}.mp3`;
  });
})();
