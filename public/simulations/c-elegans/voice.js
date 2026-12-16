/* ============================================================================
   voice.js — spoken narration for the page (STATIC build)
   ============================================================================
   Primary engine : pre-rendered Kokoro clips in ./audio/, generated from
                    WORM_CONTENT by generate-narration-sections.js +
                    generate-narration.py against the local vox daemon.
                    Keyed clips play instantly via a single Audio element,
                    so Stop is instant (audio.pause) and nothing leaves
                    the browser — no daemon, no network calls.
   Fallback       : narration whose text is assembled at runtime (per-card
                    reads) uses the browser's built-in speechSynthesis;
                    if that is unavailable, voice fails silently and the
                    app keeps working (integration brief, rule 8).

   Controls       : the single nav button morphs —
                      🔇 narration off  (click to enable)
                      🔊 narration on   (click to disable)
                      ⏹  speaking      (click to stop; reverts to 🔊)
   Content        : section scripts live in WORM_CONTENT.voice.sections
                    (clips sec-<id>); anatomy dossiers narrate from
                    part data (clips part-<id>); sim verdict and quiz
                    narrations pass explicit keys (mem-*, quiz-*).

   Behaviour notes (vox integration brief, adapted):
     · explicit user reads (chips, dossier, cards) REPLACE the previous
       narration instantly — stale speech is noise;
     · automatic events (sim verdict, quiz score, section-on-open) skip
       politely while something is already speaking, and skip exact
       repeats;
     · the narration preference persists in localStorage.
   ============================================================================ */
window.Voice = (function () {
  'use strict';

  const LS_KEY = 'voxVoiceEnabled';
  const C = window.WORM_CONTENT && window.WORM_CONTENT.voice;
  const AUDIO_BASE = 'audio/';

  /* ---------- clip manifest — keys ↔ files, built from content data ---------- */
  const MANIFEST = {};
  if (C && C.sections) {
    Object.keys(C.sections).forEach(id => {
      MANIFEST['sec-' + id] = AUDIO_BASE + 'sec-' + id + '.mp3';
    });
  }
  const PARTS = (window.WORM_CONTENT && window.WORM_CONTENT.anatomy &&
                 window.WORM_CONTENT.anatomy.parts) || [];
  PARTS.forEach(p => {
    if (p && p.id) MANIFEST['part-' + p.id] = AUDIO_BASE + 'part-' + p.id + '.mp3';
  });
  ['good', 'mid', 'bad'].forEach(v => {
    [1, 30, 360, 1440].forEach(m => {
      MANIFEST['mem-' + v + '-' + m] = AUDIO_BASE + 'mem-' + v + '-' + m + '.mp3';
    });
  });
  for (let s = 0; s <= 10; s++) MANIFEST['quiz-' + s] = AUDIO_BASE + 'quiz-' + s + '.mp3';

  const st = {
    enabled: localStorage.getItem(LS_KEY) !== '0' && (!C || C.enabled !== false),
    speaking: false,
    audio: null,             // reused Audio element
    currentKey: null,
    lastKey: null,
    lastKeyAt: 0
  };

  /* ---------- text helpers ---------- */
  function plain(html) {
    return String(html)
      .replace(/<[^>]*>/g, ' ')
      .replace(/&thinsp;|&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* ---------- speaking-state → morphing nav button ---------- */
  function updateToggle() {
    const tgl = document.getElementById('voiceToggle');
    if (!tgl) return;
    tgl.textContent = st.speaking ? '⏹' : (st.enabled ? '🔊' : '🔇');
    tgl.classList.toggle('speaking', st.speaking);
    tgl.classList.toggle('off', !st.enabled);
    tgl.setAttribute('aria-pressed', String(st.enabled));
    tgl.setAttribute('aria-label', st.speaking ? 'Stop narration' : (st.enabled ? 'Narration on — click to turn off' : 'Narration off — click to turn on'));
    tgl.title = st.speaking ? 'Stop narration' : (st.enabled ? 'Narration on — pre-rendered clips' : 'Narration off — click to enable');
  }

  function markSpeaking(on) {
    st.speaking = !!on;
    updateToggle();
  }

  /* ---------- static clip playback ---------- */
  function ensureAudio() {
    if (!st.audio) st.audio = new Audio();
    return st.audio;
  }

  function playFile(src) {
    return new Promise(resolve => {
      const audio = ensureAudio();
      const onEnd = () => { cleanup(); resolve(true); };
      const onErr = () => { cleanup(); resolve(false); };   // missing clip → silence
      const cleanup = () => {
        audio.removeEventListener('ended', onEnd);
        audio.removeEventListener('error', onErr);
      };
      audio.addEventListener('ended', onEnd);
      audio.addEventListener('error', onErr);
      audio.src = src;
      audio.play().catch(() => { cleanup(); resolve(false); });   // autoplay policy etc.
    });
  }

  /* ---------- browser fallback (for runtime-assembled text) ---------- */
  function browserSpeak(text) {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.0;
      const voices = window.speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
      if (voices.length) {
        u.voice = voices.find(v => /natural|google/i.test(v.name)) || voices[0];
      }
      u.onstart = () => markSpeaking(true);
      u.onend = u.onerror = () => markSpeaking(false);
      window.speechSynthesis.speak(u);
    } catch (err) {
      console.warn('[voice] browser speech failed:', err);
    }
  }

  /* read a card aloud from its DOM text (runtime-assembled → system voice) */
  function speakCard(el, opts) {
    if (!el) return;
    const clone = el.cloneNode(true);
    clone.querySelectorAll('.card-speak, .listen-btn, .icon').forEach(b => b.remove());
    clone.querySelectorAll('details:not([open])').forEach(d => d.remove());
    clone.querySelectorAll('summary').forEach(s => s.remove());
    /* drop pictographs — the TTS would happily read "DNA symbol" out loud */
    const t = (clone.textContent || '')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{26FF}\u{FE00}-\u{FE0F}]/gu, '')
      .replace(/\s+/g, ' ').trim();
    if (t) speak(t, opts);
  }

  /* ---------- public API ---------- */
  function speak(text, opts) {
    if (!st.enabled || !text) return;
    opts = opts || {};
    const key = opts.key;
    const src = key && MANIFEST[key];

    if (!src) {                      // no clip for this text → system voice, else silence
      browserSpeak(text);
      return;
    }
    const now = Date.now();
    if (key === st.currentKey && st.speaking) return;        // exact repeat → ignore
    if (key === st.lastKey && now - st.lastKeyAt < 30000) return;
    if (st.speaking && opts.auto) return;                    // automatic → queue politely (skip)

    stop();
    st.currentKey = key;
    st.lastKey = key;
    st.lastKeyAt = now;
    markSpeaking(true);
    playFile(src).then(() => {
      if (st.currentKey === key) {
        st.currentKey = null;
        markSpeaking(false);
      }
    });
  }

  function speakSection(id, opts) {
    if (!C || !C.sections || !C.sections[id]) return;
    speak(C.sections[id], Object.assign({ key: 'sec-' + id }, opts || {}));
  }

  /* narrate an anatomy part straight from its content.js data */
  function speakPart(p, opts) {
    if (!p) return;
    let t = p.name + '. ';
    if (p.tagline) t += plain(p.tagline) + '. ';
    t += plain(p.overview) + ' ';
    if (p.facts && p.facts.length) t += 'Key facts. ' + plain(p.facts.join('. ')) + '. ';
    if (p.genes && p.genes.length) t += 'Relevant genes: ' + p.genes.join(', ') + '.';
    speak(t, Object.assign({ key: 'part-' + p.id }, opts || {}));
  }

  function stop() {
    if (st.audio) { try { st.audio.pause(); } catch (_) {} }
    if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (_) {} }
    st.currentKey = null;            // deliberate stop → allow re-speaking it
    markSpeaking(false);
  }

  function setEnabled(on) {
    st.enabled = !!on;
    localStorage.setItem(LS_KEY, st.enabled ? '1' : '0');
    if (!st.enabled) stop();
    document.querySelectorAll('.listen-btn').forEach(b => { b.style.display = st.enabled ? '' : 'none'; });
    updateToggle();
  }

  /* ---------- UI wiring ---------- */
  function wire() {
    const tgl = document.getElementById('voiceToggle');
    if (tgl) {
      tgl.addEventListener('click', () => {
        if (st.speaking) { stop(); return; }        // morphed ⏹ → stop, reverts to 🔊
        setEnabled(!st.enabled);
      });
    }
    if (C && C.sections) {
      Object.keys(C.sections).forEach(id => {
        const sec = document.getElementById(id);
        const h2 = sec && sec.querySelector('h2');
        if (!sec || !h2) return;
        const nxt = h2.nextElementSibling;
        if (nxt && nxt.classList && nxt.classList.contains('listen-btn')) return;
        const b = document.createElement('button');
        b.className = 'listen-btn';
        b.textContent = '🔊 Listen';
        b.title = 'Read this section aloud';
        b.addEventListener('click', () => speakSection(id, { interrupt: true }));
        h2.insertAdjacentElement('afterend', b);
      });
      if (!st.enabled) document.querySelectorAll('.listen-btn').forEach(b => { b.style.display = 'none'; });
    }
    updateToggle();

    /* every content card gets its own 🔊 — the card's title, text and any
       open "Go deeper" details are read aloud (runtime text → system voice). */
    document.querySelectorAll('main .card').forEach(card => {
      if (card.closest('#partModal')) return;
      const b = document.createElement('button');
      b.className = 'card-speak';
      b.textContent = '🔊';
      b.title = 'Read this card aloud';
      b.setAttribute('aria-label', 'Read this card aloud');
      b.addEventListener('click', e => { e.stopPropagation(); speakCard(card, { interrupt: true }); });
      card.appendChild(b);
    });

    /* arriving at (or navigating to) a narrated section speaks it — the natural
       expectation when opening the page at #connectome is to hear about it.
       Automatic narration stays polite; the visibilitychange trigger covers
       views where background timers are starved. */
    let hashPending = !!location.hash;
    const narrateHash = () => {
      if (!hashPending) return;
      hashPending = false;
      const id = (location.hash || '').replace('#', '');
      if (st.enabled && C && C.sections && C.sections[id]) speakSection(id, { auto: true });
    };
    if (hashPending) {
      setTimeout(narrateHash, 900);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') setTimeout(narrateHash, 300);
      });
    }
    window.addEventListener('hashchange', () => {
      hashPending = true;
      setTimeout(narrateHash, 400);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();

  return {
    speak, speakSection, speakPart, stop, setEnabled,
    isEnabled: () => st.enabled,
    _status: () => st,                                     // test/diagnostic hook
    _manifest: MANIFEST
  };
})();
