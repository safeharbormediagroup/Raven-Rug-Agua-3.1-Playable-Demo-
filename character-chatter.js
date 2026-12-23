const CHATTER_ASSETS = {
  squeaky: 'assets/audio/cartoon-chatter-squeaky.mp3',
  rounded: 'assets/audio/cartoon-chatter-round.mp3',
};

const VOICE_STYLES = {
  runic: { sound: 'squeaky', rate: 1.42 },
  narrator: { sound: 'rounded', rate: 1.14 },
  lady: { sound: 'squeaky', rate: 1.32 },
  rook: { sound: 'squeaky', rate: 1.32 },
  mira: { sound: 'rounded', rate: 1.08 },
  spark: { sound: 'squeaky', rate: 1.48 },
  wolf: { sound: 'squeaky', rate: 1.39 },
  'rook-copy': { sound: 'rounded', rate: 1.2 },
  cobalt: { sound: 'rounded', rate: 1.06 },
  nori: { sound: 'squeaky', rate: 1.29 },
  pearl: { sound: 'rounded', rate: 1.04 },
  kelp: { sound: 'squeaky', rate: 1.2 },
  cinder: { sound: 'rounded', rate: 1.1 },
  vex: { sound: 'rounded', rate: 1.22 },
  'lil-reup': { sound: 'rounded', rate: 1.16 },
  'dusty-drawdown': { sound: 'rounded', rate: 1.13 },
  'parlay-princess': { sound: 'squeaky', rate: 1.36 },
  'cluck-market': { sound: 'squeaky', rate: 1.24 },
  'luz-vega': { sound: 'rounded', rate: 1.22 },
  'maeve-jackson': { sound: 'rounded', rate: 1.16 },
  'milo-hart': { sound: 'squeaky', rate: 1.29 },
  'nia-brooks': { sound: 'rounded', rate: 1.24 },
  'remy-cho': { sound: 'rounded', rate: 1.08 },
  'samira-rahman': { sound: 'squeaky', rate: 1.34 },
  'theo-park': { sound: 'rounded', rate: 1.2 },
  'ari-mendoza': { sound: 'squeaky', rate: 1.42 },
  'devon-clarke': { sound: 'rounded', rate: 1.16 },
  'anand-kulkarni': { sound: 'rounded', rate: 1.12 },
  rival: { sound: 'squeaky', rate: 1.24 },
};

const CUE_MS = 940;
const GAP_MS = 90;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function createCharacterChatter({ isMuted = () => false, getVolume = () => 0.42 } = {}) {
  let sequenceId = 0;
  let activeAudio = null;
  let timer = null;

  function stop() {
    sequenceId += 1;
    if (timer) clearTimeout(timer);
    timer = null;
    if (activeAudio) {
      activeAudio.pause();
      try { activeAudio.currentTime = 0; } catch (_) { /* Ignore media reset timing. */ }
    }
    activeAudio = null;
  }

  function playLines(lines = []) {
    stop();
    if (isMuted() || typeof Audio === 'undefined') return;

    const cues = lines.flatMap((line) => {
      const text = String(line?.text ?? '').trim();
      if (!text) return [];
      const voiceKey = String(line?.voiceKey || 'runic').toLowerCase();
      return text.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean)
        .map((paragraph) => ({ paragraph, voiceKey }));
    });
    if (!cues.length) return;

    const token = sequenceId;
    let cueIndex = 0;
    const playNext = () => {
      if (token !== sequenceId || isMuted() || cueIndex >= cues.length) return;
      const cue = cues[cueIndex++];
      const style = VOICE_STYLES[cue.voiceKey] || VOICE_STYLES.rival;
      const audio = new Audio(CHATTER_ASSETS[style.sound]);
      const baseVolume = clamp(Number(getVolume()) || 0, 0, 1);
      const variation = 0.97 + Math.random() * 0.06;
      audio.preload = 'auto';
      audio.volume = baseVolume;
      audio.playbackRate = clamp(style.rate * variation, 0.88, 1.55);
      if ('preservesPitch' in audio) audio.preservesPitch = false;
      activeAudio = audio;

      let finished = false;
      const finishCue = () => {
        if (finished || token !== sequenceId) return;
        finished = true;
        if (timer) clearTimeout(timer);
        timer = null;
        audio.pause();
        try { audio.currentTime = 0; } catch (_) { /* Ignore media reset timing. */ }
        if (activeAudio === audio) activeAudio = null;
        timer = setTimeout(playNext, GAP_MS);
      };
      audio.addEventListener('ended', finishCue, { once: true });
      timer = setTimeout(finishCue, CUE_MS);
      audio.play().catch(finishCue);
    };

    playNext();
  }

  function playText(text, voiceKey = 'runic') {
    playLines([{ text, voiceKey }]);
  }

  return { playText, playLines, stop };
}
