import { recordDecision, startNewJournalRun, exportJournal } from './player-journal.js';
import { createRiverCityMarketplace } from './river-city-marketplace.js';
import { createWorldRenderer } from './world-renderer.js';
import { createCharacterChatter } from './character-chatter.js';
import { buildRunicDialogue, rivalFor } from './runic-systems.js';
import { CHARACTER_SOUNDTRACKS } from './character-soundtracks.js';
import { character as pipeline } from './characters/miles-carter.js';
import { character as dustyDrawdown } from './characters/dusty-drawdown.js';
import { character as parlayPrincess } from './characters/parlay-princess.js';
import { character as cluckMarket } from './characters/cluck-market.js';
import { character as luzVega } from './characters/luz-vega.js';
import { character as maeveJackson } from './characters/maeve-jackson.js';
import { character as miloHart } from './characters/milo-hart.js';
import { character as niaBrooks } from './characters/nia-brooks.js';
import { character as remyCho } from './characters/remy-cho.js';
import { character as samiraRahman } from './characters/samira-rahman.js';
import { character as theoPark } from './characters/theo-park.js';
import { character as ariMendoza } from './characters/ari-mendoza.js';
import { character as devonClarke } from './characters/devon-clarke.js';
import { character as anandKulkarni } from './characters/anand-kulkarni.js';

const CHARACTERS = [
  pipeline, dustyDrawdown, parlayPrincess, cluckMarket,
  luzVega, maeveJackson, miloHart, niaBrooks, remyCho,
  samiraRahman, theoPark, ariMendoza, devonClarke, anandKulkarni,
];
const CHARACTER_BY_ID = Object.fromEntries(CHARACTERS.map((character) => [character.id, character]));
const EXTRA_COMPETITORS = [
  { id: 'juno-threadstep', name: 'Juno Threadstep', nickname: 'JUNO', icon: '🧵', colors: { primary: '#52d6e8', secondary: '#5446a8', accent: '#ffe288' }, motivation: 'The Grid’s route keepers invited Juno to replace storm-scrambled trail markers; they came to chart safer paths and build a future with room to breathe.', voice: { competitor: ['I mapped three routes to $160. The shortest one still has fees.', 'My ghost is closing in. I have a thread for that.'] } },
  { id: 'mika-moonweave', name: 'Mika Moonweave', nickname: 'MIKA', icon: '🌙', colors: { primary: '#ae8aff', secondary: '#263c77', accent: '#aef6ff' }, motivation: 'Mika came to help the Grid’s craft guild organize a fair, clear market festival and keep its shared ledger; they want steady progress without mistaking luck for a plan.', voice: { competitor: ['I am tracking the costs before I celebrate anything.', 'The ghost is persistent. I have a very persistent spreadsheet.'] } },
  { id: 'tavi-emberwing', name: 'Tavi Emberwing', nickname: 'TAVI', icon: '🔥', colors: { primary: '#ed704b', secondary: '#66385b', accent: '#ffd66e' }, motivation: 'Tavi followed a curious sky-whistle to the Grid and stayed to help the locals trace its source; they believe a careful question can travel farther than a rumor.', voice: { competitor: ['I am chasing the $160 mark, not somebody else’s hot take.', 'One Solar shot, one ghost reconsidering its life choices.'] } },
  { id: 'sable-skyloop', name: 'Sable Skyloop', nickname: 'SABLE', icon: '🪁', colors: { primary: '#60c88f', secondary: '#28556b', accent: '#fff0a8' }, motivation: 'Sable volunteered as a courier carrying relief supplies between the Grid’s three kingdoms and came to help keep the crossings open with calm, explainable decisions.', voice: { competitor: ['A slow, clear route still counts as a route.', 'My ghost is trying to cut me off. Rude, but predictable.'] } },
];
const COMPETITOR_ROSTER = [pipeline, dustyDrawdown, parlayPrincess, cluckMarket, ...EXTRA_COMPETITORS];
const characterFor = (id = state.characterId) => CHARACTER_BY_ID[id] || pipeline;
const pickLine = (lines, fallback = '') => Array.isArray(lines) && lines.length ? lines[Math.floor(Math.random() * lines.length)] : fallback;

// HUNTERS: Raven Rug AGUA Three — Solana Sky chapter.
// All creature encounters are practice-only allocation choices; no market feed is used.
const container = document.getElementById('game-container');
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-label', 'Top-down Solana Sky exploration game');
container.appendChild(canvas);
const ctx = canvas.getContext('2d');
const TILE = 64;
const WORLD = { w: 3000, h: 2200 };
const loadImage = (src) => { const img = new Image(); img.src = src; return img; };
const IMG = {
  rug: loadImage('assets/raven-rug.webp'),
  rugRoad: loadImage('assets/great-rug-road-tile.webp'),
  title: loadImage('assets/great-rug-grid-title-art.webp'),
  skyPalace: loadImage('assets/sky-palace-terrace.webp'),
  skyBazaar: loadImage('assets/sky-carpet-bazaar.webp'),
  skyArchway: loadImage('assets/sky-gilded-archway.webp'),
  skyGarden: loadImage('assets/sky-cloud-garden.webp'),
  aguaPalace: loadImage('assets/agua-sunken-palace.webp'),
  aguaMarket: loadImage('assets/agua-lantern-market.webp'),
  aguaArchway: loadImage('assets/agua-pearl-archway.webp'),
  aguaCoral: loadImage('assets/agua-coral-cluster.webp'),
  baseCitadel: loadImage('assets/base-carpet-citadel.webp'),
  baseMarket: loadImage('assets/base-market-pavilion.webp'),
  baseDock: loadImage('assets/base-skyship-dock.webp'),
  baseGarden: loadImage('assets/base-neon-garden.webp'),
  ladyFlash: loadImage('assets/lady-flash-golden-fox.webp'),
  bull: loadImage('assets/bull-creature.webp'),
  bear: loadImage('assets/bear-creature.webp'),
  fox: loadImage('assets/trickster-creature.webp'),
  flash: loadImage('assets/flash-creature.webp'),
  portal: loadImage('assets/portal.webp'),
  pipelinePortrait: loadImage(pipeline.portrait),
  dustyPortrait: loadImage(dustyDrawdown.portrait),
  parlayPortrait: loadImage(parlayPrincess.portrait),
  cluckPortrait: loadImage(cluckMarket.portrait),
};
// Prepare the art that must be visible when the first kingdom begins. On
// Android, decoded images can lag behind the page transition after signup.
// Waiting here keeps the existing story screen visible rather than showing
// an empty world. Broken/missing optional art must never block the game.
const firstKingdomArtReady = Promise.allSettled([
  'rug', 'rugRoad', 'skyPalace',
].map((key) => {
  const image = IMG[key];
  if (typeof image.decode === 'function') return image.decode();
  if (image.complete) return Promise.resolve();
  return new Promise((resolve) => {
    image.addEventListener('load', resolve, { once: true });
    image.addEventListener('error', resolve, { once: true });
  });
}));
const worldRenderer = createWorldRenderer(ctx, IMG);
const music = new Audio('assets/audio/adventure-loop.mp3');
music.loop = true;
music.volume = 0.34;
const chime = new Audio('assets/audio/chime.mp3');
let muted = false;
let musicVolume = 0.35;
let chatterMuted = false;
let chatterVolume = 0.42;
let musicStyle = 'personal';
const characterChatter = createCharacterChatter({
  isMuted: () => muted || chatterMuted,
  getVolume: () => chatterVolume,
});
let musicStep = 0;
let musicTimer = null;
let musicScene = 'explore';
let musicMomentTimer = null;
let musicFadeTimer = null;
let audioContext = null;
let musicBus = null;
const MUSIC_STYLES = {
  personal: { name: 'Character soundtrack', stepMs: 150, roots: [60, 55, 57, 53], scale: [0, 2, 4, 7, 9], bass: 'triangle', lead: 'triangle', offbeat: 'square', swing: false, leadSteps: [0, 2, 4, 6, 8, 10, 12, 14], chordSteps: [4, 12], bassSteps: [0, 4, 8, 12], sparkleSteps: [2, 6, 10, 14], stride: 2, bassGain: 0.068, leadGain: 0.032, chordGain: 0.018, sparkleGain: 0.016, octaveSteps: [0, 4, 8, 12] },
  sky: { name: 'Sky Sprint · Bright Adventure', stepMs: 142, roots: [60, 55, 57, 53], scale: [0, 2, 4, 7, 9], bass: 'triangle', lead: 'triangle', offbeat: 'square', swing: false, leadSteps: [0, 2, 4, 6, 8, 10, 12, 14], chordSteps: [4, 12], bassSteps: [0, 4, 8, 12], sparkleSteps: [2, 6, 10, 14], stride: 2, bassGain: 0.068, leadGain: 0.032, chordGain: 0.018, sparkleGain: 0.016, octaveSteps: [0, 4, 8, 12] },
  memphis: { name: 'Memphis Underground', stepMs: 175, roots: [45, 45, 41, 43], scale: [0, 3, 5, 7, 10], bass: 'sine', lead: 'square', offbeat: 'triangle', swing: true, leadSteps: [0, 3, 6, 8, 11, 14], chordSteps: [4, 12], bassSteps: [0, 4, 8, 12], sparkleSteps: [2, 10], stride: 2, bassGain: 0.055, leadGain: 0.024, chordGain: 0.014, sparkleGain: 0.012, octaveSteps: [0, 8] },
  country: { name: 'Outlaw Country', stepMs: 165, roots: [43, 48, 50, 43], scale: [0, 2, 4, 7, 9], bass: 'triangle', lead: 'sawtooth', offbeat: 'triangle', swing: false, leadSteps: [0, 3, 6, 8, 11, 14], chordSteps: [4, 12], bassSteps: [0, 4, 8, 12], sparkleSteps: [6, 14], stride: 1, bassGain: 0.055, leadGain: 0.024, chordGain: 0.014, sparkleGain: 0.012, octaveSteps: [0, 8] },
  reggae: { name: 'Island Reggae', stepMs: 180, roots: [45, 50, 41, 48], scale: [0, 2, 5, 7, 9], bass: 'sine', lead: 'triangle', offbeat: 'square', swing: false, leadSteps: [0, 3, 6, 8, 11, 14], chordSteps: [2, 6, 10, 14], bassSteps: [0, 4, 8, 12], sparkleSteps: [2, 10], stride: 2, bassGain: 0.055, leadGain: 0.024, chordGain: 0.014, sparkleGain: 0.012, octaveSteps: [0, 8] },
  casino: { name: 'Haunted Casino', stepMs: 185, roots: [48, 44, 41, 43], scale: [0, 3, 5, 6, 7, 10], bass: 'triangle', lead: 'sine', offbeat: 'sawtooth', swing: true, leadSteps: [0, 3, 6, 8, 11, 14], chordSteps: [4, 12], bassSteps: [0, 4, 8, 12], sparkleSteps: [2, 6, 10, 14], stride: 3, bassGain: 0.055, leadGain: 0.024, chordGain: 0.014, sparkleGain: 0.012, octaveSteps: [0, 8] },
};
function currentMusicProfile() {
  return musicStyle === 'personal'
    ? CHARACTER_SOUNDTRACKS[characterFor().id] || MUSIC_STYLES.personal
    : MUSIC_STYLES[musicStyle] || MUSIC_STYLES.personal;
}
function ensureAudio() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
    musicBus = audioContext.createGain();
    musicBus.gain.value = muted ? 0 : musicVolume;
    musicBus.connect(audioContext.destination);
  }
  return audioContext;
}
function synthNote(midi, duration = 0.2, wave = 'triangle', volume = 0.035, offset = 0) {
  if (!audioContext || !musicBus || muted) return;
  const start = audioContext.currentTime + offset;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(440 * (2 ** ((midi - 69) / 12)), start);
  if (wave === 'sawtooth') oscillator.detune.setValueAtTime(-7, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(musicBus);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}
const MUSIC_SCENES = {
  explore: { tempo: 1, bass: 1, phrase: 1 },
  story: { tempo: 0.88, bass: 0.78, phrase: 1 },
  encounter: { tempo: 0.82, bass: 1.08, phrase: 1.2 },
  chase: { tempo: 0.66, bass: 1.28, phrase: 1.45 },
  boss: { tempo: 0.72, bass: 1.34, phrase: 1.6 },
  victory: { tempo: 0.76, bass: 0.9, phrase: 1.8 },
  defeat: { tempo: 0.82, bass: 1.05, phrase: 1.25 },
};
function scheduleMusicStep() {
  if (!audioContext || muted) return;
  const style = currentMusicProfile();
  const scene = MUSIC_SCENES[musicScene] || MUSIC_SCENES.explore;
  const step = musicStep++ % 16;
  const root = style.roots[Math.floor(step / 4) % style.roots.length] + (musicScene === 'chase' ? -2 : musicScene === 'boss' ? -5 : musicScene === 'defeat' ? -7 : 0);
  const activeBass = style.bassSteps.includes(step) || (musicScene === 'chase' && step % 4 === 2) || (musicScene === 'boss' && step % 8 === 6);
  if (activeBass) synthNote(root - 12, musicScene === 'boss' ? 0.29 : 0.38, style.bass, style.bassGain * scene.bass);
  const leadSteps = musicScene === 'chase'
    ? [0, 2, 3, 6, 8, 10, 11, 14]
    : musicScene === 'boss' ? [0, 3, 4, 6, 8, 11, 12, 14] : style.leadSteps;
  if (leadSteps.includes(step)) {
    const degree = style.scale[(step * style.stride + Math.floor(step / 4) + (musicScene === 'boss' ? 2 : 0)) % style.scale.length];
    const octave = style.octaveSteps.includes(step) ? 12 : 0;
    const noteLength = style.name === 'Bansuri-Inspired Flute Suite' ? 0.31 : style.swing && step % 3 === 0 ? 0.34 : 0.19;
    synthNote(root + degree + octave, noteLength, style.lead, style.leadGain * scene.phrase);
  }
  if (style.chordSteps.includes(step) || (musicScene === 'boss' && [2, 10].includes(step))) {
    synthNote(root + 7, 0.11, style.offbeat, style.chordGain * scene.phrase);
    synthNote(root + 12, 0.12, style.offbeat, style.chordGain * 0.78 * scene.phrase, 0.012);
  }
  if (style.sparkleSteps.includes(step)) synthNote(root + 19, 0.075, style.sparkle || 'sine', style.sparkleGain * scene.phrase);
  if (musicScene === 'chase' && step % 4 === 3) synthNote(root + 24, 0.055, 'square', 0.009);
}
function restartMusicSequencer() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
  if (audioContext && !muted) startMusicSequencer();
}
function startMusicSequencer() {
  const audio = ensureAudio();
  if (!audio) return;
  audio.resume().catch(() => {});
  // Repeated pointer/key input should unlock audio without restarting the tune.
  if (musicTimer || muted) return;
  musicStep = 0;
  const scene = MUSIC_SCENES[musicScene] || MUSIC_SCENES.explore;
  musicTimer = setInterval(scheduleMusicStep, currentMusicProfile().stepMs * scene.tempo);
}
function setMusicScene(scene) {
  if (!MUSIC_SCENES[scene] || musicScene === scene) return;
  if (musicMomentTimer && scene !== 'victory' && scene !== 'defeat') {
    clearTimeout(musicMomentTimer);
    musicMomentTimer = null;
  }
  if (musicBus && !muted && audioContext) {
    musicBus.gain.cancelScheduledValues(audioContext.currentTime);
    musicBus.gain.setTargetAtTime(0.015, audioContext.currentTime, 0.035);
    if (musicFadeTimer) clearTimeout(musicFadeTimer);
    musicFadeTimer = setTimeout(() => {
      musicFadeTimer = null;
      if (musicBus && audioContext && !muted) musicBus.gain.setTargetAtTime(musicVolume, audioContext.currentTime, 0.11);
    }, 90);
  }
  musicScene = scene;
  restartMusicSequencer();
}
function playMusicMoment(scene, duration = 1.8) {
  if (!MUSIC_SCENES[scene]) return;
  if (musicMomentTimer) clearTimeout(musicMomentTimer);
  const returnScene = musicScene === 'victory' || musicScene === 'defeat' ? 'explore' : musicScene;
  setMusicScene(scene);
  if (!muted) unlockAudio();
  musicMomentTimer = setTimeout(() => {
    musicMomentTimer = null;
    setMusicScene(returnScene);
  }, duration * 1000);
}
function setMusicStyle(style) {
  if (!MUSIC_STYLES[style] || musicStyle === style) return;
  musicStyle = style;
  if (musicTimer && !muted) {
    clearInterval(musicTimer);
    musicTimer = null;
    startMusicSequencer();
  }
}
function setMuted(value) {
  muted = value;
  musicBus?.gain.setTargetAtTime(muted ? 0 : musicVolume, audioContext?.currentTime || 0, 0.04);
  if (muted) {
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = null;
    music.pause();
    characterChatter.stop();
  } else if (audioContext) startMusicSequencer();
  mute.textContent = muted ? '🔇' : '🔊';
  mute.setAttribute('aria-pressed', String(muted));
}
function setChatterMuted(value) {
  chatterMuted = Boolean(value);
  if (chatterMuted) characterChatter.stop();
  const button = modal.querySelector('#chatter-toggle');
  if (button) {
    button.textContent = chatterMuted ? '🔇 CHARACTER CHATTER · MUTED' : '🗣 CHARACTER CHATTER · ON';
    button.setAttribute('aria-pressed', String(!chatterMuted));
    button.classList.toggle('selected', !chatterMuted);
  }
  saveChatterPreferences();
}
function setChatterVolume(value) {
  chatterVolume = Math.max(0, Math.min(0.7, Number(value)));
  const display = modal.querySelector('#chatter-volume-value');
  if (display) display.textContent = `${Math.round(chatterVolume / 0.7 * 100)}%`;
  saveChatterPreferences();
}
function beep(freq = 480, duration = 0.12) {
  if (muted) return;
  try {
    const audio = ensureAudio();
    if (!audio) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = freq;
    gain.gain.setValueAtTime(0.12, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
  } catch (_) { /* Audio is optional; the game remains playable without it. */ }
}
function playCashCue() {
  if (muted) return;
  try {
    const audio = ensureAudio();
    if (!audio) return;
    audio.resume().catch(() => {});
    // Two soft coin-like plinks keep allocation changes noticeable but unobtrusive.
    [1320, 1760].forEach((frequency, index) => {
      const start = audio.currentTime + index * 0.055;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(index === 0 ? 0.022 : 0.016, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.085);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.09);
    });
  } catch (_) { /* Audio is optional; the game remains playable without it. */ }
}
function playChime() {
  if (!muted) { chime.currentTime = 0; chime.play().catch(() => {}); }
}
function unlockAudio() {
  if (muted) return;
  startMusicSequencer();
}

// Choices change only the simulated allocation and learning points. No live or
// historical market feed, token trade, or price outcome is modeled.
const ENCOUNTER_REWARD = 25;
const JOURNEY_TARGET = 132;
const TRADING_TEMPLE_TARGET = 160;
const STARTING_BAG = 100;
const CHOICE_LABELS = { hold: 'HOLD', sell: 'SELL', shave: 'SHAVE 10%', inspect: 'INSPECT FLASH' };
const CHOICES_FOR = {
  rook: ['hold', 'sell', 'shave'],
  wolf: ['hold', 'sell', 'shave'],
  mira: ['hold', 'sell', 'shave'],
  spark: ['inspect', 'hold', 'sell', 'shave'],
};
// Recorded screening cards are indicative research screens only. They are never treated as executed swaps or verified returns.
const FLASH_SIGNALS = {
  DOPE: `2:100:2.88 3:100:0.74 4:100:0.95 5:100:1.70 5:500:8.59 5:1500:25.82 7:100:1.31 8:100:2.46 9:100:3.80 11:100:3.03 12:100:1.98 14:100:3.97 19:100:1.36 20:100:3.39 22:100:2.28 23:100:1.92 24:100:1.51 25:100:2.19 25:500:11.04 25:1500:33.17 27:100:2.18 28:100:2.86 29:100:2.13 30:100:1.01 31:100:4.24 45:100:2.64 46:100:2.85 48:100:2.69`,
  ORE: `1:100:55.39 2:100:55.91 3:100:56.40 4:100:56.40 5:100:56.40 6:100:56.40 7:100:56.40 33:100:54.02 34:100:54.20 34:500:271.09 35:100:54.50 36:100:63.68 37:100:63.68 38:100:63.68 39:100:54.99 39:500:275.05 40:100:55.14 41:100:55.14 42:100:55.18 42:500:275.97 43:100:55.50 44:100:55.50 45:100:55.69 46:100:55.91 47:100:56.20 48:100:56.93 48:500:284.72 49:100:56.93 49:500:284.72 50:100:57.49 51:100:58.02 52:100:58.02 58:100:54.10 58:500:270.59 67:100:59.58 68:100:59.63 68:500:298.25 69:100:59.63 69:500:298.25 70:100:59.81 71:100:59.81 72:100:60.18 73:100:60.40`,
  ELSA: `1:100:3.43 2:100:3.48 5:100:3.73 6:100:3.61 7:100:3.54 8:100:3.43 9:100:3.11 10:100:3.23 11:100:2.81 21:100:2.04 22:100:2.13 23:100:2.14 24:100:2.03 27:100:2.40 28:100:2.53 29:100:2.63 30:100:2.52 31:100:2.75 32:100:3.22 43:100:4.03 44:100:3.79 45:100:3.73 46:100:3.60 47:100:3.72 49:100:3.63 50:100:3.79 52:100:3.64 56:100:3.76 57:100:3.74 58:100:3.53 59:100:3.52 60:100:3.60 62:100:3.58 63:100:3.55 64:100:3.60 65:100:3.63 66:100:3.73 68:100:2.42 69:100:2.41 70:100:2.42 71:100:2.67 73:100:3.33`,
};
for (const [family, encoded] of Object.entries(FLASH_SIGNALS)) {
  FLASH_SIGNALS[family] = encoded.split(/\s+/).map((entry, index) => {
    const [check, loan, net] = entry.split(':').map(Number);
    return { id: `${family.toLowerCase()}-${index + 1}`, family, check, loan, net };
  });
}
// Fifteen one-time flash-loan practice rounds are available from lightning-marked
// personalities along the three-kingdom journey. Each kingdom has seven local encounters.
const DOPE_REWARD_ROUNDS = FLASH_SIGNALS.DOPE.filter((signal) => signal.loan === 100).slice(0, 15);
const TOKEN_STUDY = [
  ['BTC', 6.48, 6.48], ['CHONK', 1.18, 6.88], ['GATO', 1.43, 5.15], ['SWORDCAT', 2.39, -1.96], ['ORE', 1.05, -2.58],
  ['SASONA', -4.76, -4.76], ['ANTFUN', -1.72, -1.72], ['USDP', 1.50, -7.38], ['USDF', 1.08, 0.33], ['SI276', 2.46, 6.39],
  ['DOPE', 3.97, 5.15], ['OTC', 1.47, 7.26], ['ELSA', -1.75, -1.75], ['CHIP', -1.98, -1.98], ['REACT', -2.43, -2.43],
].map(([token, fullExit, shaveExit]) => ({ token, fullExit, shaveExit }));
const INVENTORY_BUDGETS = [2, 5, 10, 20, 50, 75, 100];
const FANTASY_TEMPLATES = [
  { name: 'SUNBEAM FOX', kind: 'inventory', cases: [[100, 4], [20, 6], [50, 2.5]] },
  { name: 'STORM WOLF', kind: 'inventory', cases: [[100, -6], [50, -3], [20, -8]] },
  { name: 'COPPER BEAR', kind: 'inventory', cases: [[50, 8], [20, 5], [75, 3]] },
  { name: 'LUCKY RAVEN', kind: 'inventory', cases: [[20, 10], [10, 5], [50, 2]] },
  { name: 'GRUMPY HAWK', kind: 'inventory', cases: [[75, -3], [50, -6], [20, -1.5]] },
  { name: 'RUG MERCHANT', kind: 'inventory', cases: [[10, 0], [20, 1.5], [5, -2]] },
  { name: 'FLASH FIREFLY', kind: 'flash', cases: [[100, 4, 1.4, 0.10], [50, 3.2, 1.2, 0.10], [250, 2.4, 1.1, 0.15]] },
  { name: 'FLASH LION', kind: 'flash', cases: [[500, 2.5, 1.5, 0.30], [250, 3.1, 1.5, 0.20], [1000, 1.9, 1.4, 0.35]] },
  { name: 'BAD SWAP SNAKE', kind: 'flash', cases: [[100, 0.8, 1.3, 0.10], [250, 0.9, 1.4, 0.15], [50, 0.7, 1.2, 0.10]] },
  { name: 'GHOST QUOTE', kind: 'ghost', cases: [[100, 55.39], [500, 271.09], [100, 60.40]] },
  { name: 'PHANTOM EEL', kind: 'phantom', cases: [[100, 3.43], [250, 8.20], [50, 1.72]] },
  { name: 'RUG CASINO', kind: 'casino', cases: [[10, 0.55, 1.4], [20, 0.7, 1.2], [5, 0.6, 1.5]] },
];
const FANTASY_CHALLENGES = FANTASY_TEMPLATES.flatMap((template) => template.cases.map((data, index) => ({
  id: `fiction-${template.name.toLowerCase().replaceAll(' ', '-')}-${index + 1}`,
  name: template.name,
  kind: template.kind,
  budget: data[0],
  move: data[1],
  percentageCost: data[2],
  fixedGas: data[3],
  variant: index + 1,
})));
const SIM_FEE = 0.006;
const money = (value) => `${value < 0 ? '−' : ''}$${Math.abs(value).toFixed(2)}`;

const WORLD_THEMES = [
  {
    key: 'sky', name: 'SOLANA SKY', destination: 'ARBITRUM AGUA', background: ['#123b60', '#527da3', '#c7b6cc'],
    road: '#a72d49', roadShade: 'rgba(32,20,53,.58)', stitch: 'rgba(255,219,139,.78)',
    islands: ['#7cac9a', '#c29c79', '#a29cc0', '#c39098', '#85ae88', '#7da9bc', '#96c5bd'],
    labels: ['RUG ROOKERY', 'CLOUD MARKET', 'SUNSPIRE', 'TRICKSTER COVE', 'CLOUD GARDEN', 'WINDWARD REST', 'AGUA GATE'],
    hunter: { species: 'MIST WRAITH', fill: '#31244f', edge: '#8f75c6', face: '#513b78', eye: '#ffbd55' },
    surface: '#fff0d0', accent: '#76e5e7',
  },
  {
    key: 'agua', name: 'ARBITRUM AGUA', destination: 'BASE TERRAIN', background: ['#03182f', '#07516b', '#128e83'],
    road: '#a72d49', roadShade: 'rgba(1,15,38,.72)', stitch: 'rgba(255,220,146,.86)',
    islands: ['#357c78', '#397b79', '#397587', '#467982', '#327a71', '#35677e', '#478d82'],
    labels: ['CORAL MARKET', 'TIDAL PLAZA', 'SUNKEN TEMPLE', 'PHANTOM POOL', 'KELP GARDEN', 'TRENCH REST', 'BASE GATE'],
    hunter: { species: 'ABYSSAL SHADE', fill: '#12384f', edge: '#5ce4d6', face: '#205a70', eye: '#ff7fab' },
    surface: '#aef5df', accent: '#78f1d9',
  },
  {
    key: 'base', name: 'BASE TERRAIN', destination: 'SOLANA SKY', background: ['#17182f', '#43314c', '#91624e'],
    road: '#a72d49', roadShade: 'rgba(13,11,30,.74)', stitch: 'rgba(255,218,139,.82)',
    islands: ['#88756c', '#787383', '#896679', '#9a5b62', '#557d83', '#776b75', '#a5815d'],
    labels: ['ROYAL RUG PLAZA', 'NEON BOULEVARD', 'CASINO CLOCKTOWER', 'VAULT DISTRICT', 'SKYSHIP DOCK', 'ENGINE GARDEN', 'CITADEL GATE'],
    hunter: { species: 'NEON SENTINEL', fill: '#222b67', edge: '#a6b7ff', face: '#3945a0', eye: '#ffdc5c' },
    surface: '#473b4a', accent: '#f2c65f',
  },
];
const FLASH_LAND_LESSONS = {
  sky: 'In Solana Sky, a flash loan is temporary capital routed through one atomic transaction: the borrowed amount plus required costs must be repaid before that transaction ends.',
  agua: 'Here in Arbitrum Agua, the same rule applies beneath the waves: borrow, complete the route, and repay principal plus costs in one atomic transaction—or the whole transaction reverts.',
  base: 'Across Base Terrain, the same flash-loan rule still holds: the principal is not yours, repayment happens in the same atomic transaction, and fees or failed execution can erase a modeled spread.',
};
// Each kingdom has its own geography, not just a palette swap: Sky's scattered
// cloud isles, Agua's deep-sea reef chain, and Base's rectilinear city districts.
const WORLD_LAYOUTS = [
  {
    spawn: { x: 370, y: 410 }, gate: { x: 2520, y: 1740 },
    islands: [
      { id: 'rookery', x: 340, y: 400, rx: 300, ry: 235 }, { id: 'market', x: 1030, y: 470, rx: 300, ry: 235 },
      { id: 'spire', x: 1720, y: 320, rx: 305, ry: 225 }, { id: 'wolf', x: 2370, y: 820, rx: 330, ry: 275 },
      { id: 'grove', x: 1690, y: 1370, rx: 340, ry: 275 }, { id: 'wayfarer', x: 800, y: 1330, rx: 300, ry: 245 },
      { id: 'portal', x: 2520, y: 1740, rx: 360, ry: 280 },
    ],
    paths: [
      { a: [540, 435], b: [770, 465] }, { a: [1290, 435], b: [1430, 365] }, { a: [1885, 385], b: [2100, 740] },
      { a: [2310, 1090], b: [1930, 1185] }, { a: [1360, 1390], b: [1100, 1370] }, { a: [700, 1100], b: [480, 620] },
      { a: [1980, 1540], b: [2240, 1640] },
    ],
    obstacles: [
      { x: 1035, y: 585, r: 34, kind: 'rock' }, { x: 1120, y: 370, r: 24, kind: 'bush' },
      { x: 1700, y: 430, r: 31, kind: 'rock' }, { x: 2490, y: 690, r: 36, kind: 'rock' },
      { x: 2210, y: 930, r: 26, kind: 'bush' }, { x: 1670, y: 1485, r: 32, kind: 'rock' },
      { x: 800, y: 1240, r: 25, kind: 'bush' }, { x: 2530, y: 1835, r: 33, kind: 'rock' },
    ], currents: [],
    npcSpawns: [
      { x: 260, y: 340, island: 0 }, { x: 1000, y: 445, island: 1 }, { x: 1750, y: 310, island: 2 },
      { x: 2355, y: 800, island: 3 }, { x: 800, y: 1330, island: 5 }, { x: 1835, y: 1320, island: 4 }, { x: 2370, y: 1685, island: 6 },
    ],
    hunterSpawns: [{ x: 1115, y: 520 }, { x: 1585, y: 370 }, { x: 1605, y: 1350 }],
    scenery: [
      { image: 'skyPalace', x: 480, y: 220, height: 200, glow: true },
      { image: 'skyBazaar', x: 1110, y: 300, height: 165, glow: true },
      { image: 'skyArchway', x: 1750, y: 145, height: 154, glow: true },
      { image: 'skyGarden', x: 800, y: 1210, height: 164, float: true },
      { image: 'skyGarden', x: 1430, y: 1280, height: 142, float: true },
      { image: 'skyArchway', x: 2240, y: 1645, height: 142, glow: true },
    ],
  },
  {
    spawn: { x: 350, y: 470 }, gate: { x: 2570, y: 1830 },
    islands: [
      { id: 'coral-market', x: 350, y: 420, rx: 260, ry: 205 }, { id: 'tidal-plaza', x: 1050, y: 310, rx: 295, ry: 225 },
      { id: 'sunken-temple', x: 1780, y: 450, rx: 325, ry: 250 }, { id: 'phantom-pool', x: 2440, y: 850, rx: 320, ry: 260 },
      { id: 'kelp-garden', x: 1960, y: 1470, rx: 350, ry: 270 }, { id: 'trench-rest', x: 940, y: 1640, rx: 325, ry: 245 },
      { id: 'base-gate', x: 2570, y: 1830, rx: 340, ry: 255 },
    ],
    paths: [
      { a: [560, 395], b: [770, 345] }, { a: [1345, 325], b: [1455, 390] }, { a: [2055, 490], b: [2220, 700] },
      { a: [2390, 1100], b: [2250, 1250] }, { a: [1620, 1580], b: [1260, 1630] },
      // Extend the Trench Rest bridge into Coral Market's collision-safe shoreline.
      { a: [760, 1500], b: [455, 570] }, { a: [2220, 1620], b: [2390, 1740] },
    ],
    obstacles: [
      { x: 985, y: 430, r: 32, kind: 'reef' }, { x: 1200, y: 280, r: 25, kind: 'kelp' },
      { x: 1700, y: 570, r: 38, kind: 'reef' }, { x: 2510, y: 740, r: 30, kind: 'kelp' },
      { x: 2050, y: 1360, r: 36, kind: 'reef' }, { x: 1030, y: 1730, r: 31, kind: 'kelp' },
      { x: 2500, y: 1900, r: 28, kind: 'reef' },
    ],
    currents: [{ x: 2100, y: 755, r: 145, vx: -28, vy: 22 }, { x: 2100, y: 1585, r: 155, vx: 26, vy: -18 }],
    npcSpawns: [
      { x: 350, y: 420, island: 0 }, { x: 1050, y: 310, island: 1 }, { x: 1780, y: 450, island: 2 },
      { x: 2440, y: 850, island: 3 }, { x: 940, y: 1640, island: 5 }, { x: 1960, y: 1450, island: 4 }, { x: 2510, y: 1780, island: 6 },
    ],
    hunterSpawns: [{ x: 1110, y: 480 }, { x: 1780, y: 350 }, { x: 1960, y: 1470 }],
    scenery: [
      { image: 'aguaMarket', x: 455, y: 300, height: 172, glow: true },
      { image: 'aguaArchway', x: 1080, y: 150, height: 184, glow: true },
      { image: 'aguaPalace', x: 1785, y: 190, height: 220, glow: true },
      { image: 'aguaCoral', x: 2265, y: 660, height: 150, float: true },
      { image: 'aguaArchway', x: 2530, y: 1035, height: 158, glow: true },
      { image: 'aguaCoral', x: 1775, y: 1515, height: 154, float: true },
      { image: 'aguaMarket', x: 790, y: 1675, height: 166, glow: true },
      { image: 'aguaArchway', x: 2570, y: 1650, height: 148, glow: true },
    ],
  },
  {
    spawn: { x: 360, y: 410 }, gate: { x: 2550, y: 1830 },
    islands: [
      { id: 'chrome-plaza', x: 360, y: 390, rx: 255, ry: 190 }, { id: 'neon-avenue', x: 1080, y: 330, rx: 275, ry: 195 },
      { id: 'clocktower', x: 1800, y: 370, rx: 280, ry: 200 }, { id: 'vault-district', x: 2430, y: 850, rx: 280, ry: 220 },
      { id: 'skyport', x: 1900, y: 1420, rx: 300, ry: 230 }, { id: 'engine-row', x: 900, y: 1630, rx: 280, ry: 205 },
      { id: 'citadel', x: 2550, y: 1830, rx: 330, ry: 245 },
    ],
    paths: [
      { a: [585, 390], b: [805, 350] }, { a: [1355, 340], b: [1515, 365] }, { a: [2075, 410], b: [2285, 690] },
      { a: [2375, 1070], b: [2150, 1240] }, { a: [1600, 1480], b: [1180, 1570] }, { a: [730, 1480], b: [520, 590] },
      { a: [2130, 1585], b: [2390, 1740] },
      { a: [850, 330], b: [850, 1620] }, { a: [1450, 330], b: [1450, 1500] },
      { a: [700, 1050], b: [2300, 1050] }, { a: [1200, 600], b: [2250, 600] },
    ],
    obstacles: [
      { x: 1020, y: 435, r: 27, kind: 'tower' }, { x: 1800, y: 275, r: 29, kind: 'tower' },
      { x: 2390, y: 765, r: 26, kind: 'tower' }, { x: 1990, y: 1400, r: 30, kind: 'tower' },
      { x: 900, y: 1680, r: 28, kind: 'tower' }, { x: 2600, y: 1860, r: 26, kind: 'tower' },
    ], currents: [],
    npcSpawns: [
      { x: 360, y: 390, island: 0 }, { x: 1080, y: 330, island: 1 }, { x: 1800, y: 370, island: 2 },
      { x: 2430, y: 850, island: 3 }, { x: 900, y: 1630, island: 5 }, { x: 1860, y: 1400, island: 4 }, { x: 2500, y: 1780, island: 6 },
    ],
    hunterSpawns: [{ x: 1100, y: 470 }, { x: 1800, y: 290 }, { x: 1900, y: 1420 }],
    scenery: [
      { image: 'baseCitadel', x: 430, y: 245, height: 195, glow: true },
      { image: 'baseMarket', x: 1125, y: 200, height: 162, glow: true },
      { image: 'baseDock', x: 2050, y: 315, height: 190, glow: true },
      { image: 'baseMarket', x: 2390, y: 1025, height: 170, glow: true },
      { image: 'baseGarden', x: 1830, y: 1500, height: 174, float: true },
      { image: 'baseGarden', x: 850, y: 1610, height: 160, float: true },
      { image: 'baseCitadel', x: 2300, y: 1780, height: 180, glow: true },
    ],
  },
];
let ISLANDS = WORLD_LAYOUTS[0].islands;
let PATHS = WORLD_LAYOUTS[0].paths;
let OBSTACLES = WORLD_LAYOUTS[0].obstacles;
let AGUA_CURRENTS = WORLD_LAYOUTS[0].currents;
let hunterNavigation = null;
const currentTheme = () => WORLD_THEMES[state.worldIndex] || WORLD_THEMES[0];
const currentLayout = () => WORLD_LAYOUTS[state.worldIndex] || WORLD_LAYOUTS[0];
const WORLD_LESSONS = [
  {
    rook: { pitch: 'Lady Solara: “A promising idea is gathering attention. Is excitement enough, darling?”', scenario: 'A fictional project is getting noticed, but the practice prompt gives no verified fundamentals or future outcome.', hint: 'Excitement is not evidence. Check what you know before choosing how much exposure to keep.' },
    mira: { pitch: 'Mira points to a hypothetical market wobble. “A plan matters more than a prediction.”', scenario: 'Practice scenario: volatility is rising in an invented example. No historical prices or next move are supplied.', hint: 'Uncertainty is a reason to review exposure, not a signal that a price must rise or fall.' },
    spark: { pitch: 'Spark found a fictional transaction flow and wants you to inspect it carefully.', scenario: 'Inspect the liquidity source, transaction sequence, repayment, and risk. This is not real chain data.', hint: 'A flash loan must be repaid within the same atomic transaction or the transaction reverts.' },
    wolf: { pitch: 'Wolfe grins: “Hold everything! A bounce is guaranteed!” Runic looks doubtful.', scenario: 'A trader makes a confident promise, but this practice example contains no verified evidence or price outcome.', hint: 'Guaranteed-bounce claims are a red flag. No one can promise the next market move.' },
  },
  {
    rook: { pitch: 'Rook points to a bright coral pool: “The headline liquidity number looks enormous!”', scenario: 'A pool advertises deep liquidity, but only a small amount sits near the displayed price. A large order can move through thin depth.', hint: 'Liquidity is available depth, not just a big headline number. Check whether the pool can handle your order.' },
    mira: { pitch: 'Mira watches the current twist: “The quote is not the final fill.”', scenario: 'A fictional swap quote shows a displayed price. Network delay and shallow liquidity can change the execution price: that difference is slippage.', hint: 'Set a sensible slippage limit and remember that a displayed price is not a guaranteed execution.' },
    spark: { pitch: 'Spark traces a one-transaction borrowing puzzle through the Sunken Temple.', scenario: 'Hypothetical flash-loan sequence: borrow, execute the steps, then repay principal plus fee in the same atomic transaction. If repayment fails, the whole transaction reverts.', hint: 'A flash loan is temporary borrowed capital, not owned inventory. Repayment is required before the same atomic transaction ends.' },
    wolf: { pitch: 'Wolfe points at a shimmering phantom quote: “That price is real—buy before it vanishes!”', scenario: 'A deceptive pool displays an attractive price but has almost no executable depth. The actual fill could be very different or fail.', hint: 'Displayed price can mislead when liquidity is thin. Check depth, slippage, and the route before trusting a quote.' },
  },
  {
    rook: { pitch: 'Rook hands you a practice fee card. “The sticker price is not your break-even.”', scenario: 'An invented Base trade has a network fee and a swap fee. Any break-even estimate must account for costs before comparing outcomes.', hint: 'Fees raise the break-even threshold. This training case supplies no real gas price or expected profit.' },
    mira: { pitch: 'Mira points at a busy neon intersection. “Execution risk belongs in the plan.”', scenario: 'A hypothetical transaction may be delayed, fail, or execute at a changed price while fees are still paid.', hint: 'Execution can fail or slip. Consider fees and failure risk; there is no guaranteed result.' },
    spark: { pitch: 'Spark compares a trader’s inventory with a borrowed-capital diagram.', scenario: 'Owned inventory belongs to the holder. Borrowed capital must be returned under its terms; it is not profit or owned inventory.', hint: 'Separate your own inventory from temporary borrowing, and include repayment and fees in any break-even calculation.' },
    wolf: { pitch: 'Wolfe promises a “risk-free” casino-clocktower arbitrage. Runic raises an eyebrow.', scenario: 'A fictional strategy ignores network fees, execution timing, and the possibility of a failed transaction.', hint: 'A risk-free promise that ignores fees and execution risk is deceptive. Verify the full cost and assumptions.' },
  },
];
const state = {
  worldIndex: 0,
  completedWorlds: [],
  encounterOrder: {},
  marketAssignments: {},
  outroSeen: false,
  player: { x: 430, y: 520, direction: 0, aimAngle: -Math.PI / 2 },
  camera: { x: 0, y: 0 },
  shields: 3,
  invulnerableUntil: 0,
  fireCooldown: 0,
  huntersDefeated: 0,
  capturedGhosts: [],
  characterId: 'lil-reup',
  waterBag: true,
  competitorBags: {},
  templeUnlocked: false,
  templeCelebrated: false,
  bag: 100,
  cash: 100,
  holdings: [],
  realizedPL: 0,
  unrealizedPL: 0,
  flashRewards: 0,
  ownedInventory: 0,
  recovered: 100,
  exposure: 0,
  points: 0,
  dopeRound: 0,
  completedSignalCards: [],
  completedInventoryTrials: [],
  completedFantasyChallenges: [],
  goalCelebrated: false,
  encounterDone: false,
  completedEncounters: [],
  shavedOnce: false,
  flashInspected: false,
  ladyFlashResolved: false,
  deceptiveSignalSpotted: false,
  survivedPursuit: false,
  chosen: '',
  portalReached: false,
  started: false,
  introSeen: false,
  paused: true,
  time: 0,
  message: 'Welcome to Solana Sky! Meet the creatures and explore their practice challenges.',
  messageUntil: 7,
  look: { fur: '#c98a5a', cloth: '#4a7bff', eye: '#2b1a0a', aura: '#ffd76a', animal: 'Fox' },
};
const NPCS = [
  {
    id: 'rook', shortLabel: 'LADY SOLARA ⚡', name: 'Lady Solara ⚡ · The Golden Fox', type: 'ladyFlash', role: 'flasher', roleLabel: 'Personality ⚡', spawnIndex: 0,
    island: 0, x: 260, y: 340, homeX: 260, homeY: 340, mode: 'wander', radius: 85, phase: 0.5,
    pitch: 'Lady Solara twirls a sun charm. “Borrow, route, repay. I love a clever plan, but only if the numbers survive every fee.”',
    scenario: 'A fictional flash-loan practice card. Borrowed principal must be repaid in the same atomic transaction; only a modeled net surplus could count as a game reward.',
    hint: 'Separate borrowed principal from surplus, and check every route, fee, and repayment step.',
  },
  {
    id: 'mira', shortLabel: 'MIRA', name: 'Mira the Bull', type: 'bull', role: 'trader', roleLabel: 'Trader personality', spawnIndex: 1, marketSlot: 0,
    island: 1, x: 1000, y: 445, homeX: 1000, homeY: 445, mode: 'patrol', radius: 90, phase: 2.1,
    pitch: 'Mira is steady and methodical. “Let’s compare the entry, the exit, and the fees before we call anything a win.”',
    scenario: 'A buy / hold / sell inventory practice using this run’s assigned recorded study profile. Every result is simulated.',
    hint: 'Choose a position size you can explain. A held position can move, and a sale locks in the modeled result after costs.',
  },
  {
    id: 'spark', shortLabel: 'SPARK ⚡', name: 'Spark ⚡ · The Quick-Tongued', type: 'flash', role: 'flasher', roleLabel: 'Personality ⚡', spawnIndex: 2,
    island: 2, x: 1750, y: 310, homeX: 1750, homeY: 310, mode: 'wander', radius: 75, phase: 4.2,
    pitch: 'Spark sketches a one-transaction route in the air. “I talk fast, but the repayment math has to be exact.”',
    scenario: 'This practice card is hypothetical: borrowed principal returns to its source, while fees and execution risks affect any modeled net.',
    hint: 'A flash loan succeeds only when repayment is completed before the same atomic transaction ends.',
  },
  {
    id: 'wolf', shortLabel: 'WOLFE', name: 'Wolfe the Market Trickster', type: 'wolf', role: 'trader', roleLabel: 'Trader personality', spawnIndex: 3, marketSlot: 1,
    island: 3, x: 2355, y: 800, homeX: 2355, homeY: 800, mode: 'approach', radius: 105, phase: 1.3,
    pitch: 'Wolfe is charming, impatient, and suspiciously confident. “I found a deal! Though… perhaps check the figures before following me.”',
    scenario: 'Wolfe offers this run’s assigned inventory-study profile as a regular buy / hold / sell exercise, not a flash-loan event.',
    hint: 'Confidence is not evidence. Compare the displayed study with fees and your own risk plan.',
  },
  {
    id: 'rook-copy', shortLabel: 'AURELIA', name: 'Aurelia the Golden Fox', type: 'fox', role: 'trader', roleLabel: 'Trader personality', spawnIndex: 4, marketSlot: 2,
    island: 5, x: 800, y: 1330, homeX: 800, homeY: 1330, mode: 'wander', radius: 58, phase: 3.4,
    pitch: 'Aurelia is witty, patient, and fond of clean ledgers. “Write down your plan before the price starts shouting.”',
    scenario: 'A regular inventory-trading decision using the next kingdom-specific study profile.',
    hint: 'A plan can include holding, selling everything, or trimming a 10% slice; none guarantees a result.',
  },
  {
    id: 'cobalt', shortLabel: 'COBALT', name: 'Cobalt the Careful Bear', type: 'bear', role: 'trader', roleLabel: 'Trader personality', worldIndex: 0, spawnIndex: 5, marketSlot: 3,
    island: 4, x: 1835, y: 1320, homeX: 1835, homeY: 1320, mode: 'patrol', radius: 62, phase: 1.7,
    pitch: 'Cobalt keeps a tidy notebook and never rushes. “A smaller position still teaches the same lesson.”',
    scenario: 'Cobalt teaches regular buy / hold / sell decisions with this run’s assigned inventory-study profile.',
    hint: 'Size, fees, and an exit plan matter more than a dramatic story about a trade.',
  },
  {
    id: 'nori', shortLabel: 'NORI', name: 'Nori the Bargain Fox', type: 'fox', role: 'trader', roleLabel: 'Trader personality', worldIndex: 0, spawnIndex: 6, marketSlot: 4,
    island: 6, x: 2370, y: 1685, homeX: 2370, homeY: 1685, mode: 'wander', radius: 52, phase: 5.2,
    pitch: 'Nori is curious and playful, always asking “What would change your mind?”',
    scenario: 'Nori practices a standard buy / hold / sell plan with this run’s assigned inventory-study profile.',
    hint: 'A plan needs an invalidation point, an affordable size, and a realistic view of liquidity.',
  },
  {
    id: 'pearl', shortLabel: 'PEARL', name: 'Pearl the Patient Diver', type: 'bear', role: 'trader', roleLabel: 'Trader personality', worldIndex: 1, spawnIndex: 5, marketSlot: 3,
    island: 4, x: 1960, y: 1450, homeX: 1960, homeY: 1450, mode: 'patrol', radius: 60, phase: 2.6,
    pitch: 'Pearl is calm, observant, and never chases a ripple. “Wait for the whole picture before you decide.”',
    scenario: 'Pearl’s regular trading drill uses this run’s assigned inventory-study profile.',
    hint: 'A quiet pause can be a deliberate choice; check how fees and price movement affect your plan.',
  },
  {
    id: 'kelp', shortLabel: 'KELP', name: 'Kelp the Coral Cartographer', type: 'fox', role: 'trader', roleLabel: 'Trader personality', worldIndex: 1, spawnIndex: 6, marketSlot: 4,
    island: 6, x: 2510, y: 1780, homeX: 2510, homeY: 1780, mode: 'wander', radius: 55, phase: 0.9,
    pitch: 'Kelp maps routes before taking them. “Know where the exit is before you step in.”',
    scenario: 'Kelp practices a normal buy / hold / sell choice using this run’s assigned study profile.',
    hint: 'A displayed estimate is not a guaranteed fill. Leave room for costs and uncertainty.',
  },
  {
    id: 'cinder', shortLabel: 'CINDER', name: 'Cinder the Copper Bear', type: 'bull', role: 'trader', roleLabel: 'Trader personality', worldIndex: 2, spawnIndex: 5, marketSlot: 3,
    island: 4, x: 1860, y: 1400, homeX: 1860, homeY: 1400, mode: 'patrol', radius: 65, phase: 3.3,
    pitch: 'Cinder is practical and generous with hard-earned lessons. “The fee is part of the price, not a footnote.”',
    scenario: 'Cinder’s regular trading drill uses this run’s assigned inventory-study profile.',
    hint: 'Compare the full exit and the 10% trim after costs, then choose the exposure you actually want.',
  },
  {
    id: 'vex', shortLabel: 'VEX', name: 'Vex the Night Owl', type: 'fox', role: 'trader', roleLabel: 'Trader personality', worldIndex: 2, spawnIndex: 6, marketSlot: 4,
    island: 6, x: 2500, y: 1780, homeX: 2500, homeY: 1780, mode: 'wander', radius: 54, phase: 4.7,
    pitch: 'Vex is thoughtful and a little theatrical. “The quietest choice can be the bravest one.”',
    scenario: 'Vex offers a standard buy / hold / sell practice with this run’s assigned inventory-study profile.',
    hint: 'Check the assumptions, including entry and exit costs, before trusting any modeled number.',
  },
];
const activeNpcs = (worldIndex = state.worldIndex) => NPCS.filter((npc) => npc.worldIndex === undefined || npc.worldIndex === worldIndex);
let competitorAgents = [];
const competitorShots = [];
const COMPETITOR_SPAWN_OFFSETS = [[58, -52], [52, 48], [-52, 50], [-60, -42], [45, -58], [-58, 48], [56, 42]];
function initializeCompetitors(resetScores = false) {
  if (!state.competitorBags || typeof state.competitorBags !== 'object') state.competitorBags = {};
  for (const profile of COMPETITOR_ROSTER) {
    const stored = Number(state.competitorBags[profile.id]);
    state.competitorBags[profile.id] = resetScores || !Number.isFinite(stored) ? STARTING_BAG : Math.max(STARTING_BAG, Math.min(TRADING_TEMPLE_TARGET, stored));
  }
  const profiles = COMPETITOR_ROSTER.filter((profile) => profile.id !== state.characterId);
  competitorAgents = profiles.map((profile, index) => {
    const pace = 0.17 + (index % 4) * 0.055;
    return {
      ...profile, index, phase: index * 1.73, pace, ghostX: 0, ghostY: 0,
      ghostStunnedUntil: 0, nextShotAt: 1 + index * 0.33, homeX: 0, homeY: 0,
      x: 0, y: 0, worldIndex: state.worldIndex,
    };
  });
  positionCompetitors(state.worldIndex);
}
function positionCompetitors(worldIndex = state.worldIndex) {
  const layout = WORLD_LAYOUTS[worldIndex] || WORLD_LAYOUTS[0];
  for (const agent of competitorAgents) {
    const spawn = layout.npcSpawns[agent.index % layout.npcSpawns.length] || layout.spawn;
    const [offsetX, offsetY] = COMPETITOR_SPAWN_OFFSETS[agent.index % COMPETITOR_SPAWN_OFFSETS.length];
    agent.homeX = Math.max(70, Math.min(WORLD.w - 70, spawn.x + offsetX));
    agent.homeY = Math.max(70, Math.min(WORLD.h - 70, spawn.y + offsetY));
    agent.x = agent.homeX; agent.y = agent.homeY;
    agent.ghostX = agent.x - 45; agent.ghostY = agent.y - 25;
    agent.ghostStunnedUntil = 0; agent.worldIndex = worldIndex;
  }
  competitorShots.length = 0;
}
function updateCompetitors(dt) {
  if (!competitorAgents.length && state.started) initializeCompetitors(false);
  for (const agent of competitorAgents) {
    const phase = state.time * 0.42 + agent.phase;
    agent.x = agent.homeX + Math.cos(phase) * 26;
    agent.y = agent.homeY + Math.sin(phase * 1.27) * 18;
    const bag = Number(state.competitorBags[agent.id]) || STARTING_BAG;
    if (bag < TRADING_TEMPLE_TARGET) state.competitorBags[agent.id] = Math.min(TRADING_TEMPLE_TARGET, Math.round((bag + agent.pace * dt) * 100) / 100);
    if (state.time >= agent.ghostStunnedUntil) {
      const dx = agent.x - agent.ghostX; const dy = agent.y - agent.ghostY;
      const length = Math.hypot(dx, dy) || 1;
      const step = Math.min(length, (34 + agent.index * 2) * dt);
      agent.ghostX += dx / length * step;
      agent.ghostY += dy / length * step;
    }
    if (state.time >= agent.nextShotAt && state.time >= agent.ghostStunnedUntil) {
      const angle = Math.atan2(agent.ghostY - agent.y, agent.ghostX - agent.x);
      competitorShots.push({ ownerId: agent.id, x: agent.x, y: agent.y - 16, vx: Math.cos(angle) * 340, vy: Math.sin(angle) * 340, life: 1.1 });
      agent.nextShotAt = state.time + 2.0 + (agent.index % 3) * 0.42;
    }
  }
  for (let index = competitorShots.length - 1; index >= 0; index--) {
    const shot = competitorShots[index];
    shot.x += shot.vx * dt; shot.y += shot.vy * dt; shot.life -= dt;
    const target = competitorAgents.find((agent) => agent.id === shot.ownerId);
    if (target && distance(shot.x, shot.y, target.ghostX, target.ghostY) < 17) {
      target.ghostStunnedUntil = state.time + 0.72;
      const dx = target.ghostX - target.x; const dy = target.ghostY - target.y; const length = Math.hypot(dx, dy) || 1;
      target.ghostX += dx / length * 32; target.ghostY += dy / length * 32;
      competitorShots.splice(index, 1);
    } else if (shot.life <= 0) competitorShots.splice(index, 1);
  }
}
function nearestCompetitor() {
  let found = null; let nearest = INTERACTION_RANGE;
  for (const agent of competitorAgents) {
    const d = distance(state.player.x, state.player.y, agent.x, agent.y);
    if (d < nearest) { nearest = d; found = agent; }
  }
  return found;
}
function openCompetitorDialogue(agent) {
  if (!agent) return;
  state.paused = true;
  const playerCharacter = characterFor();
  const rivalLine = pickLine(agent.voice?.competitor, `${agent.nickname} is tracking a separate fictional score toward the Trading Temple.`);
  const playerLine = pickLine(playerCharacter.voice.competitor, 'Keep your own plan; a rival’s score does not change your practice ledger.');
  const ghostDistance = Math.round(distance(agent.x, agent.y, agent.ghostX, agent.ghostY));
  const bag = Number(state.competitorBags[agent.id]) || STARTING_BAG;
  modal.innerHTML = `<div class="modal-kicker">RIVAL CAST · A FRIENDLY CHECK-IN</div><h2>${escapeHtml(agent.icon || '🧭')} ${escapeHtml(agent.name)}</h2><p>${escapeHtml(agent.motivation || 'A fellow racer with their own route through the Great Rug Grid.')}</p><div class="rival-dialogue-card"><div><b>${escapeHtml(playerCharacter.nickname)}</b><span data-chatter-voice="${playerCharacter.id}">${escapeHtml(playerLine)}</span></div><div><b>${escapeHtml(agent.nickname)} · THEIR ROUTE</b><span data-chatter-voice="rival">${escapeHtml(rivalLine)}</span></div></div><div class="result-card">Rival's separate simulated bag <b>${money(bag)}</b> / $160<br>Shadow ghost distance <b>${ghostDistance}</b> rug-units<br>${bag >= TRADING_TEMPLE_TARGET ? 'Trading Temple milestone reached' : `${money(TRADING_TEMPLE_TARGET - bag)} to the rival's $160 milestone`}</div><p class="sim-note">Rivals, their ghosts, and their Solar shots are a friendly fantasy race. Their scores never change your bag, campaign, choices, or records.</p><div class="choice-row"><button class="action secondary-action" id="rival-open-board">View the rival board</button><button class="action secondary-action" id="rival-talk-close">Continue</button></div>`;
  modal.style.display = 'block';
  modal.querySelector('#rival-open-board').addEventListener('click', openCompetitorBoard);
  modal.querySelector('#rival-talk-close').addEventListener('click', closeModal);
}
function openCompetitorBoard() {
  state.paused = true;
  if (!competitorAgents.length) initializeCompetitors(false);
  const player = characterFor();
  const scores = [
    { id: player.id, name: player.name, nickname: player.nickname, icon: player.icon, bag: totalEquity(), isPlayer: true },
    ...competitorAgents.map((agent) => ({
      id: agent.id, name: agent.name, nickname: agent.nickname, icon: agent.icon,
      bag: Number(state.competitorBags[agent.id]) || STARTING_BAG, agent,
    })),
  ].sort((a, b) => b.bag - a.bag || a.name.localeCompare(b.name));
  const rows = scores.map((entry, index) => `<article class="competitor-row ${entry.isPlayer ? 'you' : ''}"><span class="competitor-rank">${String(index + 1).padStart(2, '0')}</span><span class="competitor-avatar" style="--rival-color:${entry.agent?.colors?.primary || player.colors.primary}">${escapeHtml(entry.icon || '🧭')}</span><span class="competitor-name"><b>${escapeHtml(entry.nickname || entry.name)}${entry.isPlayer ? ' · YOU' : ''}</b><small>${entry.isPlayer ? 'Your campaign score' : entry.bag >= TRADING_TEMPLE_TARGET ? 'Trading Temple milestone' : 'Independent fictional race'}</small></span><strong>${money(entry.bag)}</strong>${entry.agent ? `<button class="budget-button rival-talk-button" type="button" data-talk-to-competitor="${escapeHtml(entry.id)}">TALK</button>` : ''}</article>`).join('');
  modal.innerHTML = `<div class="modal-kicker">RIVAL CAST · THE $160 TRADING TEMPLE</div><h2>Choose your own route</h2><p>Say hello to the competitors and see their separate, simulated progress. Their choices and scores never touch your campaign.</p><div class="competitor-board">${rows}</div><p class="sim-note">Each rival has a little Solar Gun and a persistent ghost to evade. Your $132 Base gate and $160 Temple goal remain separate milestones.</p><div class="choice-row"><button class="action secondary-action" id="competitor-board-close">Back to the world</button></div>`;
  modal.style.display = 'block';
  modal.querySelectorAll('[data-talk-to-competitor]').forEach((button) => button.addEventListener('click', () => {
    const agent = competitorAgents.find((item) => item.id === button.dataset.talkToCompetitor);
    if (agent) openCompetitorDialogue(agent);
  }));
  modal.querySelector('#competitor-board-close').addEventListener('click', closeModal);
}
function openTradingTemple() {
  state.paused = true;
  if (!state.templeUnlocked) {
    modal.innerHTML = `<div class="modal-kicker">TRADING TEMPLE · GATE SEALED</div><h2>Three kingdoms, one final milestone</h2><p>Complete the three-kingdom journey and reach <b>$160 simulated equity</b> to open the Temple. The existing <b>$132 Base gate</b> is a separate route milestone.</p><div class="result-card">Journey chapters ${state.completedWorlds.length}/3<br>Current simulated equity ${money(totalEquity())}<br>Remaining to $160 ${money(Math.max(0, TRADING_TEMPLE_TARGET - totalEquity()))}</div><button class="action" id="temple-locked-close">Back to the world</button>`;
    modal.style.display = 'block';
    modal.querySelector('#temple-locked-close').addEventListener('click', closeModal);
    return;
  }
  const activeCharacter = characterFor();
  const firstVisit = !state.templeCelebrated;
  state.templeCelebrated = true;
  saveGame();
  if (firstVisit) {
    setMusicScene('victory');
    burst(state.player.x, state.player.y, 'flame');
    playChime();
  }
  const graduation = activeCharacter.voice.graduation || '“The Great Rug Grid is yours to explore. Keep the lesson, not a promise.”';
  const rivalLeader = [...competitorAgents].sort((a, b) => (Number(state.competitorBags[b.id]) || STARTING_BAG) - (Number(state.competitorBags[a.id]) || STARTING_BAG))[0];
  const rivalLine = rivalLeader ? `<p class="temple-rival-note">${escapeHtml(rivalLeader.nickname)} reached ${money(Number(state.competitorBags[rivalLeader.id]) || STARTING_BAG)} in their separate rival race.</p>` : '';
  modal.innerHTML = `<div class="modal-kicker">HUNTERS: RAVEN RUG AGUA THREE · TRADING TEMPLE</div><h2>${firstVisit ? 'Your story, your graduation' : 'Welcome back, Temple graduate'}</h2><div class="temple-graduate" style="--character-glow:${activeCharacter.colors.glow}"><img src="${activeCharacter.portrait}" alt="${escapeHtml(activeCharacter.name)}"><div><b>${escapeHtml(activeCharacter.nickname)} · GRADUATION</b><p data-chatter-voice="${activeCharacter.id}">${escapeHtml(graduation)}</p></div></div><div class="result-card">Three kingdoms woven together <b>3 / 3</b><br>Trading Temple milestone <b>${money(totalEquity())} simulated</b><br>Independent from the $132 Base gate<br>Virtual points <b>${state.points}</b> · Hunter Dex <b>${state.capturedGhosts.length}/9</b></div>${rivalLine}<p class="sim-note">Your character's graduation is a story moment, not a financial reward. All bags and race outcomes are simulated; no trades, earnings, or forecasts are real.</p><div class="choice-row"><button class="action" id="temple-return">Continue exploring</button><button class="action secondary-action" id="temple-rivals">Rival podium</button></div>`;
  modal.style.display = 'block';
  modal.querySelector('#temple-return').addEventListener('click', closeModal);
  modal.querySelector('#temple-rivals').addEventListener('click', openCompetitorBoard);
}
const shuffleList = (items) => {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
};
const createEncounterOrder = () => Object.fromEntries(WORLD_THEMES.map((_, worldIndex) => [
  worldIndex, shuffleList(activeNpcs(worldIndex).map((npc) => npc.id)),
]));
const normalizeEncounterOrder = (savedOrder = {}) => Object.fromEntries(WORLD_THEMES.map((_, worldIndex) => {
  const ids = activeNpcs(worldIndex).map((npc) => npc.id);
  const stored = Array.isArray(savedOrder?.[worldIndex]) ? savedOrder[worldIndex] : [];
  const valid = stored.filter((id, index) => ids.includes(id) && stored.indexOf(id) === index);
  return [worldIndex, [...valid, ...shuffleList(ids.filter((id) => !valid.includes(id)))]];
}));
const createMarketAssignments = () => Object.fromEntries(WORLD_THEMES.map((_, worldIndex) => {
  const traders = activeNpcs(worldIndex).filter((npc) => npc.role === 'trader');
  const slots = shuffleList(traders.map((npc) => npc.marketSlot));
  return [worldIndex, Object.fromEntries(traders.map((npc, index) => [npc.id, slots[index]]))];
}));
const normalizeMarketAssignments = (savedAssignments = {}) => Object.fromEntries(WORLD_THEMES.map((_, worldIndex) => {
  const traders = activeNpcs(worldIndex).filter((npc) => npc.role === 'trader');
  const validSlots = traders.map((npc) => npc.marketSlot);
  const stored = savedAssignments?.[worldIndex] || {};
  const assignment = {};
  const used = new Set();
  for (const npc of traders) {
    const slot = Number(stored[npc.id]);
    if (Number.isInteger(slot) && validSlots.includes(slot) && !used.has(slot)) {
      assignment[npc.id] = slot;
      used.add(slot);
    }
  }
  const remaining = shuffleList(validSlots.filter((slot) => !used.has(slot)));
  for (const npc of traders) if (!Object.hasOwn(assignment, npc.id)) assignment[npc.id] = remaining.pop();
  return [worldIndex, assignment];
}));
const marketProfileFor = (npc, worldIndex = state.worldIndex) => {
  const assignedSlot = Number(state.marketAssignments?.[worldIndex]?.[npc.id]);
  const validSlots = activeNpcs(worldIndex).filter((item) => item.role === 'trader').map((item) => item.marketSlot);
  const slot = Number.isInteger(assignedSlot) && validSlots.includes(assignedSlot) ? assignedSlot : npc.marketSlot;
  return TOKEN_STUDY[worldIndex * 5 + slot] || null;
};
state.encounterOrder = createEncounterOrder();
state.marketAssignments = createMarketAssignments();
const allEncountersComplete = () => activeNpcs().every((npc) => encounterCompleted(npc));
const encounterKey = (npc, worldIndex = state.worldIndex) => `${worldIndex}:${npc.id}`;
const encounterCompleted = (npc, worldIndex = state.worldIndex) => state.completedEncounters.includes(encounterKey(npc, worldIndex)) || (worldIndex === 0 && state.completedEncounters.includes(npc.id));
const nextEncounterNpc = () => {
  const locals = activeNpcs();
  const order = state.encounterOrder?.[state.worldIndex] || [];
  return order.map((id) => locals.find((npc) => npc.id === id)).find((npc) => npc && !encounterCompleted(npc))
    || locals.find((npc) => !encounterCompleted(npc)) || null;
};
const compassDirection = (dx, dy) => ['E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE'][Math.round((Math.atan2(-dy, dx) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 4)) % 8];
const logEncounter = (npc) => {
  const key = encounterKey(npc);
  if (!state.completedEncounters.includes(key)) state.completedEncounters.push(key);
};
const inventoryValue = () => state.holdings.reduce((total, holding) => total + holding.quantity * holding.price, 0);
const totalEquity = () => Math.round((state.cash + inventoryValue()) * 100) / 100;
const updateLedger = () => {
  state.ownedInventory = Math.round(inventoryValue() * 100) / 100;
  state.recovered = Math.round(state.cash * 100) / 100;
  state.exposure = state.ownedInventory;
  state.bag = totalEquity();
  state.unrealizedPL = Math.round(state.holdings.reduce((total, holding) => total + holding.quantity * holding.price - holding.basisRemaining, 0) * 100) / 100;
};
const eventCopy = (npc) => WORLD_LESSONS[state.worldIndex]?.[npc.lessonId || npc.id] || WORLD_LESSONS[0][npc.lessonId || npc.id];
function runicDuelHtml(npc, scenario, stage = 'analysis', result = null) {
  const dialogue = buildRunicDialogue({
    npc, scenario, worldIndex: state.worldIndex, stage, result,
    pick: (lines) => lines[Math.floor(Math.random() * lines.length)],
  });
  const metrics = dialogue.metrics.length
    ? dialogue.metrics.map((item) => `<span>${escapeHtml(item)}</span>`).join('')
    : '<span>Only the supplied scenario data is used</span>';
  const activeCharacter = characterFor();
  const choice = result?.choice;
  const responseKey = choice === 'hold' || choice === 'sell' || choice === 'shave'
    ? choice
    : choice === 'flashSuccess' || scenario.kind === 'flash' ? 'flash'
      : result && Number(result.change ?? result.applied) > 0 ? 'win'
        : result && Number(result.change ?? result.applied) < 0 ? 'lose'
          : scenario.move < 0 || scenario.net < 0 ? 'lose' : 'analyze';
  const characterLine = pickLine(activeCharacter.voice[responseKey], pickLine(activeCharacter.voice.analyze, 'Check the supplied evidence before making a call.'));
  return `<section class="runic-duel" aria-label="Market analysis banter"><div class="duel-heading">RUNIC RIVALRY · DATA CHECK</div><div class="duel-voice"><b>${escapeHtml(activeCharacter.companion.name)} · ${escapeHtml(activeCharacter.nickname)}’s AI companion</b><span data-chatter-voice="runic">${escapeHtml(dialogue.player)}</span></div><div class="duel-voice character-voice"><b>${escapeHtml(activeCharacter.nickname)} · PERSONAL READ</b><span data-chatter-voice="${activeCharacter.id}">${escapeHtml(characterLine)}</span></div><div class="duel-voice rival-voice"><b>${escapeHtml(dialogue.rivalName)} · ${escapeHtml(dialogue.personality)}</b><span data-chatter-voice="rival">${escapeHtml(dialogue.rival)}</span></div><div class="duel-metrics">${metrics}</div></section>`;
}
function marketScenarioForSignal(signal) {
  return { kind: 'flash', loan: signal.loan, net: signal.net, check: signal.check, family: signal.family };
}
function drawRivalRunic(npc, time, bob = 0) {
  const rune = rivalFor(state.worldIndex, npc.id);
  const colors = ['#82f3ed', '#ffd577', '#d8a9ff', '#ff9fc0', '#a6ffc4', '#94c8ff', '#ffe5a1'];
  const color = colors[(state.worldIndex * 3 + npc.spawnIndex) % colors.length];
  const x = npc.x + 34 + Math.sin(time * 2 + npc.phase) * 3;
  const y = npc.y - 30 + bob + Math.sin(time * 3 + npc.phase) * 4;
  ctx.save(); ctx.globalAlpha = 0.9; ctx.shadowColor = color; ctx.shadowBlur = 10;
  ctx.fillStyle = 'rgba(31,39,83,.9)'; ctx.strokeStyle = color; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(rune.name.slice(0, 1), x, y + 0.5); ctx.restore();
}
const RANKS = ['Rug Rookie', 'Signal Scout', 'Shave Runner', 'Flash Inspector', 'Storm Survivor', 'Master Hunter'];
function rankIndex() {
  if (state.completedWorlds.length === 3 && state.flashInspected && state.deceptiveSignalSpotted && state.survivedPursuit) return 5;
  if (state.survivedPursuit) return 4;
  if (state.flashInspected) return 3;
  if (state.shavedOnce) return 2;
  if (state.points >= ENCOUNTER_REWARD) return 1;
  return 0;
}

// Three hostile Shadow Hunters patrol the Sky. One of each speed tier is assigned
// in a shuffled order, with a small random variation inside each balanced range.
const speedProfiles = [
  { label: 'SLOW', min: 48, max: 58 },
  { label: 'MEDIUM', min: 68, max: 78 },
  { label: 'FAST', min: 88, max: 98 },
];
for (let i = speedProfiles.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [speedProfiles[i], speedProfiles[j]] = [speedProfiles[j], speedProfiles[i]];
}
const HUNTERS = [
  { id: 'shade-1', x: 1115, y: 520, homeX: 1115, homeY: 520, island: 1, phase: 0.8 },
  { id: 'shade-2', x: 1585, y: 370, homeX: 1585, homeY: 370, island: 2, phase: 2.7 },
  { id: 'shade-3', x: 1605, y: 1350, homeX: 1605, homeY: 1350, island: 4, phase: 4.5 },
].map((hunter, index) => {
  const profile = speedProfiles[index];
  return {
    ...hunter,
    speedClass: profile.label,
    speed: profile.min + Math.random() * (profile.max - profile.min),
    patrolRadius: 62,
    detectRadius: 270,
    escapeRadius: 410,
    hp: 2,
    chasing: false,
    wasChased: false,
    stunnedUntil: 0,
    boltCooldown: 1.5 + Math.random() * 0.8,
    boltCharge: 0,
    boltTargetX: hunter.x,
    boltTargetY: hunter.y,
    captureReady: false,
    captured: false,
    personality: 'tracker',
    personalityLabel: 'TRACKER',
    navTimer: 0,
    navRoute: [],
    navIndex: 0,
    lastKnownX: hunter.x,
    lastKnownY: hunter.y,
    searchUntil: 0,
    defeated: false,
  };
});
function applyWorldLayout(index) {
  state.worldIndex = index;
  const layout = WORLD_LAYOUTS[index] || WORLD_LAYOUTS[0];
  ISLANDS = layout.islands;
  PATHS = layout.paths;
  OBSTACLES = layout.obstacles;
  AGUA_CURRENTS = layout.currents;
  NPCS.forEach((npc) => {
    if (npc.worldIndex !== undefined && npc.worldIndex !== index) return;
    const spawn = layout.npcSpawns[npc.spawnIndex];
    if (!spawn) return;
    npc.island = spawn.island;
    npc.x = npc.homeX = spawn.x;
    npc.y = npc.homeY = spawn.y;
  });
  HUNTERS.forEach((hunter, hunterIndex) => {
    const spawn = layout.hunterSpawns[hunterIndex];
    hunter.island = [1, 2, 4][hunterIndex];
    hunter.x = hunter.homeX = spawn.x;
    hunter.y = hunter.homeY = spawn.y;
    hunter.personality = ['tracker', 'ambusher', 'trickster', 'sprinter', 'guardian'][(state.worldIndex * 3 + hunterIndex) % 5];
    hunter.personalityLabel = hunter.personality.toUpperCase();
    hunter.captureReady = false;
    hunter.captured = false;
    hunter.lastKnownX = spawn.x; hunter.lastKnownY = spawn.y;
    hunter.searchUntil = 0; hunter.navTimer = 0; hunter.navRoute = []; hunter.navIndex = 0;
  });
  buildHunterNavigation();
  if (competitorAgents.length) positionCompetitors(index);
}
const pathRadius = () => currentTheme().key === 'base' ? 50 : currentTheme().key === 'agua' ? 58 : 67;
const solarShots = [];
const hunterBolts = [];
const combatEffects = [];
const moneyPopups = [];
const threadParticles = [];
const stormRain = Array.from({ length: 105 }, () => ({
  x: Math.random(), y: Math.random(), speed: 0.34 + Math.random() * 0.52, length: 8 + Math.random() * 13,
}));
let nextHunterWarning = 0;
let nextLightningAt = 5 + Math.random() * 4;
let lightningFlashUntil = 0;
let stormBolt = null;
function createStormBolt() {
  const points = [];
  let x = 0.16 + Math.random() * 0.68;
  let y = -0.04;
  points.push([x, y]);
  for (let i = 1; i <= 9; i++) {
    x += (Math.random() - 0.5) * 0.13;
    y = i / 9 * 0.74;
    points.push([Math.max(0.03, Math.min(0.97, x)), y]);
  }
  const branches = [];
  for (let i = 3; i < 8; i += 3) {
    const [bx, by] = points[i];
    branches.push([[bx, by], [Math.max(0.02, Math.min(0.98, bx + (Math.random() - 0.5) * 0.22)), by + 0.1 + Math.random() * 0.12], [Math.max(0.02, Math.min(0.98, bx + (Math.random() - 0.5) * 0.3)), by + 0.24 + Math.random() * 0.1]]);
  }
  return { points, branches };
}
function updateStorm(dt) {
  for (const drop of stormRain) {
    drop.y += drop.speed * dt;
    drop.x -= drop.speed * dt * 0.24;
    if (drop.y > 1.08) { drop.y = -0.08; drop.x = Math.random(); }
    if (drop.x < -0.08) drop.x = 1.08;
  }
  if (state.time >= nextLightningAt) {
    lightningFlashUntil = state.time + 0.3;
    stormBolt = createStormBolt();
    nextLightningAt = state.time + 5 + Math.random() * 5;
  }
}
function drawStormOverlay() {
  ctx.save();
  ctx.fillStyle = 'rgba(9, 20, 42, .09)';
  ctx.fillRect(0, 0, viewW, viewH);
  const flash = Math.max(0, (lightningFlashUntil - state.time) / 0.3);
  if (flash > 0) {
    ctx.fillStyle = `rgba(191, 222, 255, ${0.035 + flash * 0.19})`;
    ctx.fillRect(0, 0, viewW, viewH);
    if (stormBolt) {
      ctx.save();
      ctx.strokeStyle = '#e6fbff'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.shadowColor = '#b6f4ff'; ctx.shadowBlur = 20; ctx.globalAlpha = Math.min(1, flash * 1.7);
      for (const line of [stormBolt.points, ...stormBolt.branches]) {
        ctx.beginPath();
        line.forEach(([x, y], index) => index ? ctx.lineTo(x * viewW, y * viewH) : ctx.moveTo(x * viewW, y * viewH));
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.strokeStyle = state.worldIndex === 1 ? 'rgba(160, 244, 255, .22)' : 'rgba(210, 226, 255, .26)';
  ctx.lineWidth = 1.25; ctx.lineCap = 'round';
  for (const drop of stormRain) {
    const x = drop.x * viewW; const y = drop.y * viewH;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - drop.length * 0.24, y + drop.length); ctx.stroke();
  }
  ctx.restore();
}

function distance(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
function pointSegmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax; const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSq)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
function insideIsland(x, y, island, pad = 0) {
  const dx = Math.abs(x - island.x); const dy = Math.abs(y - island.y);
  const rx = island.rx + pad; const ry = island.ry + pad;
  if (currentTheme().key === 'base') return dx <= rx && dy <= ry;
  return (dx / rx) ** 2 + (dy / ry) ** 2 <= 1;
}
function onPath(x, y, pad = 0) {
  return PATHS.some((path) => pointSegmentDistance(x, y, ...path.a, ...path.b) <= pathRadius() + pad);
}
function walkable(x, y, radius = 0) {
  const land = ISLANDS.some((island) => insideIsland(x, y, island, -radius)) || onPath(x, y, -radius);
  if (!land) return false;
  return !OBSTACLES.some((rock) => distance(x, y, rock.x, rock.y) < rock.r + radius);
}
function buildHunterNavigation() {
  const step = 48; const origin = 24;
  const columns = Math.floor((WORLD.w - origin) / step) + 1;
  const rows = Math.floor((WORLD.h - origin) / step) + 1;
  const grid = new Int32Array(columns * rows); grid.fill(-1);
  const nodes = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = origin + column * step; const y = origin + row * step;
      if (!walkable(x, y, 16)) continue;
      const id = nodes.length;
      grid[row * columns + column] = id;
      nodes.push({ x, y, column, row, edges: [] });
    }
  }
  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  for (let id = 0; id < nodes.length; id++) {
    const node = nodes[id];
    for (const [dc, dr] of directions) {
      const column = node.column + dc; const row = node.row + dr;
      if (column < 0 || row < 0 || column >= columns || row >= rows) continue;
      const neighbor = grid[row * columns + column];
      if (neighbor < 0) continue;
      const other = nodes[neighbor]; const span = Math.hypot(other.x - node.x, other.y - node.y);
      let clear = true;
      for (let distanceAlong = 12; distanceAlong < span; distanceAlong += 12) {
        const t = distanceAlong / span;
        if (!walkable(node.x + (other.x - node.x) * t, node.y + (other.y - node.y) * t, 14)) { clear = false; break; }
      }
      if (clear) node.edges.push(neighbor);
    }
  }
  hunterNavigation = { step, origin, columns, rows, grid, nodes };
}
function nearestNavNode(x, y) {
  if (!hunterNavigation?.nodes.length) return -1;
  const nav = hunterNavigation;
  const column = Math.max(0, Math.min(nav.columns - 1, Math.round((x - nav.origin) / nav.step)));
  const row = Math.max(0, Math.min(nav.rows - 1, Math.round((y - nav.origin) / nav.step)));
  let best = -1; let bestDistance = Infinity;
  for (let radius = 0; radius <= 5 && best < 0; radius++) {
    for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
      const cx = column + dx; const cy = row + dy;
      if (cx < 0 || cy < 0 || cx >= nav.columns || cy >= nav.rows) continue;
      const id = nav.grid[cy * nav.columns + cx];
      if (id < 0) continue;
      const candidateDistance = distance(x, y, nav.nodes[id].x, nav.nodes[id].y);
      if (candidateDistance < bestDistance) { best = id; bestDistance = candidateDistance; }
    }
  }
  if (best < 0) {
    for (let id = 0; id < nav.nodes.length; id++) {
      const candidateDistance = distance(x, y, nav.nodes[id].x, nav.nodes[id].y);
      if (candidateDistance < bestDistance) { best = id; bestDistance = candidateDistance; }
    }
  }
  return best;
}
function findHunterRoute(fromX, fromY, toX, toY) {
  const nav = hunterNavigation;
  if (!nav?.nodes.length) return [];
  const start = nearestNavNode(fromX, fromY); const goal = nearestNavNode(toX, toY);
  if (start < 0 || goal < 0 || start === goal) return [];
  const parent = new Int32Array(nav.nodes.length); parent.fill(-2); parent[start] = -1;
  const queue = new Int32Array(nav.nodes.length); let head = 0; let tail = 0; queue[tail++] = start;
  while (head < tail && parent[goal] === -2) {
    const current = queue[head++];
    for (const next of nav.nodes[current].edges) {
      if (parent[next] !== -2) continue;
      parent[next] = current; queue[tail++] = next;
      if (next === goal) break;
    }
  }
  if (parent[goal] === -2) return [];
  const path = [];
  for (let node = goal; node !== start && node >= 0; node = parent[node]) path.push(nav.nodes[node]);
  return path.reverse().map(({ x, y }) => ({ x, y }));
}
const INTERACTION_RANGE = 136;
function nearestNpc() {
  let found = null; let nearest = INTERACTION_RANGE;
  for (const npc of activeNpcs()) {
    const d = distance(state.player.x, state.player.y, npc.x, npc.y);
    if (d < nearest) { nearest = d; found = npc; }
  }
  return found;
}
function interactionNpc() {
  const target = nextEncounterNpc();
  if (target && distance(state.player.x, state.player.y, target.x, target.y) < INTERACTION_RANGE) return target;
  return nearestNpc();
}
function interactionTarget() {
  const npc = interactionNpc();
  const competitor = nearestCompetitor();
  if (competitor && (!npc || distance(state.player.x, state.player.y, competitor.x, competitor.y) < distance(state.player.x, state.player.y, npc.x, npc.y))) {
    return { kind: 'competitor', entity: competitor };
  }
  return npc ? { kind: 'npc', entity: npc } : null;
}
function interactWithNearby() {
  const target = interactionTarget();
  if (!target) return;
  if (target.kind === 'competitor') openCompetitorDialogue(target.entity);
  else openDialogue(target.entity);
}

// ---------- UI ----------
const hud = document.createElement('section'); hud.id = 'hud'; hud.className = 'panel'; hud.hidden = true; container.appendChild(hud);
const hudControls = document.createElement('div'); hudControls.id = 'hud-controls'; container.appendChild(hudControls);
const worldInfoButton = document.createElement('button'); worldInfoButton.id = 'world-info-button'; worldInfoButton.className = 'panel quick-button'; worldInfoButton.type = 'button'; worldInfoButton.textContent = '🛡'; worldInfoButton.setAttribute('aria-label', 'Hunter and kingdom information'); worldInfoButton.setAttribute('aria-expanded', 'false'); hudControls.appendChild(worldInfoButton);
const bagButton = document.createElement('button'); bagButton.id = 'bag-button'; bagButton.className = 'panel quick-button'; bagButton.type = 'button'; bagButton.textContent = '💰'; bagButton.setAttribute('aria-label', 'Simulated bag and money details'); bagButton.setAttribute('aria-expanded', 'false'); hudControls.appendChild(bagButton);
const signalButton = document.createElement('button'); signalButton.id = 'signal-button'; signalButton.className = 'panel quick-button'; signalButton.type = 'button'; signalButton.textContent = '🧪'; signalButton.setAttribute('aria-label', 'Open the Flash Signal Lab'); hudControls.appendChild(signalButton);
const missionHud = document.createElement('section'); missionHud.id = 'mission-hud'; missionHud.className = 'panel'; missionHud.setAttribute('aria-label', 'Simulated money and first mission progress'); container.appendChild(missionHud);
let activeHudPanel = null;
const companion = document.createElement('section'); companion.id = 'runic'; companion.className = 'panel';
const companionRune = document.createElement('span'); companionRune.className = 'rune'; companionRune.textContent = 'ᚱ';
const companionCopy = document.createElement('span'); companionCopy.className = 'runic-copy';
const companionLabel = document.createElement('b'); companionLabel.textContent = 'Runic';
const companionMessage = document.createElement('span');
companionCopy.append(companionLabel, document.createTextNode(' · '), companionMessage);
companion.append(companionRune, companionCopy); container.appendChild(companion);
const mute = document.createElement('button'); mute.id = 'mute'; mute.className = 'panel quick-button'; mute.type = 'button'; mute.textContent = '🔊'; mute.setAttribute('aria-label', 'Toggle sound'); container.appendChild(mute);
const musicButton = document.createElement('button'); musicButton.id = 'music-button'; musicButton.className = 'panel quick-button'; musicButton.type = 'button'; musicButton.textContent = '♫'; musicButton.setAttribute('aria-label', 'Choose soundtrack'); container.appendChild(musicButton);
const rankButton = document.createElement('button'); rankButton.id = 'rank-button'; rankButton.className = 'panel quick-button'; rankButton.type = 'button'; rankButton.textContent = '🏆'; rankButton.setAttribute('aria-label', 'Mission ranks and progress'); container.appendChild(rankButton);
const restartButton = document.createElement('button'); restartButton.id = 'restart-button'; restartButton.className = 'panel quick-button'; restartButton.type = 'button'; restartButton.textContent = '↻'; restartButton.setAttribute('aria-label', 'Restart adventure'); restartButton.title = 'Restart adventure'; restartButton.hidden = true; container.appendChild(restartButton);
const fireButton = document.createElement('button'); fireButton.id = 'fire-control'; fireButton.className = 'panel'; fireButton.type = 'button'; fireButton.innerHTML = '<span>☀</span> FIRE'; fireButton.setAttribute('aria-label', 'Fire Solar Gun'); container.appendChild(fireButton);
const captureButton = document.createElement('button'); captureButton.id = 'capture-control'; captureButton.className = 'panel'; captureButton.type = 'button'; captureButton.textContent = 'ᚱ CAPTURE'; captureButton.setAttribute('aria-label', 'Use RUNIC ability to capture a weakened Shadow Hunter'); captureButton.hidden = true; container.appendChild(captureButton);
const interactionPrompt = document.createElement('button'); interactionPrompt.id = 'prompt'; interactionPrompt.className = 'panel'; interactionPrompt.type = 'button'; interactionPrompt.hidden = true; container.appendChild(interactionPrompt);
const waypoint = document.createElement('section'); waypoint.id = 'waypoint'; waypoint.className = 'panel'; waypoint.setAttribute('aria-label', 'Direction to next available local encounter'); container.appendChild(waypoint);
const modal = document.createElement('section'); modal.id = 'modal'; modal.className = 'panel'; modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); container.appendChild(modal);
const titleScreen = document.createElement('section');
titleScreen.id = 'title-screen';
titleScreen.className = 'game-cover';
titleScreen.setAttribute('aria-label', 'Hunters: Raven Rug AGUA Three title screen');
titleScreen.innerHTML = `<div class="cover-glints" aria-hidden="true"></div><div class="cover-content"><div class="cover-kicker">AUTONOMOUS PILOTS · GUEST EDITION</div><h1>HUNTERS: RAVEN RUG<br>AGUA THREE</h1><div class="cover-subtitle">SOLANA SKY · ARBITRUM AGUA · BASE TERRAIN</div><div class="cover-tagline">THE STORM LOOM</div><div class="cover-menu"><button class="cover-button" id="game-manual-button">📖 GAME MANUAL · READ BEFORE YOU FLY</button><button class="cover-button primary" id="new-adventure">PLAY AS GUEST</button><button class="cover-button" id="continue-adventure">CONTINUE</button><button class="cover-button" id="river-city-marketplace">🛍 RIVER CITY MARKETPLACE</button><button class="cover-button" id="watch-rival-run">WATCH A RIVAL RUN</button><button class="cover-button" id="title-character">CHARACTER SELECT</button><button class="cover-button subtle" id="title-settings">MUSIC / SETTINGS</button><nav class="legal-links" aria-label="Legal information"><a href="https://github.com/safeharbormediagroup/Raven-Rug-Agua-3-Privacy-Policy-" target="_blank" rel="noopener noreferrer">Privacy Policy</a><a href="https://github.com/safeharbormediagroup/Raven-Rug-Agua-3---Terms-of-Service-" target="_blank" rel="noopener noreferrer">Terms of Service</a></nav></div><div class="cover-footnote">A fictional adventure · Every money amount is simulated</div></div><div class="cover-seal" aria-hidden="true">ᚱ</div>`;
container.appendChild(titleScreen);
const rivalRunHud = document.createElement('section');
rivalRunHud.id = 'rival-run-hud';
rivalRunHud.className = 'panel';
rivalRunHud.hidden = true;
rivalRunHud.setAttribute('aria-label', 'Rival replay and score challenge controls');
container.appendChild(rivalRunHud);
const storyScreen = document.createElement('section');
storyScreen.id = 'story-screen';
storyScreen.className = 'game-cover story-cover';
storyScreen.setAttribute('aria-label', 'The Storm Loom story');
container.appendChild(storyScreen);
// A short launch bridge after the existing story (including Skip Intro).
// This is an interface only: the simulated $100 bag and trading rules are untouched.
const bagLoadingScreen = document.createElement('section');
bagLoadingScreen.id = 'bag-loading-screen';
bagLoadingScreen.className = 'game-cover bag-loading-cover';
bagLoadingScreen.setAttribute('aria-label', 'Preparing your bag');
bagLoadingScreen.style.display = 'none';
bagLoadingScreen.innerHTML = `<div class="bag-loading-card"><div class="bag-loading-flowers" aria-hidden="true">✿ &nbsp; ✦ &nbsp; ✿</div><div class="cover-kicker">RAVEN RUG · SOLANA SKY</div><h2>PREPARING YOUR BAG</h2><div class="bag-loading-number" id="bag-loading-count" aria-live="off">10</div><p class="bag-loading-status" id="bag-loading-status" aria-live="polite">Loading your world…</p><button class="cover-button primary" id="bag-loading-retry" type="button" hidden>RETRY LOADING</button><div class="bag-loading-note">SIMULATED STARTING BAG · $100</div></div>`;
container.appendChild(bagLoadingScreen);

let storySceneIndex = 0;
let outroSceneIndex = 0;
let rivalReplay = null;
let rivalChallenge = null;
let userLookBeforeReplay = null;
let titleFlow = false;
let rugEntryNewRun = false;
let lastSaveAt = 0;
const SAVE_KEY = 'hunters-raven-rug-agua3-guest-save-v1';
const CHATTER_PREFS_KEY = 'hunters-raven-rug-agua3-chatter-v1';
function saveChatterPreferences() {
  try { localStorage.setItem(CHATTER_PREFS_KEY, JSON.stringify({ muted: chatterMuted, volume: chatterVolume })); } catch (_) { /* Audio preferences remain session-local if storage is unavailable. */ }
}
try {
  const chatterPreferences = JSON.parse(localStorage.getItem(CHATTER_PREFS_KEY) || 'null');
  if (typeof chatterPreferences?.muted === 'boolean') chatterMuted = chatterPreferences.muted;
  if (Number.isFinite(Number(chatterPreferences?.volume))) chatterVolume = Math.max(0, Math.min(0.7, Number(chatterPreferences.volume)));
} catch (_) { /* Audio preferences are optional. */ }
mute.addEventListener('click', () => setMuted(!muted));
captureButton.addEventListener('click', attemptGhostCapture);
musicButton.addEventListener('click', openMusicSettings);
rankButton.addEventListener('click', openMissionBoard);
restartButton.addEventListener('click', openRestartConfirmation);
worldInfoButton.addEventListener('click', () => {
  activeHudPanel = activeHudPanel === 'world' ? null : 'world';
  updateHud();
});
bagButton.addEventListener('click', () => {
  activeHudPanel = activeHudPanel === 'bag' ? null : 'bag';
  updateHud();
});
signalButton.addEventListener('click', () => openSignalLab());
hud.addEventListener('click', (event) => {
  if (event.target.closest('[data-show-ghosts]')) { activeHudPanel = 'ghosts'; updateHud(); }
  if (event.target.closest('[data-back-world]')) { activeHudPanel = 'world'; updateHud(); }
  if (event.target.closest('[data-open-competitors]')) openCompetitorBoard();
  if (event.target.closest('[data-open-temple]')) openTradingTemple();
  const waterButton = event.target.closest('[data-share-water]');
  if (waterButton) {
    const ghost = state.capturedGhosts.find((entry) => entry.key === waterButton.dataset.shareWater);
    if (ghost) { ghost.waterShared = true; saveGame(); updateHud(); }
  }
});
const modalChatterObserver = new MutationObserver(() => {
  if (getComputedStyle(modal).display === 'none') { characterChatter.stop(); return; }
  const lines = [...modal.querySelectorAll('[data-chatter-voice]')].map((element) => ({
    text: element.textContent.trim(),
    voiceKey: element.dataset.chatterVoice,
  }));
  characterChatter.playLines(lines);
});
modalChatterObserver.observe(modal, { childList: true, characterData: true, subtree: true });
// Record game prompts and clicked answers, including optional encounters that do not
// yet have detailed financial hooks. Never log input values or personal contact fields.
modal.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || !modal.contains(button)) return;
  if (button.closest('form') || /^(back|close|cancel|skip|return|retry|download)/i.test((button.textContent || '').trim())) return;
  const heading = modal.querySelector('h2')?.textContent?.trim().slice(0, 300) || '';
  const problem = modal.querySelector('.scenario-card, .result-card, p')?.textContent?.trim().slice(0, 1300) || '';
  if (!heading && !problem) return;
  const choice = (button.textContent || '').trim().slice(0, 160);
  const before = totalEquity();
  const world = currentTheme().name;
  const characterId = state.characterId;
  const scenarioId = button.id || 'modal-choice';
  setTimeout(() => recordDecision({ type: 'question-answer', choice, scenarioId, world, characterId,
    before, after: totalEquity(), cash: state.cash, inventory: state.ownedInventory,
    realizedPL: state.realizedPL, unrealizedPL: state.unrealizedPL, points: state.points,
    details: { question: heading, scenario: problem } }), 0);
}, true);

function announcementVoice(text) {
  const prefix = String(text).split(/[:\n]/, 1)[0].trim().toLowerCase();
  return CHARACTERS.find((item) => prefix === item.nickname.toLowerCase() || prefix === item.name.toLowerCase())?.id || 'runic';
}
function say(text, seconds = 6) {
  state.message = text;
  state.messageUntil = state.time + seconds;
  characterChatter.playText(text, announcementVoice(text));
}
function logPlayerDecision(type, choice, scenarioId, before, details = {}) {
  recordDecision({ type, choice, scenarioId,
    world: currentTheme().name, characterId: state.characterId,
    before, after: totalEquity(), cash: state.cash,
    inventory: state.ownedInventory, realizedPL: state.realizedPL,
    unrealizedPL: state.unrealizedPL, points: state.points, details });
}
function hasSavedGame() {
  try { return Boolean(localStorage.getItem(SAVE_KEY)); } catch (_) { return false; }
}
function saveGame() {
  if (!state.started || rivalReplay?.active || rivalChallenge) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      version: 1,
      state,
      npcPositions: NPCS.map(({ x, y }) => ({ x, y })),
      hunters: HUNTERS.map(({ x, y, hp, speed, speedClass, chasing, wasChased, defeated, captureReady, captured, stunnedUntil, boltCooldown }) => ({ x, y, hp, speed, speedClass, chasing, wasChased, defeated, captureReady, captured, stunnedUntil, boltCooldown })),
      musicStyle, musicVolume, muted,
    }));
    lastSaveAt = state.time;
    updateContinueButton();
  } catch (_) {
    lastSaveAt = state.time;
    /* Private browsing/storage limits must never block play. */
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && state.started) saveGame();
});
window.addEventListener('pagehide', () => { if (state.started) saveGame(); });
function updateContinueButton() {
  const button = titleScreen.querySelector('#continue-adventure');
  if (!button) return;
  button.disabled = !hasSavedGame();
  button.setAttribute('aria-label', button.disabled ? 'Continue unavailable until an adventure is saved' : 'Continue saved adventure');
}
function resetCampaign({ preserveSave = false } = {}) {
  if (!preserveSave) startNewJournalRun();
  Object.assign(state, {
    worldIndex: 0, completedWorlds: [], encounterOrder: createEncounterOrder(), marketAssignments: createMarketAssignments(), outroSeen: false, hunterLatteInterest: null, hunterLatteContactMethod: 'none', player: { x: 430, y: 520, direction: 0, aimAngle: -Math.PI / 2 },
    shields: 3, invulnerableUntil: 0, fireCooldown: 0, huntersDefeated: 0, capturedGhosts: [], characterId: CHARACTER_BY_ID[state.characterId] ? state.characterId : 'lil-reup',
    waterBag: true, competitorBags: Object.fromEntries(COMPETITOR_ROSTER.map((profile) => [profile.id, STARTING_BAG])), templeUnlocked: false, templeCelebrated: false,
    bag: 100, cash: 100, holdings: [], realizedPL: 0,
    unrealizedPL: 0, flashRewards: 0, ownedInventory: 0, recovered: 100, exposure: 0, points: 0, dopeRound: 0,
    completedSignalCards: [], completedInventoryTrials: [], completedFantasyChallenges: [], goalCelebrated: false,
    encounterDone: false, completedEncounters: [], shavedOnce: false, flashInspected: false, ladyFlashResolved: false, deceptiveSignalSpotted: false,
    survivedPursuit: false, chosen: '', portalReached: false, started: false, introSeen: false, paused: true, time: 0,
    rugThreads: 0, message: 'A new adventure begins.', messageUntil: 5,
  });
  initializeCompetitors(true);
  applyWorldLayout(0);
  const firstSpawn = currentLayout().spawn;
  state.player.x = firstSpawn.x; state.player.y = firstSpawn.y;
  for (const hunter of HUNTERS) {
    hunter.hp = 2;
    hunter.chasing = false; hunter.wasChased = false; hunter.stunnedUntil = 0; hunter.defeated = false;
    hunter.boltCooldown = 2 + Math.random(); hunter.boltCharge = 0;
  }
  solarShots.length = 0; hunterBolts.length = 0; combatEffects.length = 0; moneyPopups.length = 0; threadParticles.length = 0;
  updateLedger();
  if (!preserveSave) {
    try { localStorage.removeItem(SAVE_KEY); } catch (_) { /* Storage is optional. */ }
  }
  updateContinueButton();
}
function openRestartConfirmation() {
  if (!state.started) return;
  state.paused = true;
  modal.innerHTML = `<div class="modal-kicker">START OVER · CONFIRM</div><h2>Restart this adventure?</h2><p>Your current campaign progress and saved game in this browser will be erased. Your rider appearance and marketplace wishlist will stay.</p><div class="choice-row"><button class="action" id="restart-confirm">Restart adventure</button><button class="action secondary-action" id="restart-cancel">Keep playing</button></div>`;
  modal.style.display = 'block';
  modal.querySelector('#restart-confirm').addEventListener('click', () => {
    resetCampaign();
    activeHudPanel = null;
    titleFlow = 'new';
    titleScreen.style.display = 'none';
    storyScreen.style.display = 'none';
    hideModal();
    openCharacterSelect('new');
  });
  modal.querySelector('#restart-cancel').addEventListener('click', closeModal);
}
function continueGame() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (_) { saved = null; }
  if (!saved?.state?.player || saved.version !== 1) {
    try { localStorage.removeItem(SAVE_KEY); } catch (_) { /* Storage is optional. */ }
    updateContinueButton();
    return;
  }
  Object.assign(state, saved.state);
  state.completedWorlds = Array.isArray(state.completedWorlds) ? state.completedWorlds : [];
  state.encounterOrder = normalizeEncounterOrder(state.encounterOrder);
  state.marketAssignments = normalizeMarketAssignments(state.marketAssignments);
  state.outroSeen = Boolean(state.outroSeen);
  state.completedEncounters = Array.isArray(state.completedEncounters) ? state.completedEncounters : [];
  state.completedSignalCards = Array.isArray(state.completedSignalCards) ? state.completedSignalCards : [];
  state.completedInventoryTrials = Array.isArray(state.completedInventoryTrials) ? state.completedInventoryTrials : [];
  state.completedFantasyChallenges = Array.isArray(state.completedFantasyChallenges) ? state.completedFantasyChallenges : [];
  state.capturedGhosts = Array.isArray(state.capturedGhosts) ? state.capturedGhosts : [];
  state.characterId = CHARACTER_BY_ID[state.characterId] ? state.characterId : 'lil-reup';
  state.capturedGhosts = state.capturedGhosts.map((ghost) => {
    const caughtBy = CHARACTER_BY_ID[ghost.caughtBy] ? ghost.caughtBy : state.characterId;
    return { ...ghost, caughtBy, trashTalk: ghost.trashTalk || pickLine(characterFor(caughtBy).voice.hunter) };
  });
  state.waterBag = state.waterBag !== false;
  state.competitorBags = state.competitorBags && typeof state.competitorBags === 'object' ? state.competitorBags : {};
  for (const profile of COMPETITOR_ROSTER) state.competitorBags[profile.id] = Math.max(STARTING_BAG, Number(state.competitorBags[profile.id]) || STARTING_BAG);
  state.templeUnlocked = Boolean(state.templeUnlocked);
  state.templeCelebrated = Boolean(state.templeCelebrated);
  state.holdings = Array.isArray(state.holdings) ? state.holdings : [];
  state.ladyFlashResolved = Boolean(state.ladyFlashResolved);
  state.paused = false;
  state.started = true;
  state.worldIndex = Math.max(0, Math.min(WORLD_THEMES.length - 1, Number(state.worldIndex) || 0));
  applyWorldLayout(state.worldIndex);
  initializeCompetitors(false);
  state.portalReached = false;
  NPCS.forEach((npc, index) => {
    const pos = saved.npcPositions?.[index];
    npc.x = Number.isFinite(pos?.x) ? pos.x : npc.homeX;
    npc.y = Number.isFinite(pos?.y) ? pos.y : npc.homeY;
  });
  HUNTERS.forEach((hunter, index) => {
    const snapshot = saved.hunters?.[index];
    if (!snapshot) return;
    Object.assign(hunter, snapshot);
    hunter.stunnedUntil = Number.isFinite(snapshot.stunnedUntil) ? snapshot.stunnedUntil : 0;
    hunter.captureReady = Boolean(snapshot.captureReady);
    hunter.captured = Boolean(snapshot.captured);
    hunter.boltCharge = 0;
    hunter.boltCooldown = Number.isFinite(snapshot.boltCooldown) ? snapshot.boltCooldown : 1.5;
  });
  hunterBolts.length = 0;
  if (MUSIC_STYLES[saved.musicStyle]) musicStyle = saved.musicStyle;
  musicVolume = Math.max(0, Math.min(0.7, Number(saved.musicVolume) || 0));
  setMuted(Boolean(saved.muted));
  updateLedger();
  titleScreen.style.display = 'none'; storyScreen.style.display = 'none'; hideModal();
  state.paused = false;
  setMusicScene('explore');
  unlockAudio();
  say(`Welcome back to ${currentTheme().name}. Your saved bag and mission progress are restored.`, 6);
  updateHud();
  refreshCanvasAfterGameEntry();
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
function showFinalResults() {
  const completed = activeNpcs().filter(npc => encounterCompleted(npc)).length;
  state.paused = true;
  storyScreen.style.display = 'none';
  updateLedger();
  const challenge = rivalChallenge;
  const beatRival = challenge && totalEquity() > challenge.score;
  const passLine = challenge && totalEquity() >= 130;
  const challengeCard = challenge
    ? `<div class="scenario-card"><b>RIVAL RACE · ${escapeHtml(challenge.name)}</b><br>Rival's simulated finish: ${money(challenge.score)}<br>Your simulated finish: ${money(totalEquity())}<br>Pass line: ${passLine ? 'CLEARED' : 'NOT CLEARED'} at $130 · Rival: ${beatRival ? 'BEATEN' : 'NOT BEATEN'}<br><span class="sim-note">A $160 simulated bag is an optional stretch mark. These are fictional game scores, not real-world earnings or forecasts.</span></div>`
    : '';
  const resultTitle = challenge
    ? beatRival ? 'Rival beaten!' : passLine ? 'Pass line cleared!' : 'Race complete'
    : state.bag >= JOURNEY_TARGET ? 'The $132 Base goal is yours!' : 'Your Base chapter results';
  const returnLabel = challenge ? 'Finish rival race' : 'Return to Solana Sky';
  modal.innerHTML = `<div class="modal-kicker">RIVER CITY MARKETPLACE · FINAL RESULTS</div><h2>${resultTitle}</h2><p data-chatter-voice="narrator">You’ve completed the Great Rug Grid adventure. You’re invited to revisit your recap and carry the practice lessons into whatever comes next.</p>${challengeCard}<div class="result-card outcome-card"><b>START:</b> ${money(STARTING_BAG)} simulated equity<br><b>FINISH:</b> ${money(totalEquity())}<br><b>SIMULATED CHANGE:</b> ${money(totalEquity() - STARTING_BAG)}<br><b>CASH:</b> ${money(state.cash)} · <b>OWNED:</b> ${money(state.ownedInventory)}<br><b>REALIZED / UNREALIZED P/L:</b> ${money(state.realizedPL)} / ${money(state.unrealizedPL)}<br><b>LOCAL CHAPTER ENCOUNTERS:</b> ${completed}/${activeNpcs().length}<br><b>VIRTUAL POINTS:</b> ${state.points}</div><div class="scenario-card"><b>How this connects to real-world learning</b><br>Position sizing, costs, liquidity, and execution assumptions all matter. A held position is not the same as realized cash, and borrowed principal is never profit. Game results are fictional practice—not investment advice, a real trade, or a profit promise.</div><p class="sim-note">What would you like to save toward in River City? Your game score is fictional; your wishlist is private to this browser.</p><div class="choice-row"><button class="action" id="results-marketplace">VISIT RIVER CITY MARKETPLACE</button><button class="action secondary-action" id="journal-export">Download my practice decisions (JSON)</button><button class="action secondary-action" id="return-to-sky">${returnLabel}</button></div>`;
  modal.style.display = 'block';
  modal.querySelector('#journal-export')?.addEventListener('click', exportJournal);
  modal.querySelector('#results-marketplace').addEventListener('click', () => marketplace.open());
  modal.querySelector('#return-to-sky').addEventListener('click', () => {
    if (rivalChallenge) endRivalChallenge();
    else travelToWorld(0);
  });
}
const STORY_SCENES = [
  { title: 'SCENE 1 · THE GREAT RUG GRID', speaker: 'NARRATOR', text: 'Long before the first Hunter learned to fly, three kingdoms were woven together by a force called the Great Rug Grid.' },
  { title: 'SCENE 2 · THE STORM', speaker: 'NARRATOR', text: 'The storm is full of bold promises and uncertain prices. Some creatures teach by sharing their numbers; others test whether you will ask better questions.' },
  { title: 'SCENE 3 · THE RAVEN RUG', speaker: 'RUNIC', text: 'AUTONOMOUS PILOTS, welcome to the Grid! Your $100 practice bag is on the clock. Pick your play, ride the rug, and let RUNIC talk that talk.' },
  { title: 'SCENE 4 · THREE KINGDOMS, MANY CHOICES', speaker: 'RUNIC', text: 'Meet seven locals in each kingdom: some teach regular buy, hold, and sell decisions, while only lightning-marked personalities explain flash-loan math. Reach $132 simulated equity by the Base gate.' },
  { title: 'SCENE 5 · ENTER SOLANA SKY', speaker: 'CHAPTER ONE', text: 'Lady Solara ⚡ and Spark ⚡ teach repayment math; Mira, Wolfe, Aurelia, Cobalt, and Nori bring ordinary inventory-trading personalities to the clouds.' },
  { title: 'SCENE 6 · ARBITRUM AGUA', speaker: 'CHAPTER TWO', text: 'Pearl watches calmly and Kelp maps the exits. The reef locals practice regular market choices alongside the lightning-marked flash-loan lessons.' },
  { title: 'SCENE 7 · BASE TERRAIN', speaker: 'CHAPTER THREE', text: 'Cinder counts every fee. Vex insists that patience is a decision too. Bring what you learned to the final $132 goal.' },
  { title: 'SCENE 8 · THE FINAL LESSON', speaker: 'RUNIC', text: 'At the end of this journey, review your simulated result and the real-world habits behind it. Your recap stays yours to save, review, and share if you choose.' },
];
function renderStoryScene() {
  const scene = STORY_SCENES[storySceneIndex];
  const activeCharacter = characterFor();
  const lastScene = storySceneIndex === STORY_SCENES.length - 1;
  const characterIntro = storySceneIndex === 2;
  const rider = state.look.animal === 'Fox' ? '🦊' : state.look.animal === 'Bear' ? '🐻' : '🐰';
  const sceneText = characterIntro ? activeCharacter.intro : storySceneIndex === 3
    ? 'Four racers, seven rivals, and their stubborn little ghosts are all chasing the same $160 simulated Trading Temple goal. The existing $132 Base gate still opens the three-kingdom route; character choice never changes the shared market math.'
    : scene.text;
  const speaker = characterIntro ? activeCharacter.nickname : scene.speaker;
  const portrait = characterIntro ? `<img class="story-portrait" src="${activeCharacter.portrait}" alt="${activeCharacter.name}" style="--character-glow:${activeCharacter.colors.glow}">` : '';
  storyScreen.innerHTML = `<div class="story-atmosphere scene-${storySceneIndex + 1}" aria-hidden="true"><span class="story-orbit orbit-a"></span><span class="story-orbit orbit-b"></span><span class="story-rider">${rider}<small>ᚱ</small></span></div><div class="story-card"><div class="cover-kicker">THE STORM LOOM · ${String(storySceneIndex + 1).padStart(2, '0')} / ${String(STORY_SCENES.length).padStart(2, '0')}</div><div class="story-scene-title">${characterIntro ? `${activeCharacter.nickname} · ORIGIN STORY` : scene.title}</div>${lastScene ? '<div class="chapter-badge">SKY → AGUA → BASE · $132 BASE GATE · $160 TEMPLE GOAL</div>' : ''}${portrait}<div class="story-speaker">${speaker}${characterIntro ? ` · ${activeCharacter.motivation}` : ''}</div><p class="story-dialogue">“${sceneText}”</p>${lastScene ? '<div class="story-goal"><span>STARTING SIMULATED BAG <b>$100.00</b></span><span>BASE GATE <b>$132.00</b></span><span>TRADING TEMPLE <b>$160.00</b></span></div>' : ''}<div class="story-controls"><button class="cover-button primary" id="story-next">${lastScene ? 'ENTER SOLANA SKY' : 'CONTINUE THE STORY'}</button><button class="cover-button subtle" id="story-skip">SKIP INTRO</button></div><div class="story-progress">${STORY_SCENES.map((_, index) => `<i class="${index <= storySceneIndex ? 'lit' : ''}"></i>`).join('')}</div></div>`;
  storyScreen.style.display = 'grid';
  const storyVoice = characterIntro ? activeCharacter.id : scene.speaker.toLowerCase().startsWith('runic') ? 'runic' : 'narrator';
  characterChatter.playText(sceneText, storyVoice);
  storyScreen.querySelector('#story-next').addEventListener('click', () => {
    if (storySceneIndex < STORY_SCENES.length - 1) { storySceneIndex += 1; renderStoryScene(); }
    else enterSolanaSky();
  });
  storyScreen.querySelector('#story-skip').addEventListener('click', enterSolanaSky);
}
function beginStory() {
  storySceneIndex = 0;
  titleScreen.style.display = 'none';
  hideModal();
  state.paused = true;
  setMusicScene('story');
  unlockAudio();
  renderStoryScene();
}
const OUTRO_SCENES = [
  { title: 'EPILOGUE 1 · THE LAST PORTAL', speaker: 'NARRATOR', text: 'When the final portal opened, the Great Rug Grid answered with a golden thread. The Raven Rug had crossed Solana Sky, Arbitrum Agua, and Base Terrain—and the three kingdoms now formed one bright pattern.' },
  { title: 'EPILOGUE 2 · WHAT THE STORM TAUGHT', speaker: 'RUNIC', text: 'Rookie, the Hunters tested your nerve, but the harder challenge was deciding what to trust. You checked the costs, questioned bold promises, and remembered that borrowed principal is never profit. These were practice choices, not real trades or promises.' },
  { title: 'EPILOGUE 3 · THE WEAVE CONTINUES', speaker: 'NARRATOR', text: 'The Raven Rug turns toward the open sky again. Markets remain uncertain, but curiosity, careful questions, and a measured plan can travel with you. The journey ends here; the next thread is yours to weave.' },
  {
    title: 'RIVER CITY MARKETPLACE', speaker: 'RUNIC · TO THE ROOKIE',
    text: () => {
      const finishBag = totalEquity();
      const bagLine = finishBag > STARTING_BAG
        ? `You turned the simulated ${money(STARTING_BAG)} into ${money(finishBag)} in-game. Bigger pretend bag—respect!`
        : `Your simulated ${money(STARTING_BAG)} bag finished at ${money(finishBag)}. Respect for staying in the ride through every swing.`;
      return `AYOOOO, AUTONOMOUS PILOT! 😂🔥 Three kingdoms crossed. ${bagLine}

Now what would you want to save toward? A fresh cut, something for the house, a plate from the neighborhood, or a gift for somebody?

River City Marketplace is waiting. Meet the neighborhood merchants and make your own wishlist. Your practice bag is fictional, and no real money moves in River City.`;
    },
  },
];
function finishOutroStory() {
  characterChatter.stop();
  state.outroSeen = true;
  saveGame();
  showFinalResults();
}
function renderOutroScene() {
  const scene = OUTRO_SCENES[outroSceneIndex];
  const lastScene = outroSceneIndex === OUTRO_SCENES.length - 1;
  const sceneText = typeof scene.text === 'function' ? scene.text() : scene.text;
  const rider = state.look.animal === 'Fox' ? '🦊' : state.look.animal === 'Bear' ? '🐻' : '🐰';
  const endingClass = lastScene ? ' ending-dialogue' : '';
  const skipButton = lastScene ? '' : '<button class="cover-button subtle" id="outro-skip">SKIP TO FINAL TRANSMISSION</button>';
  storyScreen.innerHTML = `<div class="story-atmosphere outro-scene-${outroSceneIndex + 1}" aria-hidden="true"><span class="story-orbit orbit-a"></span><span class="story-orbit orbit-b"></span><span class="story-rider">${rider}<small>ᚱ</small></span></div><div class="story-card"><div class="cover-kicker">THE STORM LOOM · EPILOGUE ${String(outroSceneIndex + 1).padStart(2, '0')} / ${String(OUTRO_SCENES.length).padStart(2, '0')}</div><div class="story-scene-title">${scene.title}</div><div class="chapter-badge">SOLANA SKY → ARBITRUM AGUA → BASE TERRAIN</div><div class="story-speaker">${scene.speaker}</div><p class="story-dialogue${endingClass}">“${sceneText}”</p><div class="story-controls"><button class="cover-button primary" id="outro-next">${lastScene ? 'VIEW FINAL RESULTS' : 'CONTINUE THE OUTRO'}</button>${skipButton}</div><div class="story-progress">${OUTRO_SCENES.map((_, index) => `<i class="${index <= outroSceneIndex ? 'lit' : ''}"></i>`).join('')}</div></div>`;
  storyScreen.style.display = 'grid';
  characterChatter.playText(sceneText, scene.speaker.toLowerCase().startsWith('runic') ? 'runic' : 'narrator');
  storyScreen.querySelector('#outro-next').addEventListener('click', () => { 
    if (outroSceneIndex < OUTRO_SCENES.length - 1) { outroSceneIndex += 1; renderOutroScene(); }
    else finishOutroStory();
  });
  storyScreen.querySelector('#outro-skip')?.addEventListener('click', () => {
    outroSceneIndex = OUTRO_SCENES.length - 1;
    renderOutroScene();
  });
}
function beginOutroStory() {
  outroSceneIndex = 0;
  titleScreen.style.display = 'none';
  hideModal();
  state.paused = true;
  setMusicScene('victory');
  renderOutroScene();
}
// The animated number is a presentation of actual readiness, not a substitute for it.
// Do not exit the loading bridge until the world art decodes and a full game
// frame draws. Keep guest progress local to this browser.
const BAG_REQUIRED_ART = [
  'rug', 'rugRoad', 'skyPalace', 'skyBazaar', 'skyArchway',
  'skyGarden', 'portal',
];
let enteringSolanaSky = false;
let bagEntryMode = 'new';
const bagDelay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
function readyBagArtwork(key) {
  return new Promise((resolve, reject) => {
    let image = IMG[key];
    if (!image) { reject(new Error(`Missing ${key} artwork`)); return; }
    // A failed request can be retried without clearing saved gameplay or
    // altering the original assets. The new URL only bypasses a stale failure.
    if (image.complete && !image.naturalWidth) {
      const previousUrl = image.src;
      image = new Image();
      IMG[key] = image;
      image.src = previousUrl + (previousUrl.includes('?') ? '&' : '?') + 'bagRetry=' + Date.now();
    }
    let finished = false;
    const finish = (error) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      image.removeEventListener('load', loaded);
      image.removeEventListener('error', failed);
      if (error) reject(error); else resolve();
    };
    const loaded = () => {
      if (!image.naturalWidth) { finish(new Error(`${key} artwork did not load`)); return; }
      if (typeof image.decode === 'function') {
        image.decode().then(() => finish(), () => finish(new Error(`${key} artwork could not decode`)));
      } else finish();
    };
    const failed = () => finish(new Error(`${key} artwork did not load`));
    const timer = setTimeout(() => finish(new Error(`${key} artwork timed out`)), 9000);
    image.addEventListener('load', loaded);
    image.addEventListener('error', failed);
    if (image.complete) {
      if (image.naturalWidth) loaded(); else failed();
    }
  });
}
async function enterSolanaSky({ resume = false } = {}) {
  if (enteringSolanaSky) return;
  enteringSolanaSky = true;
  bagEntryMode = resume ? 'continue' : 'new';
  const number = bagLoadingScreen.querySelector('#bag-loading-count');
  const status = bagLoadingScreen.querySelector('#bag-loading-status');
  const retry = bagLoadingScreen.querySelector('#bag-loading-retry');
  number.textContent = '10';
  status.textContent = 'Loading your world…';
  retry.hidden = true;
  bagLoadingScreen.style.display = 'grid';
  try {
    // Art loading happens DURING the countdown. Fast devices aren't stalled
    // by a ten-second timer; slower devices don't enter a broken game.
    const artReady = Promise.all(BAG_REQUIRED_ART.map(readyBagArtwork));
    const countdown = (async () => {
      for (let count = 10; count >= 1; count--) {
        number.textContent = String(count);
        await bagDelay(300);
      }
    })();
    const bagChecks = await Promise.allSettled([artReady, countdown]);
    if (bagChecks[0].status === 'rejected') throw bagChecks[0].reason;
    status.textContent = 'Opening Solana Sky…';
    state.started = true;
    state.paused = true;
    if (resume) {
      continueGame();
      state.paused = true;
    }
    // Verify that the rug's REAL gold/red pattern paints, not merely that
    // its WebP request succeeded. Never enter a flat-red world.
    resize();
    if (!worldRenderer.verifyOrnateRug()) {
      throw new Error('Ornate rug is not drawing correctly');
    }
    render(state.time);
    await new Promise((resolve, reject) => requestAnimationFrame(() => {
      try {
        if (!worldRenderer.verifyOrnateRug()) throw new Error('Rug drawing check failed');
        render(state.time);
        resolve();
      } catch (error) { reject(error); }
    }));
    state.introSeen = true;
    state.paused = false;
    storyScreen.style.display = 'none';
    titleScreen.style.display = 'none';
    hideModal();
    bagLoadingScreen.style.display = 'none';
    setMusicScene('explore');
    unlockAudio();
    if (!resume) say('CHAPTER 1 · SOLANA SKY · Simulated starting bag $100.00 · reach $132.00 by the Base gate. Runic is riding shotgun.', 8);
    updateHud();
    saveGame();
    refreshCanvasAfterGameEntry();
  } catch (error) {
    // No half-loaded game: leave the story in place and offer a real retry.
    state.started = false;
    state.paused = true;
    number.textContent = '1';
    status.textContent = 'Your world needs another moment. Tap retry.';
    console.warn('[RAVEN RUG] Bag preparation did not finish:', error);
    retry.hidden = false;
  } finally {
    enteringSolanaSky = false;
  }
}
bagLoadingScreen.querySelector('#bag-loading-retry').addEventListener('click', () => enterSolanaSky({ resume: bagEntryMode === 'continue' }));

const RIVAL_NAMES = ['Juno Threadstep', 'Mika Moonweave', 'Tavi Emberwing', 'Sable Skyloop', 'Niko Driftkite', 'Ari Tidewalker'];
const RIVAL_FINISH_SCORES = [115, 137, 167];
const RIVAL_REPLAY_CHAPTER_LIMIT = 3 * 60;
const RIVAL_REPLAY_TOTAL_LIMIT = 9 * 60;
const RIVAL_CHALLENGE_ROUND_LIMIT = 15 * 60;
const formatClock = (seconds) => {
  const wholeSeconds = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(wholeSeconds / 60)).padStart(2, '0')}:${String(wholeSeconds % 60).padStart(2, '0')}`;
};
function makeRivalScoreSteps(finalScore, count) {
  return Array.from({ length: count }, (_, index) => {
    const progress = (index + 1) / count;
    const swing = (Math.random() - 0.5) * 12 * Math.sin(progress * Math.PI);
    return Math.round((STARTING_BAG + (finalScore - STARTING_BAG) * progress + swing) * 100) / 100;
  }).map((score, index, scores) => index === scores.length - 1 ? finalScore : score);
}
function updateRivalHud() {
  const replaying = Boolean(rivalReplay?.active);
  const racing = Boolean(rivalChallenge);
  if (!replaying && !racing) { rivalRunHud.hidden = true; return; }
  rivalRunHud.hidden = false;
  const theme = WORLD_THEMES[state.worldIndex];
  const cleared = activeNpcs().filter((npc) => encounterCompleted(npc)).length;
  const paused = replaying ? rivalReplay.paused : rivalChallenge.paused;
  const status = replaying ? rivalReplay.status : `Your run is live. Current simulated bag: ${money(totalEquity())}.`;
  const replayChapterLeft = replaying ? Math.max(0, RIVAL_REPLAY_CHAPTER_LIMIT - rivalReplay.chapterElapsed) : 0;
  const replayTotalLeft = replaying ? Math.max(0, RIVAL_REPLAY_TOTAL_LIMIT - rivalReplay.elapsedTotal) : 0;
  const clockLine = replaying
    ? `FAST MODE · LEVEL ${formatClock(replayChapterLeft)} LEFT · TOTAL ${formatClock(replayTotalLeft)} LEFT`
    : `ROUND TIMER · ${formatClock(rivalChallenge.remainingSeconds)} LEFT OF 15:00`;
  const scoreLine = replaying
    ? `RIVAL ${escapeHtml(rivalReplay.name)} · LIVE BAG ${money(totalEquity())} · FINISH ${money(rivalReplay.finalScore)} · PASS LINE $130`
    : `RIVAL ${escapeHtml(rivalChallenge.name)} · YOU ${money(totalEquity())} · PASS $130 · BEAT ${money(rivalChallenge.beatTarget)} · STRETCH $160`;
  const key = `${replaying ? 'replay' : 'race'}|${state.worldIndex}|${cleared}|${state.bag}|${status}|${paused}|${clockLine}`;
  if (rivalRunHud.dataset.renderKey === key) return;
  rivalRunHud.dataset.renderKey = key;
  rivalRunHud.innerHTML = `<div class="rival-run-head">${replaying ? 'RIVAL REPLAY' : 'RIVAL RACE'} <span>${replaying ? 'FAST MODE' : 'YOUR RUN'} · CHAPTER ${state.worldIndex + 1}/3</span></div><div class="rival-run-clock">${clockLine}</div><div class="rival-run-status">${status}<br><span style="color:#aeefff">${theme.name} · local encounters ${cleared}/${activeNpcs().length}</span></div><div class="rival-run-score">${scoreLine}</div><div class="rival-run-actions"><button type="button" data-rival-pause>${paused ? 'Resume' : 'Pause'}</button><button type="button" data-rival-exit>${replaying ? 'Exit replay' : 'Exit race'}</button></div>`;
}
function endRivalReplay() {
  if (!rivalReplay?.active) return;
  rivalReplay = null;
  if (userLookBeforeReplay) state.look = { ...userLookBeforeReplay };
  userLookBeforeReplay = null;
  resetCampaign({ preserveSave: true });
  state.started = false; state.paused = true;
  hideModal(); storyScreen.style.display = 'none'; titleScreen.style.display = 'grid';
  setMusicScene('story'); updateContinueButton(); updateHud();
}
function endRivalChallenge() {
  if (!rivalChallenge) return;
  rivalChallenge = null;
  resetCampaign({ preserveSave: true });
  state.started = false; state.paused = true;
  hideModal(); storyScreen.style.display = 'none'; titleScreen.style.display = 'grid';
  setMusicScene('story'); updateContinueButton(); updateHud();
}
function setRivalDestination(x, y) {
  if (!rivalReplay) return;
  rivalReplay.destination = { x, y };
  rivalReplay.route = findHunterRoute(state.player.x, state.player.y, x, y);
  rivalReplay.routeIndex = 0;
  rivalReplay.routeRefresh = 1.15;
}
function rivalMovementVector() {
  if (!rivalReplay?.destination) return { x: 0, y: 0 };
  const player = state.player;
  while (rivalReplay.routeIndex < rivalReplay.route.length) {
    const point = rivalReplay.route[rivalReplay.routeIndex];
    if (distance(player.x, player.y, point.x, point.y) > 25) break;
    rivalReplay.routeIndex += 1;
  }
  const target = rivalReplay.route[rivalReplay.routeIndex] || rivalReplay.destination;
  const dx = target.x - player.x; const dy = target.y - player.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: dx / length, y: dy / length };
}
function beginRivalChapter() {
  if (!rivalReplay?.active) return;
  rivalReplay.npcIds = (state.encounterOrder?.[state.worldIndex] || activeNpcs().map((npc) => npc.id))
    .filter((id) => activeNpcs().some((npc) => npc.id === id));
  rivalReplay.npcIndex = 0;
  rivalReplay.chapterElapsed = 0;
  rivalReplay.phase = 'chapter-card';
  rivalReplay.wait = 1.05;
  rivalReplay.status = `${WORLD_THEMES[state.worldIndex].name}: ${rivalReplay.name} launches into the fast replay.`;
}
function advanceRivalRoute() {
  if (!rivalReplay?.active) return;
  if (rivalReplay.npcIndex < rivalReplay.npcIds.length) {
    const npc = activeNpcs().find((item) => item.id === rivalReplay.npcIds[rivalReplay.npcIndex]);
    if (!npc) { rivalReplay.npcIndex += 1; advanceRivalRoute(); return; }
    rivalReplay.currentNpc = npc;
    rivalReplay.phase = 'fly-npc';
    rivalReplay.status = `${rivalReplay.name} is riding toward ${npc.shortLabel || npc.name}.`;
    setRivalDestination(npc.x, npc.y);
    return;
  }
  rivalReplay.currentNpc = null;
  rivalReplay.phase = 'fly-gate';
  rivalReplay.status = `${rivalReplay.name} cleared the local encounters and is racing for the ${WORLD_THEMES[state.worldIndex].destination} portal.`;
  setRivalDestination(currentLayout().gate.x, currentLayout().gate.y);
}
function resolveRivalReplayStop(npc) {
  if (!encounterCompleted(npc)) {
    logEncounter(npc);
    state.points += ENCOUNTER_REWARD;
  }
  if (npc.role === 'flasher') state.flashInspected = true;
  if (npc.id === 'wolf') state.deceptiveSignalSpotted = true;
  const score = rivalReplay.scoreSteps[rivalReplay.completedStops] ?? rivalReplay.finalScore;
  state.cash = score;
  state.realizedPL = Math.round((score - STARTING_BAG) * 100) / 100;
  updateLedger();
  rivalReplay.completedStops += 1;
  const outcomes = npc.role === 'flasher'
    ? ['checks repayment before choosing', 'counts only the modeled net', 'passes on an unclear route']
    : npc.id === 'wolf'
      ? ['checks liquidity instead of trusting the headline', 'rejects the unsupported quote', 'spots the trickster’s missing evidence']
      : ['sizes a small practice position', 'trims exposure to protect the plan', 'holds through a noisy moment'];
  const choice = outcomes[Math.floor(Math.random() * outcomes.length)];
  rivalReplay.status = `${rivalReplay.name} ${choice} at ${npc.shortLabel || npc.name}. Simulated bag: ${money(score)}.`;
  say(`Rival replay: ${rivalReplay.name} ${choice}. Simulated bag ${money(score)}.`, 2.6);
  rivalReplay.phase = 'encounter-beat';
  rivalReplay.wait = 0.72;
}
function completeRivalReplayChapterStops() {
  if (!rivalReplay?.active) return;
  while (rivalReplay.npcIndex < rivalReplay.npcIds.length) {
    const npc = activeNpcs().find((item) => item.id === rivalReplay.npcIds[rivalReplay.npcIndex]);
    if (npc && !encounterCompleted(npc)) resolveRivalReplayStop(npc);
    rivalReplay.npcIndex += 1;
  }
  rivalReplay.currentNpc = null;
}
function markRivalReplayChapterComplete() {
  if (!state.completedWorlds.includes(state.worldIndex)) state.completedWorlds.push(state.worldIndex);
}
function fastForwardRivalReplayChapter() {
  if (!rivalReplay?.active) return;
  completeRivalReplayChapterStops();
  markRivalReplayChapterComplete();
  const theme = WORLD_THEMES[state.worldIndex];
  rivalReplay.chapterElapsed = RIVAL_REPLAY_CHAPTER_LIMIT;
  if (state.worldIndex < 2) {
    rivalReplay.phase = 'portal-transition';
    rivalReplay.wait = 0.25;
    rivalReplay.status = `${theme.name} fast-mode timer reached. Remaining stops were summarized; moving to ${theme.destination}.`;
  } else {
    rivalReplay.phase = 'finale-beat';
    rivalReplay.wait = 0.4;
    rivalReplay.status = `${theme.name} fast-mode timer reached. Final stops summarized; checking the simulated result.`;
  }
}
function fastForwardRivalReplayToResults() {
  if (!rivalReplay?.active) return;
  while (state.worldIndex < 2) {
    completeRivalReplayChapterStops();
    markRivalReplayChapterComplete();
    travelToWorld(state.worldIndex + 1);
    beginRivalChapter();
  }
  completeRivalReplayChapterStops();
  markRivalReplayChapterComplete();
  const gate = currentLayout().gate;
  state.player.x = gate.x;
  state.player.y = gate.y;
  rivalReplay.status = 'Nine-minute fast-playback limit reached. Remaining encounter stops were summarized.';
  rivalReplay.phase = 'results';
  showRivalReplayResults();
}
function showRivalReplayResults() {
  if (!rivalReplay?.active) return;
  state.paused = true;
  const rival = rivalReplay;
  const passed = rival.finalScore >= 130;
  const beatTarget = Math.max(130, rival.finalScore + 1);
  rivalReplay.phase = 'results';
  rivalReplay.status = `${rival.name} finished at ${money(rival.finalScore)} simulated. ${passed ? 'They cleared the $130 pass line.' : 'They missed the $130 pass line.'}`;
  rivalRunHud.dataset.renderKey = '';
  modal.innerHTML = `<div class="modal-kicker">RIVAL RUN COMPLETE · FAST STORY REPLAY</div><h2>${passed ? 'A rival worth chasing.' : 'A rival left the gate locked.'}</h2><p>You watched <b>${escapeHtml(rival.name)}</b> race through Solana Sky, Arbitrum Agua, and Base Terrain. Their choices and finish are randomized each replay.</p><div class="result-card outcome-card"><b>RIVAL'S SIMULATED FINISH:</b> ${money(rival.finalScore)}<br><b>PASS LINE:</b> ${passed ? 'CLEARED' : 'MISSED'} · $130<br><b>YOUR RIVAL-RACE TARGET:</b> ${money(beatTarget)} to pass and beat them<br><b>OPTIONAL STRETCH:</b> $160 simulated bag</div><p class="sim-note">FAST MODE is capped at 03:00 per kingdom and 09:00 total. If a chapter reaches its limit, remaining encounter stops are summarized automatically. The optional race gives you 15 minutes per kingdom. Runic: <span data-chatter-voice="runic">“Bring your own plan, Rookie.”</span> Every balance and result is simulated—not a real-world earnings promise.</p><div class="choice-row"><button class="action" id="challenge-rival">RACE THIS RIVAL</button><button class="action secondary-action" id="rival-replay-close">Back to title</button></div>`;
  modal.style.display = 'block';
  modal.querySelector('#challenge-rival').addEventListener('click', () => beginRivalChallenge(rival));
  modal.querySelector('#rival-replay-close').addEventListener('click', endRivalReplay);
  updateRivalHud();
}
function beginRivalChallenge(rival = rivalReplay) {
  const challenge = {
    name: rival.name,
    score: rival.finalScore,
    beatTarget: Math.max(130, rival.finalScore + 1),
    remainingSeconds: RIVAL_CHALLENGE_ROUND_LIMIT,
    paused: false,
  };
  if (userLookBeforeReplay) state.look = { ...userLookBeforeReplay };
  userLookBeforeReplay = null;
  rivalReplay = null;
  rivalChallenge = challenge;
  resetCampaign({ preserveSave: true });
  state.started = true; state.introSeen = true; state.paused = false;
  activeHudPanel = null;
  hideModal(); storyScreen.style.display = 'none'; titleScreen.style.display = 'none';
  setMusicScene('explore'); unlockAudio();
  say(`Runic: ${challenge.name} finished at ${money(challenge.score)}. The pass line is $130; beat ${money(challenge.beatTarget)} to take the lead. Each kingdom has a 15-minute race timer.`, 9);
  updateHud();
}
function showRivalChallengeTimeout() {
  if (!rivalChallenge) return;
  const chapterName = WORLD_THEMES[state.worldIndex].name;
  rivalChallenge.remainingSeconds = 0;
  rivalChallenge.paused = true;
  state.paused = true;
  modal.innerHTML = `<div class="modal-kicker">RIVAL RACE · ROUND TIME EXPIRED</div><h2>${chapterName} timer ended</h2><p>Your 15-minute round limit ran out before the chapter was cleared. This rival race is complete for now.</p><div class="result-card outcome-card"><b>CHAPTER:</b> ${state.worldIndex + 1}/3<br><b>YOUR SIMULATED BAG:</b> ${money(totalEquity())}<br><b>RIVAL FINISH:</b> ${money(rivalChallenge.score)}<br><b>BEAT TARGET:</b> ${money(rivalChallenge.beatTarget)}</div><p class="sim-note">The round timer pauses whenever the race is paused or an encounter screen is open. All balances and results are simulated.</p><button class="action" id="rival-timeout-exit">Exit to title</button>`;
  modal.style.display = 'block';
  modal.querySelector('#rival-timeout-exit').addEventListener('click', endRivalChallenge);
  updateRivalHud();
}
function updateRivalChallengeTimer(dt) {
  if (!rivalChallenge || rivalChallenge.paused || state.paused) return;
  rivalChallenge.remainingSeconds = Math.max(0, rivalChallenge.remainingSeconds - dt);
  if (rivalChallenge.remainingSeconds <= 0) showRivalChallengeTimeout();
}
function updateRivalReplay(dt) {
  if (!rivalReplay?.active || rivalReplay.paused || state.paused) return;
  rivalReplay.elapsedTotal += dt;
  if (rivalReplay.elapsedTotal >= RIVAL_REPLAY_TOTAL_LIMIT) {
    fastForwardRivalReplayToResults();
    return;
  }
  if (!['portal-transition', 'finale-beat', 'results'].includes(rivalReplay.phase)) {
    rivalReplay.chapterElapsed += dt;
    if (rivalReplay.chapterElapsed >= RIVAL_REPLAY_CHAPTER_LIMIT) {
      fastForwardRivalReplayChapter();
      return;
    }
  }
  if (rivalReplay.phase === 'chapter-card') {
    rivalReplay.wait -= dt;
    if (rivalReplay.wait <= 0) advanceRivalRoute();
    return;
  }
  if (rivalReplay.phase === 'fly-npc' || rivalReplay.phase === 'fly-gate') {
    rivalReplay.routeRefresh -= dt;
    const target = rivalReplay.currentNpc || currentLayout().gate;
    if (rivalReplay.routeRefresh <= 0) {
      const targetShift = rivalReplay.destination
        ? distance(rivalReplay.destination.x, rivalReplay.destination.y, target.x, target.y)
        : Infinity;
      const stillFar = distance(state.player.x, state.player.y, target.x, target.y) > 125;
      if (stillFar && (!rivalReplay.route.length || targetShift > 64)) setRivalDestination(target.x, target.y);
      else rivalReplay.routeRefresh = 0.35;
    }
    if (rivalReplay.phase === 'fly-npc' && rivalReplay.currentNpc && distance(state.player.x, state.player.y, rivalReplay.currentNpc.x, rivalReplay.currentNpc.y) <= INTERACTION_RANGE - 20) {
      resolveRivalReplayStop(rivalReplay.currentNpc);
    } else if (rivalReplay.phase === 'fly-gate' && distance(state.player.x, state.player.y, currentLayout().gate.x, currentLayout().gate.y) <= 125) {
      if (!state.completedWorlds.includes(state.worldIndex)) state.completedWorlds.push(state.worldIndex);
      if (state.worldIndex < 2) {
        rivalReplay.phase = 'portal-transition';
        rivalReplay.wait = 0.95;
        rivalReplay.status = `${WORLD_THEMES[state.worldIndex].name} cleared. ${rivalReplay.name} dives through the portal.`;
      } else {
        rivalReplay.phase = 'finale-beat';
        rivalReplay.wait = 1.2;
        rivalReplay.status = `${rivalReplay.name} reaches the Base gate at ${money(totalEquity())}. Checking the $130 pass line…`;
      }
    }
    return;
  }
  if (rivalReplay.phase === 'encounter-beat') {
    rivalReplay.wait -= dt;
    if (rivalReplay.wait <= 0) { rivalReplay.npcIndex += 1; advanceRivalRoute(); }
    return;
  }
  if (rivalReplay.phase === 'portal-transition') {
    rivalReplay.wait -= dt;
    if (rivalReplay.wait <= 0) {
      travelToWorld(state.worldIndex + 1);
      beginRivalChapter();
    }
    return;
  }
  if (rivalReplay.phase === 'finale-beat') {
    rivalReplay.wait -= dt;
    if (rivalReplay.wait <= 0) { rivalReplay.phase = 'results'; showRivalReplayResults(); }
  }
}
function startRivalReplay() {
  userLookBeforeReplay = { ...state.look };
  rivalChallenge = null;
  const name = RIVAL_NAMES[Math.floor(Math.random() * RIVAL_NAMES.length)];
  const finalScore = RIVAL_FINISH_SCORES[Math.floor(Math.random() * RIVAL_FINISH_SCORES.length)];
  resetCampaign({ preserveSave: true });
  const animals = ['Fox', 'Bear', 'Bunny'];
  const trims = ['#4a7bff', '#f47783', '#39ad8d', '#8d5fe8'];
  state.look.cloth = trims[Math.floor(Math.random() * trims.length)];
  applyRider(animals[Math.floor(Math.random() * animals.length)]);
  const encounterCount = WORLD_THEMES.reduce((total, _, worldIndex) => total + activeNpcs(worldIndex).length, 0);
  rivalReplay = {
    active: true, paused: false, name, finalScore, phase: 'intro', wait: 1.35,
    elapsedTotal: 0, chapterElapsed: 0,
    completedStops: 0, scoreSteps: makeRivalScoreSteps(finalScore, encounterCount),
    route: [], routeIndex: 0, status: `${name} is taking the Raven Rug for a fast, randomized story run.`,
  };
  state.started = true; state.introSeen = true; state.paused = false;
  activeHudPanel = null;
  titleScreen.style.display = 'none'; storyScreen.style.display = 'none'; hideModal();
  setMusicScene('explore'); unlockAudio();
  updateHud();
  beginRivalChapter();
}
rivalRunHud.addEventListener('click', (event) => {
  if (event.target.closest('[data-rival-exit]')) {
    if (rivalReplay?.active) endRivalReplay();
    else endRivalChallenge();
    return;
  }
  if (!event.target.closest('[data-rival-pause]')) return;
  if (rivalReplay?.active) {
    rivalReplay.paused = !rivalReplay.paused;
    state.paused = rivalReplay.paused;
    rivalReplay.status = rivalReplay.paused ? 'Rival replay paused.' : `${rivalReplay.name} is back on the route.`;
  } else if (rivalChallenge) {
    rivalChallenge.paused = !rivalChallenge.paused;
    state.paused = rivalChallenge.paused;
    if (!rivalChallenge.paused) say(`Runic: Pass line $130 · ${money(rivalChallenge.beatTarget)} beats ${rivalChallenge.name}.`, 5);
  }
  updateRivalHud();
});
const marketplace = createRiverCityMarketplace({
  host: container,
  onOpen: () => { const paused = state.paused; state.paused = true; releaseFire(); return paused; },
  onClose: previousPaused => { state.paused = previousPaused; },
  canCustomize: () => titleScreen.style.display !== 'none',
  onRugShop: entry => {
    if (entry && rugEntryNewRun) {
      resetCampaign();
      titleFlow = 'new';
      unlockAudio();
      openCharacterSelect('new');
    } else {
      openCharacterSelect('select');
    }
    rugEntryNewRun = false;
  },
});
titleScreen.querySelector('#river-city-marketplace').addEventListener('click', () => marketplace.open());

titleScreen.querySelector('#new-adventure').addEventListener('click', () => {
  rugEntryNewRun = true; marketplace.open({rugEntry:true});
});
titleScreen.querySelector('#continue-adventure').addEventListener('click', () => enterSolanaSky({ resume: true }));
titleScreen.querySelector('#watch-rival-run').addEventListener('click', startRivalReplay);
titleScreen.querySelector('#title-character').addEventListener('click', () => { rugEntryNewRun = false; marketplace.open({rugEntry:true}); });
titleScreen.querySelector('#title-settings').addEventListener('click', () => openMusicSettings());

// Approved standalone game manual; does not change any existing character dialogue.
const gameManual = document.createElement('section');
gameManual.id = 'game-manual-overlay';
gameManual.setAttribute('role', 'dialog');
gameManual.setAttribute('aria-modal', 'true');
gameManual.setAttribute('aria-label', 'Game manual — read before you fly');
gameManual.hidden = true;
gameManual.innerHTML = `<div class="game-manual-card"><div class="cover-kicker">RAVEN RUG AGUA THREE</div><h2>🎮 GAME MANUAL</h2><b class="game-manual-subtitle">READ BEFORE YOU FLY! 🚀</b><p>Beating Raven Rug is <strong>easy as syrup on a pancake!</strong> 🥞</p><p>Start with $100 in virtual money and build your bag while exploring all three kingdoms.</p><h3>⚡ HERE'S THE SECRET:</h3><p>Find <strong>Lady Solara and Spark!</strong> Beginners should aim for at least 5 successful flash practice trades per kingdom. These two can help you build your bag back up!</p><h3>🎯 YOUR MISSION:</h3><p>Follow Runic's instructions, complete your challenges, dodge the Shadow Hunters, and work toward <strong>$132 by the end of Level 3.</strong></p><p>Explore the maps, talk to the characters, and don't be afraid to try different strategies!</p><h3>🏆 WHAT HAPPENS WHEN YOU WIN?</h3><p>Finish your adventure, check your simulated results, and visit River City Marketplace to create your local shopping wishlist. No real purchases or registration.</p><p><strong>That's it! Follow Runic, trust your rug, and enjoy the ride!</strong> 🔥</p><button type="button" class="cover-button primary" id="close-game-manual">BACK TO THE GAME</button></div>`;
container.appendChild(gameManual);
const gameManualLaunch = titleScreen.querySelector('#game-manual-button');
const gameManualClose = gameManual.querySelector('#close-game-manual');
let gameManualReturnButton = gameManualLaunch;
function openGameManual(trigger = gameManualLaunch) {
  gameManualReturnButton = trigger;
  gameManual.hidden = false;
  gameManualClose.focus();
}
function closeGameManual() {
  gameManual.hidden = true;
  if (gameManualReturnButton?.isConnected) gameManualReturnButton.focus();
}
gameManualLaunch.addEventListener('click', () => openGameManual(gameManualLaunch));
gameManualClose.addEventListener('click', closeGameManual);
gameManual.addEventListener('click', event => { if (event.target === gameManual) closeGameManual(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !gameManual.hidden) closeGameManual(); });

updateContinueButton();
function portalOpen() {
  // The first two gates need their local encounters; the third also needs the $132 goal.
  return allEncountersComplete() && (state.worldIndex !== 2 || state.bag >= JOURNEY_TARGET);
}
const HUNTER_TACTICS = {
  tracker: 'Tracks your last known position, then searches that spot if you escape.',
  ambusher: 'Reads your travel direction and tries to intercept ahead using the paths.',
  trickster: 'Circles toward a flank and changes approach rather than taking the obvious line.',
  sprinter: 'Moves quickly on the route network, with little patience for clever detours.',
  guardian: 'Patrols its home route and only gives chase while you are nearby.',
};
function updateHud() {
  updateLedger();
  restartButton.hidden = !state.started;
  const capturable = HUNTERS.some((hunter) => hunter.captureReady && !hunter.captured && state.time < hunter.stunnedUntil && distance(state.player.x, state.player.y, hunter.x, hunter.y) <= 132);
  captureButton.hidden = !state.started || state.paused || state.portalReached || !capturable;
  const localNpcs = activeNpcs();
  const completeCount = localNpcs.filter((npc) => encounterCompleted(npc)).length;
  const nearbyTarget = interactionTarget();
  const nearby = nearbyTarget?.entity || null;
  const nearbyIsCompetitor = nearbyTarget?.kind === 'competitor';
  const theme = currentTheme();
  const nextNpc = nextEncounterNpc();
  const nextNpcDistance = nextNpc ? distance(state.player.x, state.player.y, nextNpc.x, nextNpc.y) : 0;
  const nextNpcArea = nextNpc ? theme.labels[nextNpc.island].split(' ').slice(0, 2).join(' ') : '';
  const waypointTarget = nextNpc || currentLayout().gate;
  const waypointDx = waypointTarget.x - state.player.x;
  const waypointDy = waypointTarget.y - state.player.y;
  const waypointDistance = Math.hypot(waypointDx, waypointDy);
  const waypointBearing = Math.atan2(waypointDy, waypointDx) * 180 / Math.PI;
  waypoint.hidden = !state.started || state.paused;
  waypoint.innerHTML = `<span class="waypoint-arrow" aria-hidden="true" style="transform:rotate(${waypointBearing}deg)">➤</span><span class="waypoint-copy"><b>${nextNpc ? `NEXT LOCAL · ${completeCount}/${localNpcs.length}` : `ALL ${completeCount}/${localNpcs.length} LOCALS COMPLETE`}</b><span>${nextNpc ? `${nextNpc.shortLabel || nextNpc.name} · ${nextNpcArea}` : `${theme.destination} GATE`}</span><small>${compassDirection(waypointDx, waypointDy)} · ${Math.round(waypointDistance).toLocaleString()} away</small></span>`;
  const nextEncounterText = nextNpc
    ? `Next: ${nextNpc.shortLabel || nextNpc.name} at ${nextNpcArea} · ${compassDirection(waypointDx, waypointDy)} · ${Math.round(nextNpcDistance).toLocaleString()} away. Follow the gold target arrow and minimap marker.`
    : '';
  const hearts = Array.from({ length: 3 }, (_, index) => index < state.shields ? '♥' : '♡').join(' ');
  const gunStatus = state.fireCooldown <= 0 ? 'READY' : `${state.fireCooldown.toFixed(1)}s`;
  const rank = RANKS[rankIndex()];
  const goalRemaining = Math.max(0, JOURNEY_TARGET - state.bag);
  const objective = portalOpen()
    ? `✓ ${theme.destination} gate is open`
    : state.worldIndex === 2
      ? `Local encounters ${completeCount}/${localNpcs.length} · ${money(goalRemaining)} to the $132 journey goal`
      : `Local encounters ${completeCount}/${localNpcs.length} · flash practice ${state.dopeRound}/${DOPE_REWARD_ROUNDS.length}`;
  if (!state.goalCelebrated && state.worldIndex === 2 && state.bag >= JOURNEY_TARGET) {
    state.goalCelebrated = true;
    say(`THE $132 JOURNEY GOAL IS REACHED IN BASE TERRAIN! ${allEncountersComplete() ? 'The Solana Sky gate is open.' : 'Clear the remaining Base encounters to open the gate.'}`, 9);
    burst(state.player.x, state.player.y, 'flame');
    beep(880, 0.24);
  }
  if (!rivalReplay?.active && !rivalChallenge && !state.templeUnlocked && state.completedWorlds.length === 3 && state.bag >= TRADING_TEMPLE_TARGET) {
    state.templeUnlocked = true;
    say(`${characterFor().nickname}: The $160 simulated Trading Temple is unlocked! The $132 Base gate was a separate milestone. Open the Trading Temple panel to see your graduation.`, 9);
    burst(state.player.x, state.player.y, 'flame');
    beep(990, 0.28);
    saveGame();
  }
  missionHud.innerHTML = `<div class="mission-top"><b>SIMULATED BAG</b><strong>${money(state.bag)}</strong><span class="mission-profit ${state.bag >= STARTING_BAG ? 'gain' : 'loss'}">BASE $132 · TEMPLE ${state.templeUnlocked ? 'UNLOCKED' : '$160'}</span></div><div class="mission-bottom"><span>CASH ${money(state.cash)}</span><span>OWNED ${money(state.ownedInventory)}</span><span>FLASH ${money(state.flashRewards)}</span></div>`;
  missionHud.classList.toggle('goal-complete', state.worldIndex === 2 && state.bag >= JOURNEY_TARGET);
  const dopeProgress = Math.min(state.dopeRound, DOPE_REWARD_ROUNDS.length);
  hud.hidden = !activeHudPanel;
  worldInfoButton.setAttribute('aria-expanded', String(activeHudPanel === 'world' || activeHudPanel === 'ghosts'));
  bagButton.setAttribute('aria-expanded', String(activeHudPanel === 'bag'));
  worldInfoButton.classList.toggle('active', activeHudPanel === 'world' || activeHudPanel === 'ghosts');
  bagButton.classList.toggle('active', activeHudPanel === 'bag');
  if (activeHudPanel === 'bag') {
    const holdingsHtml = state.holdings.length ? state.holdings.map((holding) => `<div class="holding-line">${holding.token} · ${holding.quantity.toFixed(2)} units · marked ${money(holding.quantity * holding.price)} (${holding.move >= 0 ? '+' : ''}${holding.move.toFixed(2)}%)</div>`).join('') : '<div class="holding-line">No open simulated positions</div>';
    hud.innerHTML = `<div class="brand">🎒 SIMULATED BAG</div><div class="bag-line"><span>Total equity</span><strong>${money(state.bag)}</strong></div><div class="portfolio-line"><span>Cash <b>${money(state.cash)}</b></span><span>Owned inventory <b>${money(state.ownedInventory)}</b></span><span>Realized P/L <b>${money(state.realizedPL)}</b></span><span>Unrealized P/L <b>${money(state.unrealizedPL)}</b></span><span>Flash practice rewards <b>${money(state.flashRewards)}</b></span><span>Virtual points <b>${state.points}</b></span></div>${holdingsHtml}<div class="small-note">$${100}.00 START · SIMULATED ONLY · NO REAL TRADES</div>`;
  } else if (activeHudPanel === 'world') {
    const leaders = competitorAgents.filter((agent) => agent.id !== state.characterId).length;
    hud.innerHTML = `<div class="brand">HUNTERS: RAVEN RUG AGUA THREE <span>· THE STORM LOOM</span></div><div class="world-name">${state.worldIndex === 0 ? '☁️' : state.worldIndex === 1 ? '🌊' : '🌆'} ${theme.name}</div><div class="rank-line">🏆 CURRENT RANK <b>${rank}</b></div><div class="combat-line"><span>🛡 <b class="hearts">${hearts}</b></span><span>☀ GUN <b>${gunStatus}</b></span><span>CAPTURED <b>${state.huntersDefeated}/3</b></span></div><div class="objective"><b>${theme.name} LOCAL ENCOUNTERS ${completeCount}/${localNpcs.length}</b><br>${objective}<br>FLASH-LOAN PRACTICE ${dopeProgress}/${DOPE_REWARD_ROUNDS.length} · JOURNEY ${state.completedWorlds.length}/3<br>TRADING TEMPLE $160 · ${state.templeUnlocked ? 'UNLOCKED' : 'SHARED STRETCH GOAL'}</div><button class="ghost-journal-button" type="button" data-open-competitors>🏁 RIVAL CAST · ${leaders} racers chasing $160</button><button class="ghost-journal-button" type="button" data-show-ghosts>ᚱ HUNTER DEX · ${state.capturedGhosts.length}/9 captured</button><button class="ghost-journal-button temple-unlock-button" type="button" data-open-temple ${state.templeUnlocked ? '' : 'disabled'}>🏛 ${state.templeUnlocked ? 'ENTER TRADING TEMPLE' : `TEMPLE LOCKED · ${money(Math.max(0, TRADING_TEMPLE_TARGET - state.bag))} TO $160`}</button><div class="small-note">SOLAR SHOTS STUN · RUNIC CAPTURES · BAG UNAFFECTED</div>`;
  } else if (activeHudPanel === 'ghosts') {
    const records = state.capturedGhosts.length ? state.capturedGhosts.map((ghost) => {
      const taunt = ghost.trashTalk || pickLine(characterFor(ghost.caughtBy).voice.hunter);
      return `<article class="ghost-record dex-record"><div class="dex-flame" aria-hidden="true"><span>🔥</span><b>👻</b><span>🔥</span></div><b>${escapeHtml(ghost.species)} · ${escapeHtml(ghost.personalityLabel)}</b><span>OTHER REALM · ECHO-FIRE · caught in ${escapeHtml(ghost.worldName)}</span><span>${escapeHtml(ghost.tactic)}</span><p class="dex-trash-talk">“${escapeHtml(taunt)}”</p>${state.waterBag && !ghost.waterShared ? `<button class="character-read" type="button" data-share-water="${escapeHtml(ghost.key)}">💧 Share one sip from your water bag</button>` : `<small>${ghost.waterShared ? 'The ghost got a sip. Your water bag stays with you.' : 'Your water bag is in your gear.'}</small>`}</article>`;
    }).join('') : '<div class="holding-line">No captured echoes yet. Weaken a Shadow Hunter with two Solar shots, get close, and use RUNIC CAPTURE (or press C). The Hunter Dex remembers each realm.</div>';
    hud.innerHTML = `<div class="brand">ᚱ HUNTER DEX · ECHO-FIRE REALM</div><div class="objective"><b>${state.capturedGhosts.length}/9 CAUGHT · ${theme.name}</b><br>The captured Hunters haunt another realm, talk trash, and keep asking for the water bag you carry. Captures persist between kingdoms.</div><div class="dex-water-bag">💧 WATER BAG · ${state.waterBag ? 'IN YOUR GEAR' : 'EMPTY'}</div><div class="ghost-record-list">${records}</div><button class="ghost-journal-button" type="button" data-back-world>Back to Hunter status</button>`;
  }
  interactionPrompt.hidden = !nearbyTarget || state.paused || state.portalReached || rivalReplay?.active;
  fireButton.classList.toggle('cooling', state.fireCooldown > 0);
  if (nearby) {
    const localName = nearbyIsCompetitor ? nearby.nickname : (nearby.shortLabel || nearby.name);
    interactionPrompt.textContent = nearbyIsCompetitor
      ? `ⓔ  TALK TO ${localName} · ${money(state.competitorBags[nearby.id] || STARTING_BAG)} / $160`
      : encounterCompleted(nearby) ? `ⓔ  REVISIT ${localName} · PRESS E` : `ⓔ  PRACTICE WITH ${localName} · PRESS E`;
  }
  const companion = characterFor();
  companionLabel.textContent = companion.companion.name;
  const idleLines = companion.voice.idle;
  const idleLine = idleLines[Math.floor(state.time / 12) % idleLines.length];
  const companionText = state.time < state.messageUntil
    ? state.message
    : nearbyIsCompetitor
      ? `${nearby.nickname} · ${money(state.competitorBags[nearby.id] || STARTING_BAG)} / $160. ${pickLine(companion.voice.competitor)}`
      : nearby && !encounterCompleted(nearby)
        ? nearby.role === 'flasher'
          ? `Flash practice ${Math.min(state.dopeRound + 1, DOPE_REWARD_ROUNDS.length)}/${DOPE_REWARD_ROUNDS.length} · ${nearby.name} has a repayment lesson. ${idleLine}`
          : `${nearby.name} has a regular buy / hold / sell practice using the study numbers. ${idleLine}`
        : allEncountersComplete()
          ? portalOpen() ? `Every ${theme.name} local encounter is logged. The ${theme.destination} gate is open. ${idleLine}` : `All ${theme.name} encounters are logged. Reach $132 simulated equity at the Base gate to continue. ${idleLine}`
          : `${nextEncounterText} ${idleLine}`;
  companionMessage.textContent = companionText;
  updateRivalHud();
}
function hideModal() {
  characterChatter.stop();
  modal.style.setProperty('display', 'none');
}
function closeModal() {
  hideModal();
  if (!state.started) {
    state.paused = true;
    return;
  }
  state.paused = false;
  setMusicScene(HUNTERS.some((hunter) => hunter.chasing && !hunter.defeated) ? 'chase' : 'explore');
  saveGame();
}
function applyRider(animal = state.look.animal) {
  const cloth = state.look.cloth;
  const presets = {
    Fox: { fur: '#c98a5a', eye: '#2b1a0a', aura: '#ffd76a' },
    Bear: { fur: '#98613e', eye: '#24140b', aura: '#aaffc4' },
    Bunny: { fur: '#f0d8cf', eye: '#443047', aura: '#e7b7ff' },
  };
  state.look = { ...presets[animal], cloth, animal };
}
function applyCharacter(id) {
  if (!CHARACTER_BY_ID[id]) return;
  state.characterId = id;
  const chosen = CHARACTER_BY_ID[id];
  state.look.cloth = chosen.colors.primary;
  state.look.aura = chosen.colors.accent;
  applyRider(state.look.animal);
  if (musicStyle !== 'personal') setMusicStyle('personal');
  else restartMusicSequencer();
}
function openCharacterSelect(source = titleFlow) {
  titleFlow = source || false;
  state.paused = true;
  const activeCharacter = characterFor();
  const animals = ['Fox', 'Bear', 'Bunny'];
  const clothes = CHARACTERS.map((item) => ({ name: item.nickname, color: item.colors.primary }));
  const animalButtons = animals.map((animal) => `<button class="action ${state.look.animal === animal ? 'selected' : ''}" data-animal="${animal}">${animal === 'Fox' ? '🦊' : animal === 'Bear' ? '🐻' : '🐰'} ${animal}</button>`).join('');
  const clothButtons = clothes.map((cloth) => `<button class="color-choice ${state.look.cloth === cloth.color ? 'selected' : ''}" data-cloth="${cloth.color}" style="--swatch:${cloth.color}" aria-label="${cloth.name} color" title="${cloth.name}"></button>`).join('');
  const characterCards = CHARACTERS.map((item) => `<article class="character-select-card ${item.id === activeCharacter.id ? 'selected' : ''}" style="--character-color:${item.colors.primary};--character-glow:${item.colors.glow}"><button class="character-pick" type="button" data-character="${item.id}" aria-pressed="${item.id === activeCharacter.id}"><img src="${item.portrait}" alt="${item.name}" loading="eager"><span class="character-card-copy"><b>${item.icon} ${item.nickname}</b><small>${escapeHtml(item.motivation)}<br><em>♫ ${escapeHtml(item.musicTaste || 'A playlist all their own')}</em></small></span></button></article>`).join('');
  const newRun = titleFlow === 'new';
  modal.innerHTML = `<div class="modal-kicker">RUG ROOKERY · CHARACTER SELECT</div><h2>Choose your racer</h2><p>Fourteen lives, fourteen distinct cartoon chatter styles, and a personal soundtrack for every racer in one shared simulation: everyone starts at $100 and aims for the $160 Trading Temple. Character choice changes story and style—not market math.</p><div class="character-select-grid">${characterCards}</div><div class="selected-character-note"><b>${activeCharacter.nickname}</b> · ${activeCharacter.style}<br><span>${activeCharacter.backstory}</span></div><p class="palette-label">RUG RIDER COMPANION · COSMETIC</p><div class="choice-row rider-choices">${animalButtons}</div><p class="palette-label">RUG TRIM · COSMETIC</p><div class="swatch-row">${clothButtons}</div><p class="sim-note">Drag anywhere to fly · WASD / arrows also work · SPACE / FIRE shoots · Cartoon chatter plays automatically alongside dialogue; mute or adjust it separately in Music / Settings. All words and game instructions remain on screen.</p><div class="choice-row"><button class="action" id="rider-confirm">${newRun ? 'Begin the story' : 'Save character'}</button>${newRun ? '' : '<button class="action secondary-action" id="rider-back">Back to title</button>'}</div>`;
  modal.style.display = 'block';
  modal.querySelectorAll('[data-character]').forEach((button) => button.addEventListener('click', () => { applyCharacter(button.dataset.character); openCharacterSelect(titleFlow); }));
  modal.querySelectorAll('[data-animal]').forEach((button) => button.addEventListener('click', () => { applyRider(button.dataset.animal); openCharacterSelect(titleFlow); }));
  modal.querySelectorAll('[data-cloth]').forEach((button) => button.addEventListener('click', () => { state.look.cloth = button.dataset.cloth; openCharacterSelect(titleFlow); }));
  modal.querySelector('#rider-confirm').addEventListener('click', () => {
    unlockAudio();
    if (typeof initializeCompetitors === 'function') initializeCompetitors(true);
    hideModal();
    if (newRun) beginStory();
    else { titleFlow = false; titleScreen.style.display = 'grid'; state.paused = true; }
  });
  modal.querySelector('#rider-back')?.addEventListener('click', () => {
    titleFlow = false; hideModal(); titleScreen.style.display = 'grid'; state.paused = true;
  });
}
function openMusicSettings() {
  if (!state.started) setMusicScene('story');
  unlockAudio();
  state.paused = true;
  const activeCharacter = characterFor();
  const personalTheme = CHARACTER_SOUNDTRACKS[activeCharacter.id];
  const options = Object.entries(MUSIC_STYLES).map(([id, style]) => {
    const label = id === 'personal' ? `${activeCharacter.nickname} · ${personalTheme?.name || style.name}` : style.name;
    return `<button class="action ${musicStyle === id ? 'selected' : ''}" data-music="${id}">${escapeHtml(label)}</button>`;
  }).join('');
  const activeMix = musicStyle === 'personal' ? personalTheme?.name || 'Character soundtrack' : MUSIC_STYLES[musicStyle].name;
  modal.innerHTML = `<div class="modal-kicker">SOUNDTRACK SELECTOR</div><h2>Choose your soundtrack</h2><p><b>${escapeHtml(activeCharacter.nickname)} · ${escapeHtml(activeCharacter.musicTaste || 'A playlist all their own')}</b><br>Now playing: ${escapeHtml(activeMix)}. Each racer has a distinct procedural arrangement; the broad mood presets below temporarily override it.</p><div class="choice-row music-choices">${options}</div><label class="volume-control">MUSIC VOLUME <input id="music-volume" type="range" min="0" max="0.7" step="0.01" value="${musicVolume}"><span id="volume-value">${Math.round(musicVolume / 0.7 * 100)}%</span></label><button class="action ${chatterMuted ? '' : 'selected'}" id="chatter-toggle" type="button" aria-pressed="${!chatterMuted}">${chatterMuted ? '🔇 CHARACTER CHATTER · MUTED' : '🗣 CHARACTER CHATTER · ON'}</button><label class="volume-control">CHATTER VOLUME <input id="chatter-volume" type="range" min="0" max="0.7" step="0.01" value="${chatterVolume}"><span id="chatter-volume-value">${Math.round(chatterVolume / 0.7 * 100)}%</span></label><p class="sim-note">Sound: ${muted ? 'muted' : 'on'} · Cartoon character chatter is nonverbal and automatic; every dialogue line and game instruction stays on screen. The chatter control is separate from the overall sound toggle.</p><button class="action" id="music-close">Back to the world</button>`;
  modal.style.display = 'block';
  modal.querySelectorAll('[data-music]').forEach((button) => button.addEventListener('click', () => {
    setMusicStyle(button.dataset.music); unlockAudio(); openMusicSettings();
  }));
  modal.querySelector('#music-volume').addEventListener('input', (event) => {
    musicVolume = Math.max(0, Math.min(0.7, Number(event.target.value)));
    if (musicBus) musicBus.gain.setTargetAtTime(muted ? 0 : musicVolume, audioContext.currentTime, 0.04);
    modal.querySelector('#volume-value').textContent = `${Math.round(musicVolume / 0.7 * 100)}%`;
  });
  modal.querySelector('#chatter-toggle').addEventListener('click', () => setChatterMuted(!chatterMuted));
  modal.querySelector('#chatter-volume').addEventListener('input', (event) => setChatterVolume(event.target.value));
  modal.querySelector('#music-close').addEventListener('click', closeModal);
}
function openMissionBoard() {
  state.paused = true;
  const checklist = [
    [state.points >= ENCOUNTER_REWARD, `Signal Scout · log a practice event (${state.points} points)`],
    [state.shavedOnce, 'Shave Runner · move 10% into simulated recovered cash'],
    [state.flashInspected, 'Flash Inspector · inspect the repayment flow'],
    [state.survivedPursuit, 'Storm Survivor · escape a Hunter pursuit'],
    [state.deceptiveSignalSpotted, 'Spot the trickster’s deceptive signal'],
    [state.completedWorlds.length === 3, 'Master Hunter · complete Sky, Agua, and Base'],
  ].map(([done, text]) => `<div class="mission-item ${done ? 'done' : ''}">${done ? '✓' : '○'} ${text}</div>`).join('');
  const routes = WORLD_THEMES.map((theme, index) => `<span class="route-chip ${state.completedWorlds.includes(index) ? 'done' : ''}">${state.completedWorlds.includes(index) ? '✓' : '○'} ${theme.name}</span>`).join('');
  modal.innerHTML = `<div class="modal-kicker">RUG GRID · FIELD JOURNAL</div><h2>${RANKS[rankIndex()]}</h2><p>Ranks are earned through practice choices, research, exploration, and escaping danger—not simulated profits.</p><div class="route-row">${routes}</div><div class="mission-list">${checklist}</div><p class="sim-note">Bag $${state.bag.toFixed(2)} · Virtual points ${state.points} · Shadow Hunters captured ${state.huntersDefeated}/3 this kingdom</p><button class="action" id="journal-close">Close field journal</button>`;
  modal.style.display = 'block';
  modal.querySelector('#journal-close').addEventListener('click', closeModal);
}
function showMoneyEffect(amount, note = '') {
  const positive = amount >= 0;
  moneyPopups.push({ x: state.player.x, y: state.player.y - 56, text: `${positive ? '+' : ''}${money(amount)}${note}`, age: 0, positive });
  if (positive) {
    burst(state.player.x, state.player.y, 'flame');
    for (let i = 0; i < 12; i++) threadParticles.push({ x: state.player.x, y: state.player.y, vx: (Math.random() - 0.5) * 115, vy: (Math.random() - 0.9) * 105, age: 0, life: 0.8 + Math.random() * 0.5, color: i % 2 ? '#47f0a4' : '#ffe46c' });
    playCashCue();
    if (amount >= 1) playMusicMoment('victory', 1.8);
  } else {
    burst(state.player.x, state.player.y, 'impact');
    if (amount < -0.01) playMusicMoment('defeat', 1.4);
    say(`Runic: ${money(Math.abs(amount))} simulated loss. An open position is only an unrealized change until you sell; review your fees and risk before the next choice.`, 7);
    beep(190, 0.18);
  }
}
function recordPracticeReward(amount, label) {
  const before = totalEquity();
  state.cash = Math.round((state.cash + amount) * 100) / 100;
  state.flashRewards = Math.round((state.flashRewards + amount) * 100) / 100;
  updateLedger();
  showMoneyEffect(totalEquity() - before, '');
  return { before, after: totalEquity(), goalRemaining: Math.max(0, JOURNEY_TARGET - totalEquity()), label };
}
function dopeSignalCopy(signal) {
  return `Recorded DOPE screen · check ${signal.check}. Hypothetical loan $${signal.loan.toFixed(2)} · estimated net ${money(signal.net)} after the source's modeled costs. This is a fictionalized practice round based on an indicative screen, not a verified executable trade.`;
}
function openDopeChallenge(npc = null) {
  if (!npc) {
    state.paused = true;
    modal.innerHTML = `<div class="modal-kicker">FLASH JOURNEY · MEET THE LOCALS</div><h2>Practice cards are shared in person</h2><p>Meet an uncleared local to play its next encounter. Only lightning-marked personalities offer flash-loan rounds; the other locals teach regular buy, hold, and sell decisions.</p><button class="action" id="dope-meet-close">Back to the world</button>`;
    modal.style.display = 'block';
    modal.querySelector('#dope-meet-close').addEventListener('click', closeModal);
    return;
  }
  if (state.dopeRound >= DOPE_REWARD_ROUNDS.length) {
    state.paused = true;
    if (npc && !encounterCompleted(npc)) {
      const npcLabel = npc.shortLabel || npc.name;
      modal.innerHTML = `<div class="modal-kicker">FLASH JOURNEY COMPLETE · ${currentTheme().name}</div><h2>Log ${npcLabel}'s local lesson</h2><p>All 15 one-time flash practice screens are already complete, so there is no new card to play. You can still record this local encounter by reviewing the repayment lesson.</p><div class="scenario-card"><b>${npc.name}</b><br>${FLASH_LAND_LESSONS[currentTheme().key]}<br><br>No additional simulated money or flash reward is added.</div><div class="choice-row"><button class="action" id="dope-local-log">LOG LOCAL LESSON</button><button class="action secondary-action" id="dope-local-cancel">Not now</button></div>`;
      modal.style.display = 'block';
      modal.querySelector('#dope-local-log').addEventListener('click', () => {
        if (!encounterCompleted(npc)) {
          logEncounter(npc);
          state.points += ENCOUNTER_REWARD;
        }
        saveGame();
        updateHud();
        const completedCount = activeNpcs().filter((item) => encounterCompleted(item)).length;
        modal.innerHTML = `<div class="modal-kicker">LOCAL FLASH LESSON LOGGED · +${ENCOUNTER_REWARD} VIRTUAL POINTS</div><h2>${npcLabel}</h2><p>This encounter is now counted for ${currentTheme().name}. The 15 flash rewards remain one-time only.</p><div class="result-card">Local encounters <b>${completedCount}/${activeNpcs().length}</b><br>Simulated bag ${money(totalEquity())}<br>Virtual points ${state.points}</div><button class="action" id="dope-local-log-close">Continue</button>`;
        modal.querySelector('#dope-local-log-close').addEventListener('click', closeModal);
      });
      modal.querySelector('#dope-local-cancel').addEventListener('click', closeModal);
    } else {
      modal.innerHTML = `<div class="modal-kicker">FLASH JOURNEY COMPLETE</div><h2>All 15 practice screens are logged</h2><p>The Sky, Agua, and Base flash-loan lessons are complete. Your borrowed principals were never counted as owned money.</p><div class="result-card">Simulated bag ${money(totalEquity())}<br>Virtual points ${state.points}<br>Journey goal ${state.bag >= JOURNEY_TARGET ? 'reached in Base Terrain' : `${money(Math.max(0, JOURNEY_TARGET - state.bag))} still to $132 by Base`}</div><button class="action" id="dope-finish-close">Continue</button>`;
      modal.style.display = 'block';
      modal.querySelector('#dope-finish-close').addEventListener('click', closeModal);
    }
    return;
  }
  const signal = DOPE_REWARD_ROUNDS[state.dopeRound];
  const challengeNames = ['DOPE FOX', 'SUNSPARK HARE', 'CLOUD OTTER', 'RUGKEEPER BEAR', 'COPPER KITE', 'BREEZE LYNX', 'GOLDEN BADGER', 'SKY MOTH', 'MINT RAVEN', 'EMBER CAT', 'TIDAL FINCH', 'CLOUD WOLF', 'LANTERN DEER', 'STORM OWL', 'BASE SPARROW'];
  const theme = currentTheme();
  state.paused = true;
  modal.innerHTML = `<div class="modal-kicker">${theme.name} · FLASH PRACTICE ${state.dopeRound + 1}/${DOPE_REWARD_ROUNDS.length}</div><h2>${npc ? npc.name : challengeNames[state.dopeRound]} — MARKET ENCOUNTER</h2><p class="npc-dialogue" data-chatter-voice="${npc?.id || 'runic'}">${npc?.pitch || 'A lightning-marked local has a new fictional flash-loan practice card.'}</p><div class="scenario-card"><b>${theme.name} lesson</b><br>${FLASH_LAND_LESSONS[theme.key]}<br><br><b>Current screen</b> ${dopeSignalCopy(signal)}<br><b>Simulated bag</b> ${money(totalEquity())}<br><b>Temporary loan</b> ${money(signal.loan)} (repaid; not yours to keep)<br><b>Potential fictional practice surplus</b> <span class="gain-text">+${money(signal.net)}</span></div>${npc ? runicDuelHtml(npc, marketScenarioForSignal(signal)) : ''}<div class="choice-row"><button class="action" id="dope-inspect">INSPECT FLASH</button><button class="action" id="dope-try">TRY PRACTICE TRADE</button><button class="action secondary-action" id="dope-decline">DECLINE</button></div><div class="fine-print">HYPOTHETICAL SCREENING ESTIMATE · NOT AN EXECUTED TRADE OR PROMISE</div>`;
  modal.style.display = 'block';
  modal.querySelector('#dope-inspect').addEventListener('click', () => {
    state.flashInspected = true;
    modal.innerHTML = `<div class="modal-kicker">FLASH INSPECTOR · CHECK ${signal.check}</div><h2>Follow the borrowed amount</h2><div class="scenario-card"><b>Borrowed</b> ${money(signal.loan)} → fictional route → repay ${money(signal.loan)} principal plus modeled costs within one atomic transaction. The source-screen estimate reports net ${money(signal.net)} after those assumptions. Principal is never credited to your bag.<br><br>${FLASH_LAND_LESSONS[theme.key]}</div><p>Which amount is the fictional game reward if this practice round succeeds?</p><div class="choice-row"><button class="action" id="dope-ready">Try the numeric challenge</button><button class="action secondary-action" id="dope-back">Back</button></div>`;
    modal.querySelector('#dope-ready').addEventListener('click', () => openDopeQuiz(signal, true, npc?.id || null));
    modal.querySelector('#dope-back').addEventListener('click', () => openDopeChallenge(npc));
  });
  modal.querySelector('#dope-try').addEventListener('click', () => openDopeQuiz(signal, true, npc?.id || null));
  modal.querySelector('#dope-decline').addEventListener('click', () => {
    modal.innerHTML = `<div class="modal-kicker">FLASH PRACTICE DECLINED · NO LOAN</div><h2>Capital stayed in the bag</h2><p>You passed before borrowing. No principal, route, or estimated surplus was added to your simulated ledger.</p>${npc ? runicDuelHtml(npc, marketScenarioForSignal(signal), 'outcome', { choice: 'decline' }) : ''}<div class="result-card">Simulated bag ${money(totalEquity())}<br>Cash ${money(state.cash)}<br>Modeled screen net ${money(signal.net)} · not realized</div><button class="action" id="flash-decline-close">Continue</button>`;
    modal.querySelector('#flash-decline-close').addEventListener('click', closeModal);
  });
}
function openDopeQuiz(signal, isMissionRound, completedNpcId = null) {
  const currentRound = DOPE_REWARD_ROUNDS[state.dopeRound];
  const correct = isMissionRound && currentRound?.id === signal.id && Boolean(completedNpcId);
  const encounterNpc = completedNpcId ? NPCS.find((npc) => npc.id === completedNpcId) : null;
  if (state.completedSignalCards.includes(signal.id)) {
    modal.innerHTML = `<div class="modal-kicker">CARD ALREADY LOGGED</div><h2>No repeat payout</h2><p>This practice card has already been resolved. Recorded rewards can only be credited once.</p><button class="action" id="quiz-close">Continue</button>`;
    modal.querySelector('#quiz-close').addEventListener('click', closeModal);
    return;
  }
  const answers = [
    { label: `The loan principal: ${money(signal.loan)}`, value: 'principal' },
    { label: `Only the estimated net surplus: ${money(signal.net)}`, value: 'net' },
    { label: 'The full simulated bag', value: 'bag' },
  ].sort((a, b) => ((signal.check + a.value.length) % 3) - ((signal.check + b.value.length) % 3));
  modal.innerHTML = `<div class="modal-kicker">NUMERIC FLASH CHALLENGE · CHECK ${signal.check}</div><h2>What is added to the simulated bag?</h2><p>Principal ${money(signal.loan)} is repaid. Potential fictional net after modeled costs: <b class="gain-text">${money(signal.net)}</b>.</p>${encounterNpc ? runicDuelHtml(encounterNpc, marketScenarioForSignal(signal)) : ''}<div class="choice-row">${answers.map((answer) => `<button class="action" data-answer="${answer.value}">${answer.label}</button>`).join('')}</div><p id="quiz-feedback" class="sim-note">Choose carefully. A wrong answer never credits loan principal.</p>`;
  modal.querySelectorAll('[data-answer]').forEach((button) => button.addEventListener('click', () => {
    if (button.dataset.answer !== 'net') {
      modal.querySelector('#quiz-feedback').textContent = 'Not quite: borrowed principal is returned, not kept. Try again or decline the practice round.';
      return;
    }
    if (!correct) {
      modal.querySelector('#quiz-feedback').textContent = 'Meet an uncleared local to play the next journey round. This card is inspection-only here.';
      return;
    }
    const before = totalEquity();
    state.completedSignalCards.push(signal.id);
    state.dopeRound += 1;
    state.points += 25;
    const reward = recordPracticeReward(signal.net, 'flash');
    const npc = NPCS.find((item) => item.id === completedNpcId);
    if (npc) logEncounter(npc);
    if (completedNpcId === 'rook') state.ladyFlashResolved = true;
    logPlayerDecision('flash-practice', 'net', signal.id, before, { loan: signal.loan, modeledNet: signal.net, npcId: completedNpcId });
    saveGame();
    showDopeOutcome(signal, before, reward.after, true, completedNpcId);
  }));
}
function showDopeOutcome(signal, before, after, isMissionRound, completedNpcId = null) {
  updateLedger();
  const remaining = Math.max(0, JOURNEY_TARGET - after);
  const completedNpc = NPCS.find((npc) => npc.id === completedNpcId);
  const runicOutcome = completedNpc ? runicDuelHtml(completedNpc, marketScenarioForSignal(signal), 'outcome', { choice: 'flashSuccess', applied: after - before }) : '';
  const localNpcs = activeNpcs();
  const localCount = localNpcs.filter((npc) => encounterCompleted(npc)).length;
  const finale = isMissionRound && state.worldIndex === 2 && state.dopeRound === DOPE_REWARD_ROUNDS.length && localCount === localNpcs.length && after >= JOURNEY_TARGET;
  const title = finale ? 'The $132 goal is reached in Base Terrain!' : isMissionRound ? `${completedNpc?.shortLabel || 'Flash personality'} logged · ${state.dopeRound}/${DOPE_REWARD_ROUNDS.length}` : 'Optional DOPE card cleared';
  if (finale) {
    state.goalCelebrated = true;
    say('THE $132 JOURNEY GOAL IS REACHED IN BASE TERRAIN! The Solana Sky gate is open.', 10);
  } else {
    say(`Runic: ${completedNpc?.name || 'That flash-loan personality'} explained the local flash-loan lesson. Borrowed ${money(signal.loan)} was repaid; only the fictional ${money(signal.net)} net joined your simulated cash.`, 6);
  }
  const nextRound = DOPE_REWARD_ROUNDS[state.dopeRound];
  const roundNote = state.dopeRound >= DOPE_REWARD_ROUNDS.length
    ? 'All 15 flash practice rounds are complete across Solana Sky, Arbitrum Agua, and Base Terrain.'
    : `Next journey card: check ${nextRound.check}. Revisit a lightning-marked personality for the next flash-loan lesson.`;
  modal.innerHTML = `<div class="modal-kicker">SUCCESSFUL FICTIONAL PRACTICE TRIAL</div><h2>${title}</h2>${completedNpc?.id === 'rook' ? '<div class="lady-encounter"><img class="lady-portrait" src="assets/lady-flash-golden-fox.webp" alt="Lady Solara, the Golden Fox"><p class="lady-quote" data-chatter-voice="lady">“The borrowed amount went home. Only the modeled net joined your simulated bag.”</p></div>' : ''}<p>${dopeSignalCopy(signal)}</p>${runicOutcome}<div class="result-card outcome-card"><b>BEFORE:</b> ${money(before)}<br><b>CHOICE:</b> numeric flash challenge · success<br><b>LOAN REPAID:</b> ${money(signal.loan)} principal<br><b>SIMULATED NET REWARD:</b> <span class="gain-text">+${money(signal.net)}</span><br><b>AFTER:</b> ${money(after)}<br><b>GOAL REMAINING FOR BASE:</b> ${money(remaining)}<br><b>LOCAL MEETINGS:</b> ${localCount}/${localNpcs.length} · <b>JOURNEY ROUNDS:</b> ${state.dopeRound}/${DOPE_REWARD_ROUNDS.length}<br><b>FLASH REWARDS:</b> ${money(state.flashRewards)}</div><p class="sim-note">${finale ? 'The $132 target is achieved at the final kingdom, not required to leave Sky or Agua. These are simulated educational rewards, not historical executed profit or a promise.' : `${roundNote} This one-time game reward never includes borrowed principal.`}</p><button class="action" id="dope-continue">Continue exploring</button>`;
  modal.querySelector('#dope-continue').addEventListener('click', () => {
    closeModal();
    if (nextRound) say(`Runic: ${state.dopeRound}/${DOPE_REWARD_ROUNDS.length} journey flash rounds complete. Revisit a lightning-marked personality for check ${nextRound.check}.`, 5);
  });
}
function studyMovePercent(profile) {
  const netRate = profile.fullExit / 100;
  return ((1 + netRate) * (1 + SIM_FEE) / (1 - SIM_FEE) - 1) * 100;
}
function makeStudyScenario(profile, budget) {
  return {
    id: `study-${profile.token.toLowerCase()}-${budget}`,
    token: profile.token,
    title: `${profile.token} · historical inventory-study profile`,
    budget,
    move: studyMovePercent(profile),
    referenceFull: profile.fullExit * budget / 100,
    referenceShave: profile.shaveExit * budget / 100,
    source: 'October 27 six-hour modeled study; this practice path is a simulation, not a historical execution.',
  };
}
function openInventoryOffer(scenario) {
  state.paused = true;
  updateLedger();
  if (state.completedInventoryTrials.includes(scenario.id)) {
    modal.innerHTML = `<div class="modal-kicker">PRACTICE CONFIGURATION LOGGED</div><h2>No repeat trade</h2><p>This exact inventory challenge was already played. The result remains in your ledger; choose another token or size to practice again.</p><button class="action" id="offer-close">Back to Signal Lab</button>`;
    modal.querySelector('#offer-close').addEventListener('click', () => openSignalLab('inventory'));
    modal.style.display = 'block';
    return;
  }
  const projectedNet = scenario.referenceFull ?? Math.round((scenario.budget * ((1 + scenario.move / 100) * (1 - SIM_FEE) / (1 + SIM_FEE) - 1)) * 100) / 100;
  const projectedExit = scenario.budget + projectedNet;
  const affordable = state.cash + 0.001 >= scenario.budget;
  const encounterNpc = scenario.npcId ? NPCS.find((npc) => npc.id === scenario.npcId) : null;
  modal.innerHTML = `<div class="modal-kicker">${scenario.source.includes('FICTIONAL') ? 'FICTIONAL PRACTICE' : 'INVENTORY STUDY · SIMULATED'}</div><h2>${scenario.title}</h2><p>${scenario.source}</p><div class="scenario-card"><b>Position budget (entry fee included)</b> ${money(scenario.budget)} · estimated entry fee ${money(scenario.budget - scenario.budget / (1 + SIM_FEE))}<br><b>Cash before</b> ${money(state.cash)} · modeled price path ${scenario.move >= 0 ? '+' : ''}${scenario.move.toFixed(2)}%<br><b>Full exit after 0.6% entry + 0.6% exit costs</b> ${money(projectedExit)} · modeled net ${money(projectedNet)}<br>${scenario.referenceShave === undefined ? '' : `<b>Study's separate shave-then-exit comparison for this size</b> ${money(scenario.referenceShave)} (context only; your choice is calculated below)`}</div>${encounterNpc ? runicDuelHtml(encounterNpc, { ...scenario, kind: 'inventory' }) : ''}<p class="sim-note">HOLD keeps the marked inventory open; SELL exits all; SHAVE sells 10% of the original acquired quantity. An open position's price change is unrealized until sold.</p><div class="choice-row"><button class="action" id="inventory-start" ${affordable ? '' : 'disabled'}>Start $${scenario.budget} practice position</button><button class="action secondary-action" id="inventory-cancel">Not now</button></div>${affordable ? '' : '<p class="loss-text">Not enough simulated cash for this budget. Choose a smaller position or close an open position.</p>'}`;
  modal.style.display = 'block';
  modal.querySelector('#inventory-start')?.addEventListener('click', () => beginInventoryPosition(scenario));
  modal.querySelector('#inventory-cancel').addEventListener('click', () => scenario.npcId ? closeModal() : openSignalLab(scenario.isFantasy ? 'fantasy' : 'inventory'));
}
function beginInventoryPosition(scenario) {
  if (state.completedInventoryTrials.includes(scenario.id) || state.cash + 0.001 < scenario.budget) return;
  const before = totalEquity();
  const quantity = scenario.budget / (1 + SIM_FEE);
  state.cash = Math.round((state.cash - scenario.budget) * 100) / 100;
  const holding = {
    id: `position-${scenario.id}`, trialId: scenario.id, token: scenario.token || 'PRACTICE', quantity,
    originalQuantity: quantity, originalBasis: scenario.budget, price: Math.max(0.01, 1 + scenario.move / 100), basisRemaining: scenario.budget,
    move: scenario.move, tick: 0, phase: (scenario.id.length % 5),
  };
  state.holdings.push(holding);
  updateLedger();
  const heldValue = holding.quantity * holding.price;
  const markedPL = heldValue - holding.basisRemaining;
  const encounterNpc = scenario.npcId ? NPCS.find((npc) => npc.id === scenario.npcId) : null;
  const buyLine = pickLine(characterFor().voice.buy);
  modal.innerHTML = `<div class="modal-kicker">POSITION OPEN · PICK YOUR PLAN</div><h2>${scenario.title}</h2><p>Current marked value ${money(heldValue)} · unrealized ${money(markedPL)}. Study profile comparison: full exit ${money(scenario.referenceFull ?? markedPL)}; separate shave-then-exit study ${money(scenario.referenceShave ?? markedPL)}.</p><div class="scenario-card">The position was bought with ${money(scenario.budget)} of existing cash, including the modeled 0.6% entry cost. ${scenario.move >= 0 ? 'The hypothetical price moved up' : 'The hypothetical price moved down'} ${Math.abs(scenario.move).toFixed(2)}%. Now choose how much exposure to keep.</div><div class="character-quote"><b>${characterFor().nickname}</b> · <span data-chatter-voice="${characterFor().id}">${escapeHtml(buyLine)}</span></div>${encounterNpc ? runicDuelHtml(encounterNpc, { ...scenario, kind: 'inventory', unrealizedPL: markedPL }) : ''}<div class="choice-row"><button class="action" data-inventory-choice="hold">HOLD · keep all</button><button class="action" data-inventory-choice="sell">SELL · exit all</button><button class="action" data-inventory-choice="shave">SHAVE 10% of original</button></div><p class="fine-print">SELLING ADDS PROCEEDS AFTER 0.6% EXIT COSTS · HOLD IS NOT AN EXECUTED LOSS</p>`;
  modal.querySelectorAll('[data-inventory-choice]').forEach((button) => button.addEventListener('click', () => resolveInventoryChoice(scenario, holding, button.dataset.inventoryChoice, before)));
}
function sellHoldingSlice(holding, quantity) {
  const soldQuantity = Math.min(holding.quantity, quantity);
  const fractionOfOriginal = soldQuantity / holding.originalQuantity;
  const basis = Math.min(holding.basisRemaining, holding.originalBasis * fractionOfOriginal);
  const gross = soldQuantity * holding.price;
  const exitFee = gross * SIM_FEE;
  const proceeds = gross - exitFee;
  const realized = proceeds - basis;
  state.cash = Math.round((state.cash + proceeds) * 100) / 100;
  state.realizedPL = Math.round((state.realizedPL + realized) * 100) / 100;
  holding.quantity = Math.max(0, holding.quantity - soldQuantity);
  holding.basisRemaining = Math.max(0, holding.basisRemaining - basis);
  if (holding.quantity < 0.000001) state.holdings = state.holdings.filter((item) => item.id !== holding.id);
  return { soldQuantity, basis, gross, exitFee, proceeds, realized };
}
function resolveInventoryChoice(scenario, holding, choice, before) {
  if (state.completedInventoryTrials.includes(scenario.id)) return;
  const encounterNpc = scenario.npcId ? NPCS.find((item) => item.id === scenario.npcId) : null;
  const earnsEncounterPoints = !encounterNpc || !encounterCompleted(encounterNpc);
  let sale = null;
  if (choice === 'sell') sale = sellHoldingSlice(holding, holding.quantity);
  if (choice === 'shave') {
    state.shavedOnce = true;
    sale = sellHoldingSlice(holding, holding.originalQuantity * 0.10);
  }
  state.completedInventoryTrials.push(scenario.id);
  if (scenario.isFantasy) state.completedFantasyChallenges.push(scenario.id);
  if (encounterNpc) logEncounter(encounterNpc);
  if (earnsEncounterPoints) state.points += 25;
  updateLedger();
  const after = totalEquity();
  const change = after - before;
  showMoneyEffect(change);
  logPlayerDecision('inventory-position', choice, scenario.id, before, { token: scenario.token, budget: scenario.budget, npcId: scenario.npcId || null, realizedSlice: sale?.realized ?? null });
  const choiceLabel = choice === 'hold' ? 'HOLD · position remains exposed' : choice === 'sell' ? 'SELL · full position exited' : 'SHAVE 10% of original quantity';
  const resultLine = sale ? `Sold ${sale.soldQuantity.toFixed(3)} units · gross ${money(sale.gross)} · exit fee ${money(sale.exitFee)} · recovered ${money(sale.proceeds)} · realized slice P/L ${money(sale.realized)}` : `No units sold · marked value ${money(inventoryValue())} · unrealized P/L ${money(state.unrealizedPL)} (not an executed loss)`;
  const runicOutcome = encounterNpc ? runicDuelHtml(encounterNpc, { ...scenario, kind: 'inventory' }, 'outcome', { choice, change, soldQuantity: sale?.soldQuantity ?? 0, proceeds: sale?.proceeds ?? 0, exitFee: sale?.exitFee ?? 0, realized: sale?.realized ?? 0, unrealizedPL: state.unrealizedPL }) : '';
  const characterKey = change > 0 ? 'win' : change < 0 ? 'lose' : choice;
  const characterLine = pickLine(characterFor().voice[characterKey], pickLine(characterFor().voice.analyze));
  modal.innerHTML = `<div class="modal-kicker">SIMULATED POSITION RESULT${earnsEncounterPoints ? ' · +25 VIRTUAL POINTS' : ' · REPEAT PRACTICE · NO BONUS POINTS'}</div><h2>${choice === 'hold' ? 'Exposure retained' : choice === 'sell' ? 'Position sold' : 'A tenth shaved into cash'}</h2><p>${resultLine}</p><div class="character-quote"><b>${characterFor().nickname}</b> · <span data-chatter-voice="${characterFor().id}">${escapeHtml(characterLine)}</span></div>${runicOutcome}<div class="result-card outcome-card"><b>BEFORE:</b> ${money(before)}<br><b>CHOICE:</b> ${choiceLabel}<br><b>SIMULATED EQUITY CHANGE:</b> <span class="${change >= 0 ? 'gain-text' : 'loss-text'}">${money(change)}</span><br><b>AFTER:</b> ${money(after)}<br><b>GOAL REMAINING:</b> ${money(Math.max(0, JOURNEY_TARGET - after))}<br><b>CASH:</b> ${money(state.cash)} · <b>OWNED INVENTORY:</b> ${money(state.ownedInventory)}<br><b>REALIZED P/L:</b> ${money(state.realizedPL)} · <b>UNREALIZED P/L:</b> ${money(state.unrealizedPL)}</div><p class="sim-note">A held position remains open and can move with later simulated market ticks in the Signal Lab. Costs are modeled consistently at 0.6% on entry and exit.</p><button class="action" id="inventory-result-close">Continue exploring</button>`;
  modal.querySelector('#inventory-result-close').addEventListener('click', closeModal);
}
function closeHolding(holdingId) {
  const holding = state.holdings.find((item) => item.id === holdingId);
  if (!holding) return;
  const before = totalEquity();
  const result = sellHoldingSlice(holding, holding.quantity);
  updateLedger();
  logPlayerDecision('position-exit', 'sell', holding.trialId || holding.id, before, { token: holding.token, gross: result.gross, exitFee: result.exitFee });
  showMoneyEffect(totalEquity() - before);
  modal.innerHTML = `<div class="modal-kicker">SIMULATED EXIT · MARKET TICK ${holding.tick}</div><h2>${holding.token} position closed</h2><div class="result-card">Gross sale ${money(result.gross)}<br>0.6% exit cost ${money(result.exitFee)}<br>Cash recovered ${money(result.proceeds)}<br>Realized P/L ${money(result.realized)}<br>New simulated equity ${money(totalEquity())}</div><button class="action" id="close-position-lab">Manage positions</button>`;
  modal.querySelector('#close-position-lab').addEventListener('click', () => openSignalLab('positions'));
}
function advanceMarketTick() {
  if (!state.holdings.length) return;
  const before = totalEquity();
  const path = [2.2, -1.4, 0.8, -2.5, 1.1];
  for (const holding of state.holdings) {
    const movement = path[(holding.tick + holding.phase) % path.length];
    holding.price = Math.max(0.01, holding.price * (1 + movement / 100));
    holding.tick += 1;
  }
  updateLedger();
  const change = totalEquity() - before;
  if (change !== 0) showMoneyEffect(change);
  say(`Runic: Market tick advanced. Open positions changed ${money(change)} on paper; nothing is realized until you sell.`, 6);
  openSignalLab('positions');
}
function calculateFlashNet(loan, spreadPercent, percentageCostPercent, fixedGas) {
  return Math.round((loan * (spreadPercent - percentageCostPercent) / 100 - fixedGas) * 100) / 100;
}
function finishSafeReview(id, source, title) {
  if (source === 'signal' ? state.completedSignalCards.includes(id) : state.completedFantasyChallenges.includes(id)) return;
  if (source === 'signal') state.completedSignalCards.push(id); else state.completedFantasyChallenges.push(id);
  state.points += 15;
  state.rugThreads = (state.rugThreads || 0) + 1;
  state.shields = Math.min(3, state.shields + 1);
  updateHud();
  burst(state.player.x, state.player.y, 'flame');
  modal.innerHTML = `<div class="modal-kicker">RISK CHECK CLEARED · +15 VIRTUAL POINTS</div><h2>${title} spotted</h2><p>Correctly rejecting an unsupported or thin-liquidity quote did not add its displayed flash profit to your bag.</p><div class="result-card">Simulated bag ${money(totalEquity())}<br>Protective shields ${state.shields}/3<br>Collectible rug threads ${state.rugThreads}</div><p class="sim-note">Runic: <span data-chatter-voice="runic">“A giant quote without useful depth is a warning, not money in your pocket.”</span></p><button class="action" id="safe-review-close">Continue exploring</button>`;
  modal.querySelector('#safe-review-close').addEventListener('click', closeModal);
}
function openRecordedDopePractice(signal, optional = false) {
  if (!optional) { openDopeChallenge(); return; }
  if (state.completedSignalCards.includes(signal.id)) {
    modal.innerHTML = `<div class="modal-kicker">CARD ALREADY LOGGED</div><h2>One payout per screen</h2><p>This recorded card has already been resolved. You can inspect the indicative figures, but it cannot pay again.</p><button class="action" id="logged-card-close">Back to Signal Lab</button>`;
    modal.querySelector('#logged-card-close').addEventListener('click', () => openSignalLab('signals', 'DOPE'));
    return;
  }
  const missionIndex = DOPE_REWARD_ROUNDS.findIndex((round) => round.id === signal.id);
  if (missionIndex >= state.dopeRound && missionIndex >= 0) {
    modal.innerHTML = `<div class="modal-kicker">FIRST $30 MISSION CARD</div><h2>Round order matters</h2><p>This card is part of the 14-round Solana Sky sequence. Continue the next round with Spark to keep the $31.77 path ordered.</p><button class="action" id="mission-card-go">Go to current Spark round</button>`;
    modal.querySelector('#mission-card-go').addEventListener('click', () => {
      const spark = activeNpcs().find(npc => npc.id === 'spark' && !encounterCompleted(npc));
      openDopeChallenge(spark || null);
    });
    return;
  }
  state.paused = true;
  modal.innerHTML = `<div class="modal-kicker">OPTIONAL RECORDED DOPE CARD</div><h2>Check ${signal.check} · hypothetical loan ${money(signal.loan)}</h2><p>${dopeSignalCopy(signal)}</p><div class="scenario-card">If the numerical practice trial succeeds, only ${money(signal.net)} estimated net is added. The ${money(signal.loan)} borrowed principal is repaid and is never counted as income.</div><div class="choice-row"><button class="action" id="optional-dope-try">Try numeric challenge</button><button class="action secondary-action" id="optional-dope-back">Back</button></div>`;
  modal.querySelector('#optional-dope-try').addEventListener('click', () => openDopeQuiz(signal, false));
  modal.querySelector('#optional-dope-back').addEventListener('click', () => openSignalLab('signals', 'DOPE'));
}
function openRecordedSignal(signal) {
  state.paused = true;
  if (signal.family === 'DOPE') { openRecordedDopePractice(signal, true); return; }
  const already = state.completedSignalCards.includes(signal.id);
  const warning = signal.family === 'ORE'
    ? 'GHOST QUOTE: the source selling pool reported zero daily volume. The large positive-looking estimate may not be executable at the displayed price.'
    : 'PHANTOM POOL: the source pool had very low trading volume. Investigate available depth, slippage, and whether a sale could actually fill.';
  modal.innerHTML = `<div class="modal-kicker">${signal.family === 'ORE' ? 'ORE · GHOST QUOTE' : 'ELSA · PHANTOM POOL'} · RECORDED SCREEN</div><h2>Check ${signal.check} · ${money(signal.loan)} hypothetical loan</h2><div class="scenario-card"><b>Displayed estimated net:</b> <span class="gain-text">+${money(signal.net)}</span><br><b>Reliability clue:</b> ${warning}<br><br>Indicative screening estimate only—not an executed swap, verified return, or guaranteed fill.</div>${already ? '<p class="sim-note">This card has already been logged; its XP and safety reward cannot be earned twice.</p>' : '<p>What is the safer practice choice?</p><div class="choice-row"><button class="action" id="signal-reject">INVESTIGATE & REJECT</button><button class="action secondary-action" id="signal-trust">TRUST QUOTE</button></div>'}<button class="action" id="signal-back">Back to Signal Lab</button>`;
  if (!already) {
    modal.querySelector('#signal-reject').addEventListener('click', () => finishSafeReview(signal.id, 'signal', signal.family === 'ORE' ? 'Ghost quote' : 'Thin pool'));
    modal.querySelector('#signal-trust').addEventListener('click', () => {
      if (state.completedSignalCards.includes(signal.id)) return;
      state.completedSignalCards.push(signal.id);
      const before = totalEquity();
      const fee = Math.min(state.cash, signal.loan * 0.012);
      state.cash = Math.round((state.cash - fee) * 100) / 100;
      state.realizedPL = Math.round((state.realizedPL - fee) * 100) / 100;
      updateLedger(); showMoneyEffect(totalEquity() - before);
      modal.innerHTML = `<div class="modal-kicker">SIMULATED WARNING · NO QUOTE PROFIT CREDITED</div><h2>The ghost quote did not fill</h2><p>The screen's ${money(signal.net)} potential was never added. This practice attempt only models a ${money(fee)} route/attempt cost because the pool has no useful volume evidence.</p><div class="result-card">Before ${money(before)}<br>After ${money(totalEquity())}<br>Goal remaining ${money(Math.max(0, JOURNEY_TARGET - totalEquity()))}</div><p class="sim-note">Runic: <span data-chatter-voice="runic">“Displayed price isn't proof of an executable sale. Check volume and depth first.”</span></p><button class="action" id="bad-quote-close">Continue</button>`;
      modal.querySelector('#bad-quote-close').addEventListener('click', closeModal);
    });
  }
  modal.querySelector('#signal-back').addEventListener('click', () => openSignalLab('signals', signal.family));
  modal.style.display = 'block';
}
function openFantasyChallenge(challenge) {
  state.paused = true;
  if (challenge.kind === 'inventory') {
    openInventoryOffer({
      id: challenge.id, token: challenge.name, title: `${challenge.name} · fictional market path ${challenge.variant}`,
      budget: challenge.budget, move: challenge.move, referenceFull: null, referenceShave: null,
      source: 'FICTIONAL PRACTICE · invented price path, not historical data.', isFantasy: true,
    });
    return;
  }
  if (challenge.kind === 'flash') {
    if (state.completedFantasyChallenges.includes(challenge.id)) {
      modal.innerHTML = `<div class="modal-kicker">FICTIONAL PRACTICE CARD LOGGED</div><h2>No repeat reward</h2><p>This exact flash calculation has already been completed.</p><button class="action" id="fantasy-logged-close">Back to Lab</button>`;
      modal.querySelector('#fantasy-logged-close').addEventListener('click', () => openSignalLab('fantasy'));
      modal.style.display = 'block'; return;
    }
    const net = calculateFlashNet(challenge.budget, challenge.move, challenge.percentageCost, challenge.fixedGas);
    modal.innerHTML = `<div class="modal-kicker">FICTIONAL PRACTICE · ${challenge.name}</div><h2>Calculate the net, not the loan</h2><div class="scenario-card">Loan ${money(challenge.budget)} × (${challenge.move.toFixed(2)}% spread − ${challenge.percentageCost.toFixed(2)}% percentage costs) − ${money(challenge.fixedGas)} fixed gas<br><b>Net = ${money(challenge.budget)} × (${(challenge.move - challenge.percentageCost).toFixed(2)} / 100) − ${money(challenge.fixedGas)} = ${money(net)}</b><br>Principal is repaid, never credited as wealth.</div><div class="choice-row"><button class="action" id="fantasy-flash-try">${net >= 0 ? 'TRY PRACTICE TRADE' : 'TRY RISKY PRACTICE TRADE'}</button><button class="action secondary-action" id="fantasy-flash-decline">DECLINE</button></div><p class="fine-print">INVENTED EQUATION · NOT A REAL MARKET OR LOAN</p>`;
    modal.querySelector('#fantasy-flash-try').addEventListener('click', () => {
      if (state.completedFantasyChallenges.includes(challenge.id)) return;
      state.completedFantasyChallenges.push(challenge.id);
      const before = totalEquity();
      const applied = net >= 0 ? Math.min(net, Math.max(0, 10000 - state.cash)) : -Math.min(state.cash, Math.abs(net));
      state.cash = Math.round((state.cash + applied) * 100) / 100;
      state.flashRewards = Math.round((state.flashRewards + applied) * 100) / 100;
      state.realizedPL = Math.round((state.realizedPL + applied) * 100) / 100;
      state.points += 15;
      updateLedger(); showMoneyEffect(totalEquity() - before);
      modal.innerHTML = `<div class="modal-kicker">FICTIONAL PRACTICE RESULT</div><h2>${net >= 0 ? 'Only the surplus joined cash' : 'The modeled costs outweighed the spread'}</h2><div class="result-card">Before ${money(before)}<br>Loan repaid ${money(challenge.budget)} principal<br>Simulated net change ${money(applied)}<br>After ${money(totalEquity())}<br>Goal remaining ${money(Math.max(0, JOURNEY_TARGET - totalEquity()))}</div><p class="sim-note">The loan principal was never credited to your bag. A negative outcome is shown in red with costs visible.</p><button class="action" id="fantasy-flash-close">Continue</button>`;
      modal.querySelector('#fantasy-flash-close').addEventListener('click', closeModal);
    });
    modal.querySelector('#fantasy-flash-decline').addEventListener('click', () => {
      state.completedFantasyChallenges.push(challenge.id); state.points += 10;
      modal.innerHTML = `<div class="modal-kicker">PRACTICE DECLINED</div><h2>Bag protected</h2><p>You passed on this fictional calculation. Net estimate was ${money(net)}; declining created no cash movement and no principal was borrowed.</p><button class="action" id="fantasy-decline-close">Continue</button>`;
      modal.querySelector('#fantasy-decline-close').addEventListener('click', closeModal);
    });
    modal.style.display = 'block'; return;
  }
  const isCasino = challenge.kind === 'casino';
  const risk = isCasino ? 'RUG CASINO · fictional odds puzzle' : challenge.kind === 'ghost' ? 'ORE · ghost quote with zero reported sell volume' : 'ELSA · thin-liquidity phantom pool';
  const potential = challenge.kind === 'ghost' || challenge.kind === 'phantom' ? challenge.move : 0;
  const already = state.completedFantasyChallenges.includes(challenge.id);
  const casinoEV = isCasino ? challenge.budget * (challenge.move * 0.20 - (1 - challenge.move) - challenge.percentageCost / 100) : 0;
  modal.innerHTML = `<div class="modal-kicker">FICTIONAL PRACTICE · ${risk}</div><h2>${challenge.name} · case ${challenge.variant}</h2><div class="scenario-card">${isCasino ? `Entry ${money(challenge.budget)} · stated win odds ${(challenge.move * 100).toFixed(0)}% · win gains 20% of stake · loss forfeits stake · modeled cost ${challenge.percentageCost.toFixed(2)}%. Expected value = ${money(casinoEV)}.` : `A screen flashes a potential net of +${money(potential)} for a ${money(challenge.budget)} hypothetical position. This is not verified. ${challenge.kind === 'ghost' ? 'The source pool reports zero daily volume.' : 'The selling pool is thin; depth and execution are unconfirmed.'}`}</div>${already ? '<p class="sim-note">This fictional case was already resolved.</p>' : `<div class="choice-row"><button class="action" id="fantasy-safe">${isCasino ? 'DECLINE NEGATIVE EXPECTED VALUE' : 'INVESTIGATE & REJECT'}</button><button class="action secondary-action" id="fantasy-risk">${isCasino ? 'SIMULATE ONE ROUND' : 'TRUST THE DISPLAYED QUOTE'}</button></div>`}<button class="action" id="fantasy-back">Back to fictional challenges</button>`;
  if (!already) {
    modal.querySelector('#fantasy-safe').addEventListener('click', () => finishSafeReview(challenge.id, 'fantasy', challenge.name));
    modal.querySelector('#fantasy-risk').addEventListener('click', () => {
      if (state.completedFantasyChallenges.includes(challenge.id)) return;
      state.completedFantasyChallenges.push(challenge.id);
      const before = totalEquity();
      let delta;
      if (isCasino) {
        const won = challenge.variant === 2 && challenge.move >= 0.65;
        const cost = challenge.budget * challenge.percentageCost / 100;
        delta = won ? challenge.budget * 0.20 - cost : -challenge.budget - cost;
      } else delta = -Math.min(state.cash, challenge.budget * 0.012);
      state.cash = Math.round((state.cash + delta) * 100) / 100;
      state.realizedPL = Math.round((state.realizedPL + delta) * 100) / 100;
      updateLedger(); showMoneyEffect(totalEquity() - before);
      modal.innerHTML = `<div class="modal-kicker">FICTIONAL OUTCOME · NO REAL MONEY</div><h2>${delta >= 0 ? 'Simulated round win' : 'A costly practice lesson'}</h2><p>${isCasino ? `One stated-odds teaching sample resolved ${delta >= 0 ? 'in the winning branch' : 'in the losing branch'}.` : 'The quote was not treated as a sale; only the simulated attempt cost was charged. No displayed spread was credited.'}</p><div class="result-card">Simulated change ${money(delta)}<br>New equity ${money(totalEquity())}<br>Goal remaining ${money(Math.max(0, JOURNEY_TARGET - totalEquity()))}</div><button class="action" id="fantasy-risk-close">Continue</button>`;
      modal.querySelector('#fantasy-risk-close').addEventListener('click', closeModal);
    });
  }
  modal.querySelector('#fantasy-back').addEventListener('click', () => openSignalLab('fantasy'));
  modal.style.display = 'block';
}
function openSignalLab(tab = 'signals', family = 'DOPE') {
  state.paused = true;
  const tabs = [['signals', '113 FLASH CARDS'], ['inventory', 'INVENTORY STUDY'], ['fantasy', 'FICTIONAL PRACTICE'], ['positions', 'OPEN POSITIONS']];
  const tabButtons = tabs.map(([id, label]) => `<button class="lab-tab ${tab === id ? 'selected' : ''}" data-lab-tab="${id}">${label}</button>`).join('');
  let body = '';
  if (tab === 'signals') {
    const selectedFamily = FLASH_SIGNALS[family] ? family : 'DOPE';
    const filters = ['DOPE', 'ORE', 'ELSA'].map((name) => `<button class="lab-filter ${selectedFamily === name ? 'selected' : ''}" data-family="${name}">${name} · ${FLASH_SIGNALS[name].length}</button>`).join('');
    const records = FLASH_SIGNALS[selectedFamily];
    body = `<p class="sim-note">All 113 recorded cards are indicative screening estimates, not actual swap profits. DOPE has positive-looking practice screens; ORE showed zero reported sell volume; ELSA showed thin liquidity.</p><div class="choice-row lab-filters">${filters}</div><div class="signal-grid">${records.map((signal) => `<button class="signal-card ${state.completedSignalCards.includes(signal.id) ? 'logged' : ''}" data-signal-id="${signal.id}"><b>${signal.family} · CHECK ${signal.check}</b><span>Loan ${money(signal.loan)} · estimated net <strong class="${signal.family === 'DOPE' ? 'gain-text' : 'warning-text'}">${signal.net >= 0 ? '+' : ''}${money(signal.net)}</strong></span><small>${state.completedSignalCards.includes(signal.id) ? 'PRACTICE CARD LOGGED' : 'INDICATIVE SCREEN · TAP TO REVIEW'}</small></button>`).join('')}</div>`;
  } else if (tab === 'inventory') {
    body = `<p class="sim-note">October 27 modeled six-hour study profiles for a $100 position. These are not actual cash returns. Each button scales the profile into a distinct simulated position; the selected HOLD / SELL / SHAVE decision calculates live fees and ledger impact. Entry and exit fee: 0.6% each.</p><div class="inventory-list">${TOKEN_STUDY.map((profile) => `<article class="study-row"><div><b>${profile.token}</b><span>Study full exit ${money(profile.fullExit)} · shave-then-exit ${money(profile.shaveExit)}</span></div><div class="budget-grid">${INVENTORY_BUDGETS.map((budget) => `<button class="budget-button" data-study-token="${profile.token}" data-budget="${budget}" ${state.completedInventoryTrials.includes(`study-${profile.token.toLowerCase()}-${budget}`) ? 'disabled' : ''}>$${budget}</button>`).join('')}</div></article>`).join('')}</div>`;
  } else if (tab === 'fantasy') {
    body = `<p class="sim-note">${FANTASY_CHALLENGES.length} invented practice cases · each marked FICTIONAL PRACTICE. Numeric moves, fees, and odds are shown before any choice; no challenge models a real trade.</p><div class="fantasy-grid">${FANTASY_CHALLENGES.map((challenge) => {
      const detail = challenge.kind === 'flash' ? `loan ${money(challenge.budget)} · ${challenge.move.toFixed(2)}% spread` : challenge.kind === 'inventory' ? `$${challenge.budget} · ${challenge.move >= 0 ? '+' : ''}${challenge.move}% path` : challenge.kind === 'casino' ? `${(challenge.move * 100).toFixed(0)}% odds · $${challenge.budget}` : `$${challenge.budget} · quote +${money(challenge.move)}`;
      return `<button class="fantasy-card ${state.completedFantasyChallenges.includes(challenge.id) || state.completedInventoryTrials.includes(challenge.id) ? 'logged' : ''}" data-fantasy-id="${challenge.id}"><b>${challenge.name} · ${challenge.variant}</b><span>${detail}</span><small>FICTIONAL PRACTICE</small></button>`;
    }).join('')}</div>`;
  } else {
    const positions = state.holdings.length ? state.holdings.map((holding) => `<article class="position-card"><b>${holding.token}</b><span>${holding.quantity.toFixed(3)} units · mark ${money(holding.quantity * holding.price)} · unrealized ${money(holding.quantity * holding.price - holding.basisRemaining)} · tick ${holding.tick}</span><button class="action small-action" data-close-holding="${holding.id}">SELL REMAINING</button></article>`).join('') : '<div class="scenario-card">No open positions. Start a simulated position from Inventory Study or Fictional Practice.</div>';
    body = `<p class="sim-note">Open holdings are marked to the simulated price, not realized cash. Advance a fictional market tick to see unrealized value move; sell only when you choose.</p>${positions}<div class="choice-row"><button class="action" id="advance-tick" ${state.holdings.length ? '' : 'disabled'}>ADVANCE SIMULATED MARKET TICK</button></div>`;
  }
  modal.innerHTML = `<div class="modal-kicker">FLASH SIGNAL LAB · ${Object.values(FLASH_SIGNALS).flat().length} RECORDED CARDS · 15 STUDY FAMILIES · ${FANTASY_CHALLENGES.length} FICTIONAL CASES</div><h2>Research before you ride</h2><div class="lab-tabs">${tabButtons}</div><div class="lab-content">${body}</div><div class="fine-print">SIMULATED EDUCATION ONLY · NO WALLET · NO REAL TRANSACTIONS · NO PROFIT PROMISES</div><button class="action" id="lab-close">Back to the world</button>`;
  modal.style.display = 'block';
  modal.querySelectorAll('[data-lab-tab]').forEach((button) => button.addEventListener('click', () => openSignalLab(button.dataset.labTab, selectedFamilyForLab(tab, family))));
  modal.querySelectorAll('[data-family]').forEach((button) => button.addEventListener('click', () => openSignalLab('signals', button.dataset.family)));
  modal.querySelectorAll('[data-signal-id]').forEach((button) => button.addEventListener('click', () => {
    const signal = Object.values(FLASH_SIGNALS).flat().find((item) => item.id === button.dataset.signalId);
    if (signal) openRecordedSignal(signal);
  }));
  modal.querySelectorAll('[data-study-token]').forEach((button) => button.addEventListener('click', () => {
    const profile = TOKEN_STUDY.find((item) => item.token === button.dataset.studyToken);
    if (profile) openInventoryOffer(makeStudyScenario(profile, Number(button.dataset.budget)));
  }));
  modal.querySelectorAll('[data-fantasy-id]').forEach((button) => button.addEventListener('click', () => {
    const challenge = FANTASY_CHALLENGES.find((item) => item.id === button.dataset.fantasyId);
    if (challenge) openFantasyChallenge(challenge);
  }));
  modal.querySelectorAll('[data-close-holding]').forEach((button) => button.addEventListener('click', () => closeHolding(button.dataset.closeHolding)));
  modal.querySelector('#advance-tick')?.addEventListener('click', advanceMarketTick);
  modal.querySelector('#lab-close').addEventListener('click', closeModal);
}
function selectedFamilyForLab(tab, family) { return tab === 'signals' ? family : 'DOPE'; }
function inspectFlashResearch(npc) {
  state.flashInspected = true;
  state.paused = true;
  modal.innerHTML = `<div class="modal-kicker">FLASH INSPECTOR · ${currentTheme().name}</div><h2>Trace the whole transaction</h2><div class="scenario-card"><b>${npc.name}</b><br>${FLASH_LAND_LESSONS[currentTheme().key]}<br><br><b>Key check</b><br>Identify the liquidity source, route, modeled costs, failure conditions, and same-transaction repayment. Principal never becomes owned wealth.</div><p class="sim-note">This is a hypothetical learning scenario—not a real loan, trade, chain transaction, or return.</p><button class="action" id="research-close">Record lesson & continue</button>`;
  modal.style.display = 'block';
  modal.querySelector('#research-close').addEventListener('click', () => { closeModal(); say(`Runic: ${currentTheme().name} lesson recorded. Borrowed capital is not yours, and repayment terms matter.`, 5); });
}
function openWolfEncounter(npc) {
  const signal = FLASH_SIGNALS.ORE[0];
  state.paused = true;
  const cardId = `wolf-ghost-${state.worldIndex}`;
  const completed = encounterCompleted(npc);
  modal.innerHTML = `<div class="modal-kicker">TRICKSTER COVE · GHOST QUOTE</div><h2>Wolfe's ${money(signal.net)} promise</h2><p>“Look at that dazzling estimated net!” Wolfe grins. Runic checks the source: the selling pool reported <b>zero daily volume</b>.</p><div class="scenario-card"><b>Hypothetical loan:</b> ${money(signal.loan)}<br><b>Displayed estimate:</b> +${money(signal.net)}<br><b>Evidence warning:</b> no meaningful reported selling volume. The quote may not be executable; the displayed gain is not bag money.</div>${completed ? '<p class="sim-note">Wolfe’s event is already logged for this kingdom.</p>' : '<div class="choice-row"><button class="action" id="wolf-reject">INVESTIGATE & REJECT</button><button class="action secondary-action" id="wolf-trust">TRUST THE QUOTE</button></div>'}<button class="action" id="wolf-close">Continue</button>`;
  modal.style.display = 'block';
  if (!completed) {
    modal.querySelector('#wolf-reject').addEventListener('click', () => {
      if (!encounterCompleted(npc)) {
        logEncounter(npc); state.deceptiveSignalSpotted = true;
        state.points += 25; state.shields = Math.min(3, state.shields + 1); state.rugThreads = (state.rugThreads || 0) + 1;
      }
      updateHud();
      modal.innerHTML = `<div class="modal-kicker">TRICKSTER SIGNAL SPOTTED · +25 POINTS</div><h2>Wolfe's ghost quote rejected</h2><p>The ${money(signal.net)} displayed estimate did not enter your bag. You earned a protective shield, a rug thread, and practice XP for checking liquidity.</p><div class="result-card">Bag ${money(totalEquity())}<br>Cash ${money(state.cash)} · owned inventory ${money(state.ownedInventory)}<br>Shields ${state.shields}/3 · Rug threads ${state.rugThreads}</div><button class="action" id="wolf-result-close">Continue</button>`;
      modal.querySelector('#wolf-result-close').addEventListener('click', closeModal);
    });
    modal.querySelector('#wolf-trust').addEventListener('click', () => {
      const before = totalEquity();
      const fee = Math.min(state.cash, signal.loan * 0.012);
      state.cash = Math.round((state.cash - fee) * 100) / 100;
      state.realizedPL = Math.round((state.realizedPL - fee) * 100) / 100;
      logEncounter(npc); state.points += 10;
      state.deceptiveSignalSpotted = true; updateLedger(); showMoneyEffect(totalEquity() - before);
      modal.innerHTML = `<div class="modal-kicker">SIMULATED LOSS · NO QUOTE PROFIT CREDITED</div><h2>The ghost pool could not support the quote</h2><p>The displayed ${money(signal.net)} was never treated as a fill. The fictional attempt only models a ${money(fee)} failed-route cost.</p><div class="result-card">Before ${money(before)}<br>After ${money(totalEquity())}<br>Goal remaining ${money(Math.max(0, JOURNEY_TARGET - totalEquity()))}</div><p class="sim-note">Runic: <span data-chatter-voice="runic">“Check available volume before trusting a beautiful quote.”</span></p><button class="action" id="wolf-result-close">Continue</button>`;
      modal.querySelector('#wolf-result-close').addEventListener('click', closeModal);
    });
  }
  modal.querySelector('#wolf-close')?.addEventListener('click', closeModal);
}
function openLadyFlashEncounter(npc) {
  setMusicScene('boss');
  const signal = DOPE_REWARD_ROUNDS[0];
  const alreadyPlayed = state.completedSignalCards.includes(signal.id);
  const logLocalEncounter = () => {
    if (!encounterCompleted(npc)) logEncounter(npc);
  };
  if (state.ladyFlashResolved) {
    logLocalEncounter();
    modal.innerHTML = `<div class="modal-kicker">LADY SOLARA ⚡ · THE GOLDEN FOX</div><div class="lady-encounter"><img class="lady-portrait" src="assets/lady-flash-golden-fox.webp" alt="Lady Solara, the Golden Fox"><p class="lady-quote" data-chatter-voice="lady">“We’ve already logged our lesson, darling. One signal, one reward—then onward to new discoveries.”</p></div><h2>Encounter already resolved</h2><div class="lady-stats">This kingdom’s event is logged. Your one-time Lady Solara reward and points cannot be repeated.<br><b>Simulated bag:</b> ${money(totalEquity())} · <b>Virtual points:</b> ${state.points}</div><button class="action" id="lady-already-close">Continue exploring</button>`;
    modal.style.display = 'block';
    saveGame();
    modal.querySelector('#lady-already-close').addEventListener('click', closeModal);
    return;
  }
  if (alreadyPlayed) {
    state.ladyFlashResolved = true;
    logLocalEncounter();
    state.points += 5;
    modal.innerHTML = `<div class="modal-kicker">LADY SOLARA ⚡ · THE GOLDEN FOX</div><div class="lady-encounter"><img class="lady-portrait" src="assets/lady-flash-golden-fox.webp" alt="Lady Solara, the Golden Fox"><p class="lady-quote" data-chatter-voice="lady">“The first card has already had its moment, darling. No second payout—but you did remember to check before borrowing.”</p></div><h2>One screen, one reward</h2><div class="lady-stats">Your first $100 flash screen is already logged. Nothing is added to cash again.<br><b>Simulated bag:</b> ${money(totalEquity())} · <b>One-time event bonus:</b> +5 virtual points</div><button class="action" id="lady-already-close">Continue exploring</button>`;
    modal.style.display = 'block';
    saveGame();
    modal.querySelector('#lady-already-close').addEventListener('click', closeModal);
    return;
  }
  modal.innerHTML = `<div class="modal-kicker">SOLANA SKY · SPECIAL FLASHER ENCOUNTER</div><h2>LADY SOLARA ⚡ — THE GOLDEN FOX</h2><div class="lady-encounter"><img class="lady-portrait" src="assets/lady-flash-golden-fox.webp" alt="Lady Solara, the Golden Fox"><p class="lady-quote" data-chatter-voice="lady">“Well, well. A Rookie Hunter with a hundred dollars. Let’s see whether you know how to borrow money without losing your own.”</p></div><div class="lady-stats"><span><b>SIMULATED OWNED EQUITY</b> ${money(totalEquity())}</span><span><b>HYPOTHETICAL FLASH LOAN</b> ${money(signal.loan)}</span><span><b>POTENTIAL NET REWARD</b> <span class="gain-text">+${money(signal.net)}</span></span></div><p class="sim-note">The principal must be repaid. Only the indicative net may be credited to the game after the existing numeric practice challenge.</p><div class="choice-row"><button class="action" id="lady-inspect">INSPECT FLASH</button><button class="action" id="lady-try">TRY PRACTICE TRADE</button><button class="action secondary-action" id="lady-decline">DECLINE</button></div><div class="fine-print">RECORDED SCREEN · HYPOTHETICAL · NOT AN EXECUTABLE TRADE OR GUARANTEED RETURN</div>`;
  modal.style.display = 'block';
  const missionRound = state.dopeRound === 0 && DOPE_REWARD_ROUNDS[0]?.id === signal.id;
  modal.querySelector('#lady-inspect').addEventListener('click', () => {
    state.flashInspected = true;
    saveGame();
    modal.innerHTML = `<div class="modal-kicker">LADY SOLARA ⚡ · INSPECT THE ROUTE</div><h2>Follow the borrowed hundred</h2><div class="lady-encounter"><img class="lady-portrait" src="assets/lady-flash-golden-fox.webp" alt="Lady Solara, the Golden Fox"><p class="lady-quote" data-chatter-voice="lady">“Borrow it, route it, repay it. If you can’t explain the exit, you don’t understand the entrance.”</p></div><div class="lady-stats"><b>LOAN PRINCIPAL</b> ${money(signal.loan)} · returned in full<br><b>MODELED COSTS</b> already reflected in the card’s estimated net<br><b>ONLY POSSIBLE PRACTICE SURPLUS</b> ${money(signal.net)}<br>The $100 principal never becomes owned wealth.</div><div class="choice-row"><button class="action" id="lady-inspect-try">Take the numeric challenge</button><button class="action secondary-action" id="lady-inspect-back">Back to Lady Solara</button></div>`;
    modal.querySelector('#lady-inspect-try').addEventListener('click', () => openDopeQuiz(signal, missionRound, npc.id));
    modal.querySelector('#lady-inspect-back').addEventListener('click', () => openLadyFlashEncounter(npc));
  });
  modal.querySelector('#lady-try').addEventListener('click', () => openDopeQuiz(signal, missionRound, npc.id));
  modal.querySelector('#lady-decline').addEventListener('click', () => {
    state.ladyFlashResolved = true;
    logLocalEncounter();
    state.points += 5;
    saveGame();
    modal.innerHTML = `<div class="modal-kicker">LADY SOLARA ⚡ · BAG PROTECTED</div><div class="lady-encounter"><img class="lady-portrait" src="assets/lady-flash-golden-fox.webp" alt="Lady Solara, the Golden Fox"><p class="lady-quote" data-chatter-voice="lady">“A pass is a choice too. Keep your capital safe until you’re ready to show your work.”</p></div><h2>Practice declined</h2><p>No principal was borrowed, no estimated gain was credited, and your simulated cash stayed at ${money(state.cash)}. You earned one-time 5 virtual points for making a deliberate choice.</p><button class="action" id="lady-decline-close">Continue exploring</button>`;
    modal.querySelector('#lady-decline-close').addEventListener('click', closeModal);
  });
}
function openNpcPaperPractice(npc, profile) {
  state.paused = true;
  const options = [['hold', 'HOLD · keep the plan'], ['sell', 'SELL · exit the example'], ['shave', 'SHAVE · trim 10%']];
  modal.innerHTML = `<div class="modal-kicker">${currentTheme().name} · NO-COST PAPER PRACTICE</div><h2>Plan a ${profile.token} trade</h2><p class="npc-dialogue" data-chatter-voice="${npc.id}">${npc.pitch}</p><div class="scenario-card"><b>Paper-trade prompt</b><br>${npc.hint}<br><br>Choose how you would manage the example. This practice does not buy inventory or change your simulated cash or bag.</div>${runicDuelHtml(npc, { kind: 'paper', budget: 100, referenceFull: profile.fullExit, move: studyMovePercent(profile) })}<div class="choice-row">${options.map(([choice, label]) => `<button class="action" data-paper-choice="${choice}">${label}</button>`).join('')}</div><button class="action secondary-action" id="paper-practice-cancel">Back to trade sizes</button>`;
  modal.style.display = 'block';
  modal.querySelectorAll('[data-paper-choice]').forEach((button) => button.addEventListener('click', () => {
    const firstEncounter = !encounterCompleted(npc);
    if (firstEncounter) {
      logEncounter(npc);
      state.points += ENCOUNTER_REWARD;
    }
    const choice = button.dataset.paperChoice;
    const choiceLabel = options.find(([id]) => id === choice)?.[1] || 'Review the example';
    const completedCount = activeNpcs().filter((item) => encounterCompleted(item)).length;
    saveGame();
    updateHud();
    logPlayerDecision('paper-practice', choice, `${npc.id}-${profile.token}`, totalEquity(), { npcId: npc.id, token: profile.token, noPositionOpened: true });
    modal.innerHTML = `<div class="modal-kicker">PAPER TRADE COMPLETE${firstEncounter ? ' · +25 VIRTUAL POINTS' : ' · REPLAY'}</div><h2>${npc.shortLabel || npc.name}</h2><p>Your practice plan: <b>${choiceLabel}</b>.</p><div class="result-card">Local encounters <b>${completedCount}/${activeNpcs().length}</b><br>Simulated cash and bag unchanged<br>${firstEncounter ? 'This local encounter is now counted.' : 'This replay did not add another encounter or point reward.'}</div><p class="sim-note">Paper practice only: no simulated position was opened and no money changed.</p><button class="action" id="paper-trade-done">Continue</button>`;
    modal.style.display = 'block';
    modal.querySelector('#paper-trade-done').addEventListener('click', () => {
      closeModal();
      say(firstEncounter ? `${npc.name}'s paper-trade lesson is logged (${completedCount}/${activeNpcs().length}).` : `${npc.name}'s paper-trade replay is complete.`, 5);
    });
  }));
  modal.querySelector('#paper-practice-cancel').addEventListener('click', () => openNpcTradeChallenge(npc));
}
function openNpcTradeChallenge(npc) {
  const profile = marketProfileFor(npc);
  if (!profile) return;
  state.paused = true;
  const alreadyLogged = encounterCompleted(npc);
  const budgets = INVENTORY_BUDGETS.map((budget) => `<button class="budget-button" data-npc-budget="${budget}" ${state.cash + 0.001 < budget ? 'disabled' : ''}>BUY ${money(budget)}</button>`).join('');
  const previewScenario = makeStudyScenario(profile, 100);
  modal.innerHTML = `<div class="modal-kicker">${currentTheme().name} · REGULAR TRADE PERSONALITY${alreadyLogged ? ' · ENCOUNTER LOGGED' : ''}</div><h2>${npc.name}</h2><p class="npc-dialogue" data-chatter-voice="${npc.id}">${npc.pitch}</p><div class="scenario-card"><b>${profile.token} · recorded study figures</b><br>Full-exit reference on $100: ${money(profile.fullExit)}<br>Separate shave-then-exit reference on $100: ${money(profile.shaveExit)}<br><br>${profile.token} study results are historical inventory-study figures scaled for this simulated exercise. They are not a forecast or guaranteed return.</div>${runicDuelHtml(npc, previewScenario)}<p class="sim-note">Choose a simulated BUY size, then decide to HOLD, SELL, or SHAVE 10%. Entry and exit costs are modeled at 0.6% each.${alreadyLogged ? ' You can repeat a market practice; local progress stays capped at seven.' : ''}</p><div class="budget-grid npc-budget-grid">${budgets}</div><div class="choice-row"><button class="action secondary-action" id="npc-paper-practice">PAPER TRADE · NO BUY REQUIRED</button><button class="action secondary-action" id="npc-trade-cancel">Not now</button></div><div class="fine-print">SIMULATED BUY / HOLD / SELL PRACTICE · NO REAL TRANSACTIONS</div>`;
  modal.style.display = 'block';
  modal.querySelectorAll('[data-npc-budget]').forEach((button) => button.addEventListener('click', () => {
    const budget = Number(button.dataset.npcBudget);
    if (state.cash + 0.001 < budget) return;
    const scenario = makeStudyScenario(profile, budget);
    const baseId = `npc-study-${state.worldIndex}-${npc.id}-${budget}`;
    let replay = 0;
    let scenarioId = baseId;
    while (state.completedInventoryTrials.includes(scenarioId)) scenarioId = `${baseId}-replay-${++replay}`;
    scenario.id = scenarioId;
    scenario.title = `${profile.token} · ${npc.name}'s regular trade practice`;
    scenario.npcId = npc.id;
    scenario.source = 'Recorded October 27 six-hour modeled study profile; shown for education, not a forecast or historical execution.';
    openInventoryOffer(scenario);
  }));
  modal.querySelector('#npc-paper-practice').addEventListener('click', () => openNpcPaperPractice(npc, profile));
  modal.querySelector('#npc-trade-cancel').addEventListener('click', closeModal);
}
function openDialogue(npc) {
  if (state.paused) return;
  state.paused = true;
  setMusicScene('encounter');
  playChime();
  if (!encounterCompleted(npc)) {
    if (npc.role === 'flasher') openDopeChallenge(npc);
    else openNpcTradeChallenge(npc);
    return;
  }
  if (npc.role === 'flasher' && state.dopeRound < DOPE_REWARD_ROUNDS.length) {
    openDopeChallenge(npc);
    return;
  }
  if (npc.role === 'trader') {
    openNpcTradeChallenge(npc);
    return;
  }
  const isFlashPersonality = npc.role === 'flasher';
  modal.innerHTML = `<div class="modal-kicker">✓ ${isFlashPersonality ? 'PERSONALITY' : 'TRADE'} ENCOUNTER LOGGED · ${currentTheme().name}</div><h2>${npc.name}</h2><p class="npc-dialogue" data-chatter-voice="${npc.id}">${npc.pitch}</p><div class="scenario-card"><b>${isFlashPersonality ? 'Local flash-loan lesson' : 'Local market-practice lesson'}</b><br>${isFlashPersonality ? FLASH_LAND_LESSONS[currentTheme().key] : npc.hint}</div><div class="result-card">This encounter stays in your field journal.<br>Simulated bag <b>${money(state.bag)}</b> · Flash practice <b>${state.dopeRound}/${DOPE_REWARD_ROUNDS.length}</b> · Points <b>${state.points}</b></div><p class="sim-note">All outcomes are fictional practice. No real transaction, investment advice, or profit is promised.</p><div class="choice-row"><button class="action" id="dialogue-ok">Onward!</button>${isFlashPersonality ? '<button class="action secondary-action" id="research-again">Review repayment lesson</button>' : ''}</div>`;
  modal.style.display = 'block';
  modal.querySelector('#dialogue-ok').addEventListener('click', closeModal);
  modal.querySelector('#research-again')?.addEventListener('click', () => inspectFlashResearch(npc));
}
function openEncounter(npc) {
  const copy = eventCopy(npc);
  const choices = CHOICES_FOR[npc.id] || ['hold', 'sell', 'shave'];
  const buttons = choices.map((choice) => `<button class="action" data-choice="${choice}">${CHOICE_LABELS[choice]}</button>`).join('');
  modal.innerHTML = `<div class="modal-kicker">${npc.roleLabel.toUpperCase()} · PRACTICE EVENT</div><h2>${npc.name}</h2><p class="npc-dialogue" data-chatter-voice="${npc.id}">${copy.pitch}</p><div class="scenario-card"><b>Practice scenario · ${currentTheme().name}</b><br>${copy.scenario}</div><p class="sim-note">Runic: <span data-chatter-voice="runic">${copy.hint}</span></p><div class="choice-row">${buttons}</div><div class="fine-print">SIMULATED ONLY · NO BLOCKCHAIN · NO HISTORICAL PRICE DATA · NO REAL TRADES</div>`;
  modal.style.display = 'block';
  modal.querySelectorAll('[data-choice]').forEach((button) => button.addEventListener('click', () => resolveEncounter(npc, button.dataset.choice)));
}
function resolveEncounter(npc, choice) {
  if (encounterCompleted(npc)) return;
  updateLedger();
  const before = totalEquity();
  const ratio = choice === 'sell' ? 1 : choice === 'shave' ? 0.1 : 0;
  let soldGross = 0; let recovered = 0; let exitFees = 0; let realized = 0;
  if (ratio > 0) {
    let remainingValue = inventoryValue() * ratio;
    for (const holding of [...state.holdings]) {
      if (remainingValue <= 0) break;
      const quantity = choice === 'sell' ? holding.quantity : Math.min(holding.quantity, remainingValue / holding.price);
      if (quantity <= 0) continue;
      const sale = sellHoldingSlice(holding, quantity);
      soldGross += sale.gross; recovered += sale.proceeds; exitFees += sale.exitFee; realized += sale.realized;
      remainingValue -= sale.gross;
    }
  }
  let result;
  if (choice === 'hold') {
    result = `You kept ${money(inventoryValue())} of simulated inventory. No new price outcome is assumed.`;
  } else if (choice === 'sell' || choice === 'shave') {
    result = soldGross > 0
      ? `${choice === 'sell' ? 'Full position' : 'A 10% slice'} sold at its current simulated mark: gross ${money(soldGross)}, exit costs ${money(exitFees)}, cash recovered ${money(recovered)}, realized slice P/L ${money(realized)}.`
      : `There was no open simulated position to ${choice === 'sell' ? 'sell' : 'shave'}; your earlier decisions are preserved.`;
  } else {
    result = `${eventCopy(npc).hint} This is a learning note, not a real transaction or chain signal.`;
  }
  if (choice === 'shave') state.shavedOnce = true;
  if (choice === 'inspect') state.flashInspected = true;
  if (npc.id === 'wolf' && choice !== 'hold') state.deceptiveSignalSpotted = true;
  state.chosen = choice;
  logEncounter(npc);
  if (npc.id === 'wolf') state.encounterDone = true;
  state.points += ENCOUNTER_REWARD;
  updateLedger();
  const change = totalEquity() - before;
  if (change !== 0) showMoneyEffect(change);
  logPlayerDecision('legacy-encounter', choice, npc.id, before, { npcId: npc.id });
  beep(choice === 'inspect' ? 690 : choice === 'sell' ? 540 : 360, 0.2);
  modal.innerHTML = `<div class="modal-kicker">SIMULATED RESULT · +${ENCOUNTER_REWARD} VIRTUAL POINTS</div><h2>${choice === 'inspect' ? 'Research clue recorded!' : 'Practice choice recorded!'}</h2><p>${result}</p><div class="result-card">Owned inventory <b>${money(state.ownedInventory)}</b><br>Money recovered <b>${money(state.cash)}</b><br>Remaining exposure <b>${money(state.exposure)}</b><br>Practice bag total <b>${money(state.bag)}</b><br>Realized P/L <b>${money(state.realizedPL)}</b> · Unrealized P/L <b>${money(state.unrealizedPL)}</b><br>Virtual points <b>${state.points}</b></div><p class="sim-note">This legacy encounter now uses the same cash, holdings, exit-fee, and P/L ledger as Signal Lab. A sale is valued at the current simulated mark; holding is not an executed loss.</p><button class="action" id="result-ok">Continue exploring</button>`;
  modal.querySelector('#result-ok').addEventListener('click', () => {
    closeModal();
    const count = activeNpcs().filter((item) => encounterCompleted(item)).length;
    const theme = currentTheme();
    say(allEncountersComplete() ? `Every ${theme.name} practice event is cleared! The ${theme.destination} gate is ready.` : `${npc.name}'s event is logged (${count}/${activeNpcs().length}). Your practice bag and points remain intact.`, 8);
  });
}
function travelToWorld(index) {
  applyWorldLayout(index);
  if (rivalChallenge) rivalChallenge.remainingSeconds = RIVAL_CHALLENGE_ROUND_LIMIT;
  // Encounter keys include their kingdom, so keep the journal across portals.
  // Returning from Base must not erase cleared meetings or strand the final loop.
  state.portalReached = false;
  state.encounterDone = false;
  const spawn = currentLayout().spawn;
  state.player.x = spawn.x; state.player.y = spawn.y;
  state.player.aimAngle = -Math.PI / 2; state.player.direction = 0;
  state.camera.x = 0; state.camera.y = 0;
  state.huntersDefeated = 0;
  state.shields = 3;
  state.invulnerableUntil = state.time + 1.2;
  nextHunterWarning = 0;
  for (const hunter of HUNTERS) {
    hunter.hp = 2;
    hunter.chasing = false; hunter.wasChased = false; hunter.stunnedUntil = 0; hunter.defeated = false;
    hunter.boltCooldown = 2 + Math.random(); hunter.boltCharge = 0;
  }
  solarShots.length = 0; hunterBolts.length = 0; combatEffects.length = 0;
  state.started = true;
  state.paused = false;
  hideModal();
  say(`Welcome to ${currentTheme().name}. Runic has new research notes for this kingdom.`, 6);
  setMusicScene('explore');
  playChime();
  saveGame();
}
function finishMission() {
  if (!portalOpen() || state.paused || state.portalReached) return;
  const gate = currentLayout().gate;
  if (distance(state.player.x, state.player.y, gate.x, gate.y) > 130) return;
  state.portalReached = true;
  state.paused = true;
  if (!state.completedWorlds.includes(state.worldIndex)) state.completedWorlds.push(state.worldIndex);
  playChime();
  const theme = currentTheme();
  if (state.worldIndex === 2) {
    saveGame();
    if (state.outroSeen) showFinalResults();
    else beginOutroStory();
    return;
  }
  const nextIndex = state.worldIndex + 1;
  const localNpcs = activeNpcs();
  const localCompleted = localNpcs.filter((npc) => encounterCompleted(npc)).length;
  const goalNote = state.worldIndex === 0
    ? 'The $132 simulated goal is not required to leave Sky; it is checked at the Base gate.'
    : `Carry your simulated progress onward. The Base gate requires $132 equity and all seven Base encounters.`;
  saveGame();
  modal.innerHTML = `<div class="modal-kicker">${theme.name} · GATE OPEN ✨</div><h2>${theme.destination} gate reached!</h2><p>Your simulated bag is <b>${money(state.bag)}</b>, cash is <b>${money(state.cash)}</b>, owned inventory is <b>${money(state.ownedInventory)}</b>, and you earned <b>${state.points}</b> virtual points.</p><div class="result-card">Journey progress <b>${state.completedWorlds.length}/3 kingdoms</b><br>Local encounters <b>${localCompleted}/${localNpcs.length}</b><br>Current rank <b>${RANKS[rankIndex()]}</b></div><p class="sim-note">${goalNote} All money and outcomes are fictional practice only.</p><button class="action" id="journey-next">Travel to ${WORLD_THEMES[nextIndex].name}</button>`;
  modal.style.display = 'block';
  modal.querySelector('#journey-next').addEventListener('click', () => travelToWorld(nextIndex));
}

// ---------- Input: drag/virtual joystick and keyboard ----------
const joystick = { active: false, id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
canvas.addEventListener('pointerdown', (event) => {
  unlockAudio();
  joystick.active = true; joystick.id = event.pointerId;
  joystick.sx = event.clientX; joystick.sy = event.clientY; joystick.dx = 0; joystick.dy = 0;
  canvas.setPointerCapture?.(event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  if (!joystick.active || joystick.id !== event.pointerId) return;
  joystick.dx = event.clientX - joystick.sx; joystick.dy = event.clientY - joystick.sy;
});
function endJoystick(event) {
  if (event.pointerId !== joystick.id) return;
  joystick.active = false; joystick.dx = 0; joystick.dy = 0;
}
canvas.addEventListener('pointerup', endJoystick);
canvas.addEventListener('pointercancel', endJoystick);
const keys = Object.create(null);
const releaseFire = () => { keys[' '] = false; };
fireButton.addEventListener('pointerdown', (event) => {
  event.preventDefault(); event.stopPropagation(); unlockAudio(); keys[' '] = true;
  fireButton.setPointerCapture?.(event.pointerId);
});
fireButton.addEventListener('pointerup', releaseFire);
fireButton.addEventListener('pointercancel', releaseFire);
fireButton.addEventListener('lostpointercapture', releaseFire);
window.addEventListener('blur', () => { releaseFire(); for (const key of Object.keys(keys)) keys[key] = false; });
window.addEventListener('keydown', (event) => {
  if (marketplace.isOpen() || event.target?.matches('input, textarea, select, button')) return;
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  keys[key] = true;
  if (key === 'c' && !event.repeat && !state.paused) attemptGhostCapture();
  if (key === 'e' && !event.repeat && !state.paused && !rivalReplay?.active) interactWithNearby();
  unlockAudio();
});
window.addEventListener('keyup', (event) => { keys[event.key.toLowerCase()] = false; });
interactionPrompt.addEventListener('click', (event) => {
  event.stopPropagation(); interactWithNearby();
});

// ---------- NPC behavior ----------
function npcTarget(npc) {
  const t = state.time + npc.phase;
  if (npc.id === 'wolf' && distance(npc.x, npc.y, state.player.x, state.player.y) < 330) {
    const offset = distance(npc.x, npc.y, state.player.x, state.player.y) < 105 ? -1 : 1;
    return { x: state.player.x + offset * 80, y: state.player.y + 28 };
  }
  if (npc.mode === 'patrol') return { x: npc.homeX + Math.sin(t * 0.55) * npc.radius, y: npc.homeY + Math.sin(t * 0.95) * 30 };
  return { x: npc.homeX + Math.cos(t * 0.38) * npc.radius, y: npc.homeY + Math.sin(t * 0.55) * npc.radius * 0.55 };
}
function updateNpcs(dt) {
  for (const npc of activeNpcs()) {
    const target = npcTarget(npc);
    let dx = target.x - npc.x; let dy = target.y - npc.y;
    const d = Math.hypot(dx, dy);
    const speed = npc.id === 'wolf' ? 44 : 24;
    if (d > 3) {
      const step = Math.min(d, speed * dt); dx = dx / d * step; dy = dy / d * step;
      const nx = npc.x + dx; const ny = npc.y + dy;
      const homeIsland = ISLANDS[npc.island];
      if (insideIsland(nx, ny, homeIsland, -18) && walkable(nx, ny, 12)) { npc.x = nx; npc.y = ny; }
    }
  }
}
function movementVector() {
  if (rivalReplay?.active && ['fly-npc', 'fly-gate'].includes(rivalReplay.phase)) return rivalMovementVector();
  let x = 0; let y = 0;
  if (keys.arrowleft || keys.a) x -= 1;
  if (keys.arrowright || keys.d) x += 1;
  if (keys.arrowup || keys.w) y -= 1;
  if (keys.arrowdown || keys.s) y += 1;
  if (joystick.active) { x = joystick.dx / 34; y = joystick.dy / 34; }
  const length = Math.hypot(x, y);
  if (length > 1) { x /= length; y /= length; }
  return { x, y };
}
function updatePlayer(dt) {
  const p = state.player; const vector = movementVector();
  const speed = rivalReplay?.active ? 640 : 245;
  let driftX = 0; let driftY = 0;
  if (state.worldIndex === 1) {
    for (const current of AGUA_CURRENTS) {
      const d = distance(p.x, p.y, current.x, current.y);
      const strength = Math.max(0, 1 - d / current.r);
      driftX += current.vx * strength; driftY += current.vy * strength;
    }
  }
  const dx = (vector.x * speed + driftX) * dt; const dy = (vector.y * speed + driftY) * dt;
  if (Math.abs(vector.x) + Math.abs(vector.y) > 0.01) {
    p.aimAngle = Math.atan2(vector.y, vector.x);
    p.direction = p.aimAngle + Math.PI / 2;
  }
  // Axis-separated collision lets the player slide around rocks, currents and island edges.
  if (walkable(p.x + dx, p.y, 20)) p.x += dx;
  if (walkable(p.x, p.y + dy, 20)) p.y += dy;
}
function burst(x, y, kind = 'flame') {
  combatEffects.push({ x, y, kind, age: 0, duration: kind === 'impact' ? 0.32 : 0.72, seed: Math.random() * Math.PI * 2 });
}
function fireSolarGun() {
  if (state.paused || state.fireCooldown > 0) return;
  const p = state.player; const angle = p.aimAngle;
  solarShots.push({ x: p.x + Math.cos(angle) * 34, y: p.y + Math.sin(angle) * 34, vx: Math.cos(angle) * 560, vy: Math.sin(angle) * 560, life: 1.35 });
  state.fireCooldown = 0.38;
  beep(900, 0.065);
}
function damagePlayer(source = 'contact') {
  if (state.time < state.invulnerableUntil) return;
  const p = state.player;
  burst(p.x, p.y, 'impact');
  state.shields -= 1;
  state.invulnerableUntil = state.time + 1.45;
  beep(source === 'lightning' ? 145 : 175, 0.18);
  if (state.shields <= 0) {
    const spawn = currentLayout().spawn;
    p.x = spawn.x; p.y = spawn.y; p.aimAngle = -Math.PI / 2; p.direction = 0;
    state.shields = 3;
    state.invulnerableUntil = state.time + 2.2;
    say('Runic: Back at the Rug Rookery! Your three combat shields are restored. Your simulated bag is untouched.', 5.5);
  } else {
    const hitCopy = source === 'lightning' ? 'A Hunter’s lightning bolt struck your rug!' : 'A Hunter clipped your rug!';
    say(`Runic: ${hitCopy} ${state.shields} shield${state.shields === 1 ? '' : 's'} remaining — keep moving.`, 3.2);
  }
}
function hitHunter(hunter) {
  if (hunter.defeated || hunter.captureReady) return;
  hunter.hp = Math.max(0, hunter.hp - 1);
  hunter.stunnedUntil = state.time + (hunter.hp <= 0 ? 7.5 : 1.05);
  hunter.chasing = false;
  hunter.boltCharge = 0;
  hunter.navRoute = []; hunter.navTimer = 0;
  burst(hunter.x, hunter.y, 'flame');
  beep(hunter.hp <= 0 ? 760 : 620, 0.14);
  if (hunter.hp <= 0) {
    hunter.captureReady = true;
    say(`${currentTheme().hunter.species} weakened! Close in and tap RUNIC CAPTURE, or press C.`, 7);
  } else {
    say(`${hunter.personalityLabel} stunned by the Solar Gun. One more hit weakens it for RUNIC capture.`, 3.5);
  }
}
function capturableHunter() {
  return HUNTERS.filter((hunter) => hunter.captureReady && !hunter.captured && !hunter.defeated && state.time < hunter.stunnedUntil)
    .map((hunter) => ({ hunter, distance: distance(state.player.x, state.player.y, hunter.x, hunter.y) }))
    .filter((entry) => entry.distance <= 132)
    .sort((a, b) => a.distance - b.distance)[0]?.hunter || null;
}
function attemptGhostCapture() {
  const hunter = capturableHunter();
  if (!hunter) {
    say('Weaken a Hunter with two Solar hits, then move close enough for RUNIC capture.', 3.5);
    return false;
  }
  const collectionKey = `${state.worldIndex}:${hunter.id}`;
  const alreadyCollected = state.capturedGhosts.some((ghost) => ghost.key === collectionKey);
  hunter.captured = true; hunter.captureReady = false; hunter.defeated = true;
  hunter.chasing = false; hunter.boltCharge = 0; hunterBolts.length = 0;
  state.huntersDefeated += 1;
  if (!alreadyCollected) {
    state.capturedGhosts.push({
      key: collectionKey, species: currentTheme().hunter.species, personality: hunter.personality,
      personalityLabel: hunter.personalityLabel, worldName: currentTheme().name,
      tactic: HUNTER_TACTICS[hunter.personality], capturedAt: state.time,
      caughtBy: state.characterId, trashTalk: pickLine(characterFor().voice.hunter), waterShared: false,
    });
    state.points += 10;
  }
  burst(hunter.x, hunter.y, 'flame');
  beep(980, 0.2);
  say(`${hunter.personalityLabel} ghost captured${alreadyCollected ? '' : ' · +10 virtual points'}! RUNIC added it to the ${state.capturedGhosts.length}/9 collection. Your simulated bag is unchanged.`, 6);
  saveGame(); updateHud();
  return true;
}
function hunterTarget(hunter, p) {
  const patrol = { x: hunter.homeX + Math.cos(state.time * 0.52 + hunter.phase) * hunter.patrolRadius, y: hunter.homeY + Math.sin(state.time * 0.7 + hunter.phase) * hunter.patrolRadius * 0.58 };
  if (!hunter.chasing) return state.time < hunter.searchUntil
    ? { x: hunter.lastKnownX, y: hunter.lastKnownY }
    : patrol;
  if (hunter.personality === 'tracker') return { x: hunter.lastKnownX, y: hunter.lastKnownY };
  if (hunter.personality === 'ambusher') {
    const move = movementVector();
    const directionX = Math.hypot(move.x, move.y) > 0.1 ? move.x : Math.cos(p.aimAngle);
    const directionY = Math.hypot(move.x, move.y) > 0.1 ? move.y : Math.sin(p.aimAngle);
    return { x: p.x + directionX * 150, y: p.y + directionY * 150 };
  }
  if (hunter.personality === 'trickster') {
    const side = Math.sin(state.time * 0.45 + hunter.phase) >= 0 ? 1 : -1;
    const dx = p.x - hunter.x; const dy = p.y - hunter.y; const length = Math.max(1, Math.hypot(dx, dy));
    return { x: p.x - dx / length * 70 - dy / length * 145 * side, y: p.y - dy / length * 70 + dx / length * 145 * side };
  }
  return p;
}
function moveHunterAlongRoute(hunter, target, dt) {
  hunter.navTimer -= dt;
  if (hunter.navTimer <= 0) {
    hunter.navRoute = findHunterRoute(hunter.x, hunter.y, target.x, target.y);
    hunter.navIndex = 0;
    hunter.navTimer = hunter.personality === 'sprinter' ? 0.34 : 0.58;
  }
  while (hunter.navIndex < hunter.navRoute.length && distance(hunter.x, hunter.y, hunter.navRoute[hunter.navIndex].x, hunter.navRoute[hunter.navIndex].y) < 20) hunter.navIndex += 1;
  const waypoint = hunter.navRoute[hunter.navIndex] || target;
  const dx = waypoint.x - hunter.x; const dy = waypoint.y - hunter.y;
  const length = Math.hypot(dx, dy);
  if (length < 2) return;
  const basePace = hunter.speed * (hunter.chasing ? 1 : 0.62);
  const multipliers = { tracker: 0.88, ambusher: 0.9, trickster: 0.8, sprinter: 1.22, guardian: 0.78 };
  const step = Math.min(length, basePace * (multipliers[hunter.personality] || 1) * dt);
  const nx = hunter.x + dx / length * step; const ny = hunter.y + dy / length * step;
  if (walkable(nx, hunter.y, 12)) hunter.x = nx;
  if (walkable(hunter.x, ny, 12)) hunter.y = ny;
}
function updateHunters(dt) {
  const p = state.player;
  for (const hunter of HUNTERS) {
    if (hunter.defeated) continue;
    hunter.boltCooldown = Math.max(0, hunter.boltCooldown - dt);
    let d = distance(p.x, p.y, hunter.x, hunter.y);
    if (hunter.captureReady && state.time >= hunter.stunnedUntil) {
      hunter.captureReady = false; hunter.hp = 1; hunter.stunnedUntil = 0;
      say(`${hunter.personalityLabel} recovered from the stun. Two Solar hits can weaken it again.`, 3.5);
    }
    if (hunter.chasing) {
      hunter.lastKnownX = p.x; hunter.lastKnownY = p.y;
      if (d > hunter.escapeRadius) {
        hunter.chasing = false; hunter.boltCharge = 0; hunter.searchUntil = state.time + 4.5;
        hunter.navRoute = []; hunter.navTimer = 0;
        if (hunter.wasChased) {
          hunter.wasChased = false;
          if (!state.survivedPursuit) say('Runic: You escaped the pursuit! Storm Survivor milestone earned.', 4.5);
          state.survivedPursuit = true;
        }
      }
    } else {
      const guardianNearTerritory = hunter.personality !== 'guardian' || distance(p.x, p.y, hunter.homeX, hunter.homeY) < 330;
      if (d < hunter.detectRadius && guardianNearTerritory) {
        hunter.chasing = true; hunter.wasChased = true; hunter.lastKnownX = p.x; hunter.lastKnownY = p.y;
        hunter.searchUntil = 0; hunter.navRoute = []; hunter.navTimer = 0;
        if (state.time >= nextHunterWarning) {
          say(`${currentTheme().hunter.species} · ${hunter.personalityLabel} detected you. Keep moving, use the Solar Gun, and capture it after a stun.`, 4);
          nextHunterWarning = state.time + 4.5; beep(520, 0.11);
        }
      }
    }
    if (state.time >= hunter.stunnedUntil && !hunter.captureReady) {
      const target = hunterTarget(hunter, p);
      moveHunterAlongRoute(hunter, target, dt);
    }
    d = distance(p.x, p.y, hunter.x, hunter.y);
    if (d < 34 && state.time >= hunter.stunnedUntil) damagePlayer();

    if (hunter.chasing && !hunter.captureReady && state.time >= hunter.stunnedUntil && d > 64 && d < 350) {
      if (hunter.boltCharge <= 0 && hunter.boltCooldown <= 0) {
        hunter.boltCharge = 0.48; hunter.boltTargetX = p.x; hunter.boltTargetY = p.y;
        hunter.boltCooldown = 2.8 + Math.random() * 0.8;
      } else if (hunter.boltCharge > 0) {
        hunter.boltCharge = Math.max(0, hunter.boltCharge - dt);
        if (hunter.boltCharge === 0) {
          const angle = Math.atan2(hunter.boltTargetY - hunter.y, hunter.boltTargetX - hunter.x);
          hunterBolts.push({ x: hunter.x, y: hunter.y - 12, vx: Math.cos(angle) * 290, vy: Math.sin(angle) * 290, life: 1.65, seed: Math.random() * Math.PI * 2 });
          beep(260, 0.09);
        }
      }
    } else if (!hunter.chasing || d <= 64 || d >= 350 || hunter.captureReady) hunter.boltCharge = 0;
  }
  if (!musicMomentTimer) {
    const pursuitActive = HUNTERS.some((hunter) => hunter.chasing && !hunter.defeated);
    setMusicScene(pursuitActive ? 'chase' : 'explore');
  }
}
function updateHunterBolts(dt) {
  for (let i = hunterBolts.length - 1; i >= 0; i--) {
    const bolt = hunterBolts[i];
    bolt.x += bolt.vx * dt;
    bolt.y += bolt.vy * dt;
    bolt.life -= dt;
    if (distance(bolt.x, bolt.y, state.player.x, state.player.y) < 23) {
      burst(bolt.x, bolt.y, 'impact');
      damagePlayer('lightning');
      hunterBolts.splice(i, 1);
    } else if (bolt.life <= 0) {
      hunterBolts.splice(i, 1);
    }
  }
}
function updateSolarShots(dt) {
  state.fireCooldown = Math.max(0, state.fireCooldown - dt);
  if (keys[' ']) fireSolarGun();
  for (let i = solarShots.length - 1; i >= 0; i--) {
    const shot = solarShots[i];
    shot.x += shot.vx * dt; shot.y += shot.vy * dt; shot.life -= dt;
    let hit = false;
    for (const hunter of HUNTERS) {
      if (!hunter.defeated && distance(shot.x, shot.y, hunter.x, hunter.y) < 28) {
        hitHunter(hunter); solarShots.splice(i, 1); hit = true; break;
      }
    }
    if (!hit && shot.life <= 0) solarShots.splice(i, 1);
  }
}
function updateCombatEffects(dt) {
  for (let i = combatEffects.length - 1; i >= 0; i--) {
    combatEffects[i].age += dt;
    if (combatEffects[i].age >= combatEffects[i].duration) combatEffects.splice(i, 1);
  }
}
function updateMoneyEffects(dt) {
  for (let i = moneyPopups.length - 1; i >= 0; i--) {
    moneyPopups[i].age += dt;
    moneyPopups[i].y -= dt * 26;
    if (moneyPopups[i].age > 1.4) moneyPopups.splice(i, 1);
  }
  for (let i = threadParticles.length - 1; i >= 0; i--) {
    const particle = threadParticles[i];
    particle.age += dt; particle.x += particle.vx * dt; particle.y += particle.vy * dt; particle.vy += 45 * dt;
    if (particle.age > particle.life) threadParticles.splice(i, 1);
  }
}
function drawMoneyEffects() {
  for (const particle of threadParticles) {
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - particle.age / particle.life); ctx.strokeStyle = particle.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(particle.x - 4, particle.y - 2); ctx.quadraticCurveTo(particle.x, particle.y + 5, particle.x + 5, particle.y - 3); ctx.stroke(); ctx.restore();
  }
  for (const popup of moneyPopups) {
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - popup.age / 1.4); ctx.font = '900 20px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(32,45,67,.8)'; ctx.strokeText(popup.text, popup.x, popup.y); ctx.fillStyle = popup.positive ? '#43ff9b' : '#ff667e'; ctx.fillText(popup.text, popup.x, popup.y); ctx.restore();
  }
}
function updateCamera(dt) {
  const { w, h } = WORLD; const cam = state.camera; const p = state.player;
  const targetX = Math.max(0, Math.min(w - viewW, p.x - viewW / 2));
  const targetY = Math.max(0, Math.min(h - viewH, p.y - viewH / 2));
  const smooth = 1 - Math.exp(-dt * 5.5);
  cam.x += (targetX - cam.x) * smooth; cam.y += (targetY - cam.y) * smooth;
}

// ---------- World drawing ----------
let viewW = innerWidth; let viewH = innerHeight; let dpr = 1;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewW = window.innerWidth; viewH = window.innerHeight;
  canvas.width = Math.round(viewW * dpr); canvas.height = Math.round(viewH * dpr);
  canvas.style.width = `${viewW}px`; canvas.style.height = `${viewH}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize); resize();
// Android's keyboard and WebView sometimes finish changing viewport size
// after the registration/story overlay has disappeared. Force the canvas
// backing surface to match the actual viewport, then repaint without a tap.
function refreshCanvasAfterGameEntry() {
  const refresh = () => {
    if (!state.started || document.hidden) return;
    resize();
    try { render(state.time); }
    catch (error) { console.warn('[HUNTERS] Startup repaint will retry:', error); }
  };
  requestAnimationFrame(refresh);
  setTimeout(refresh, 160);
  setTimeout(refresh, 500);
}
window.addEventListener('pageshow', () => {
  if (state.started) refreshCanvasAfterGameEntry();
});
window.addEventListener('orientationchange', () => {
  if (state.started) refreshCanvasAfterGameEntry();
});
window.visualViewport?.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && state.started) refreshCanvasAfterGameEntry();
});
function drawSky() {
  const theme = currentTheme();
  const gradient = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  gradient.addColorStop(0, theme.background[0]); gradient.addColorStop(0.56, theme.background[1]); gradient.addColorStop(1, theme.background[2]);
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  if (state.worldIndex === 0) {
    // Distant drifting cloud puffs keep the open sky alive beyond the islands.
    for (let i = 0; i < 42; i++) {
      const x = ((i * 379 + state.time * (5 + i % 4)) % (WORLD.w + 220)) - 110;
      const y = (i * 193 + Math.sin(state.time * 0.18 + i) * 24) % WORLD.h;
      ctx.globalAlpha = 0.22; cloudPuff(x, y, 28 + (i % 4) * 9, '#fff');
    }
  } else if (state.worldIndex === 1) {
    // Slow bubbles and distant particles establish the underwater depth.
    for (let i = 0; i < 54; i++) {
      const x = (i * 263 + Math.sin(state.time * 0.22 + i) * 28) % WORLD.w;
      const y = (WORLD.h - ((i * 137 + state.time * (12 + i % 5)) % WORLD.h));
      const r = 2 + (i % 4) * 1.25;
      ctx.globalAlpha = 0.16 + (i % 3) * 0.045; ctx.strokeStyle = '#b8fff2'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    }
  } else {
    // Glowing city specks and a faint drafting grid for the neon citadel.
    ctx.globalAlpha = 0.14; ctx.strokeStyle = '#b6c6ff'; ctx.lineWidth = 1;
    for (let x = 0; x <= WORLD.w; x += 128) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, WORLD.h); ctx.stroke(); }
    for (let y = 0; y <= WORLD.h; y += 128) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD.w, y); ctx.stroke(); }
    for (let i = 0; i < 75; i++) {
      const x = (i * 173) % WORLD.w; const y = (i * 281) % WORLD.h;
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(state.time * 2 + i); ctx.fillStyle = i % 3 ? '#ffe182' : '#9af3ff';
      ctx.beginPath(); ctx.arc(x, y, 1.5 + i % 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
function cloudPuff(x, y, r, color = '#fff') {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x - r * 0.45, y + 3, r * 0.65, r * 0.42, 0, 0, Math.PI * 2);
  ctx.ellipse(x + r * 0.25, y, r * 0.8, r * 0.54, 0, 0, Math.PI * 2);
  ctx.ellipse(x + r * 0.83, y + 5, r * 0.54, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
}
function drawPaths() {
  const theme = currentTheme();
  const width = pathRadius() * 2;
  for (const path of PATHS) {
    const dx = path.b[0] - path.a[0]; const dy = path.b[1] - path.a[1];
    const length = Math.hypot(dx, dy); const nx = -dy / length; const ny = dx / length;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (state.worldIndex === 0) {
      ctx.strokeStyle = theme.roadShade; ctx.lineWidth = width + 22;
      ctx.beginPath(); ctx.moveTo(...path.a); ctx.lineTo(...path.b); ctx.stroke();
      ctx.strokeStyle = theme.road; ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(...path.a); ctx.lineTo(...path.b); ctx.stroke();
      ctx.strokeStyle = theme.stitch; ctx.lineWidth = 3; ctx.globalAlpha = 0.78;
      for (const edge of [-1, 1]) {
        const offset = pathRadius() * 0.72 * edge;
        ctx.beginPath(); ctx.moveTo(path.a[0] + nx * offset, path.a[1] + ny * offset); ctx.lineTo(path.b[0] + nx * offset, path.b[1] + ny * offset); ctx.stroke();
      }
      ctx.globalAlpha = 0.56; ctx.lineWidth = 2;
      for (let along = 22; along < length - 16; along += 42) {
        const x = path.a[0] + dx / length * along; const y = path.a[1] + dy / length * along;
        ctx.beginPath(); ctx.moveTo(x - nx * pathRadius() * 0.56, y - ny * pathRadius() * 0.56); ctx.lineTo(x + nx * pathRadius() * 0.56, y + ny * pathRadius() * 0.56); ctx.stroke();
      }
    } else if (state.worldIndex === 1) {
      ctx.strokeStyle = 'rgba(0,22,55,.52)'; ctx.lineWidth = width + 24;
      ctx.beginPath(); ctx.moveTo(...path.a); ctx.lineTo(...path.b); ctx.stroke();
      ctx.strokeStyle = 'rgba(52,225,213,.58)'; ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(...path.a); ctx.lineTo(...path.b); ctx.stroke();
      ctx.strokeStyle = 'rgba(224,255,249,.78)'; ctx.lineWidth = 3; ctx.setLineDash([8, 24]);
      ctx.beginPath(); ctx.moveTo(...path.a); ctx.lineTo(...path.b); ctx.stroke(); ctx.setLineDash([]);
      for (let along = 34; along < length; along += 110) {
        const x = path.a[0] + dx / length * along; const y = path.a[1] + dy / length * along;
        ctx.globalAlpha = 0.45; ctx.fillStyle = '#c4fff5'; ctx.beginPath(); ctx.arc(x, y, 3 + (along % 3), 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.strokeStyle = 'rgba(2,7,27,.72)'; ctx.lineWidth = width + 28;
      ctx.beginPath(); ctx.moveTo(...path.a); ctx.lineTo(...path.b); ctx.stroke();
      ctx.strokeStyle = '#222c5d'; ctx.lineWidth = width + 10;
      ctx.beginPath(); ctx.moveTo(...path.a); ctx.lineTo(...path.b); ctx.stroke();
      ctx.strokeStyle = theme.road; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(...path.a); ctx.lineTo(...path.b); ctx.stroke();
      ctx.strokeStyle = theme.stitch; ctx.lineWidth = 3; ctx.setLineDash([20, 24]);
      ctx.beginPath(); ctx.moveTo(...path.a); ctx.lineTo(...path.b); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.globalAlpha = 1;
  }
  if (state.worldIndex === 1) {
    for (const current of AGUA_CURRENTS) {
      ctx.save(); ctx.translate(current.x, current.y); ctx.rotate(state.time * 0.18);
      ctx.strokeStyle = 'rgba(161,255,239,.42)'; ctx.lineWidth = 3; ctx.setLineDash([14, 12]);
      ctx.beginPath(); ctx.arc(0, 0, current.r * 0.48, 0, Math.PI * 1.7); ctx.stroke();
      ctx.setLineDash([5, 14]); ctx.beginPath(); ctx.arc(0, 0, current.r * 0.78, Math.PI, Math.PI * 2.75); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = '#d7fff2'; ctx.font = '800 10px Inter, system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('CURRENT', 0, 5); ctx.restore();
    }
  }
}
function drawLandmark(index) {
  const island = ISLANDS[index];
  const x = -island.rx * 0.38; const y = island.ry * 0.12;
  const height = 34 + (index % 3) * 8;
  const accent = currentTheme().accent;
  ctx.save(); ctx.translate(island.x + x, island.y + y);
  ctx.fillStyle = 'rgba(20,34,66,.2)'; ctx.beginPath(); ctx.ellipse(3, 10, 40, 13, 0, 0, Math.PI * 2); ctx.fill();
  if (state.worldIndex === 0) {
    ctx.fillStyle = '#e8d8b0'; ctx.beginPath(); ctx.ellipse(0, 9, 35, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = index % 2 ? '#8c70bd' : '#6d8dcc'; ctx.fillRect(-15, -height, 30, height + 8);
    ctx.fillStyle = index % 2 ? '#b99de7' : '#a6d9f0'; ctx.beginPath(); ctx.moveTo(-22, -height); ctx.lineTo(0, -height - 21); ctx.lineTo(22, -height); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff0a5'; ctx.fillRect(-6, -height + 11, 5, 8); ctx.fillRect(4, -height + 11, 5, 8);
    ctx.strokeStyle = '#fff0bd'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -height - 20); ctx.lineTo(0, -height - 35); ctx.stroke();
    ctx.fillStyle = '#ffbc5d'; ctx.beginPath(); ctx.moveTo(0, -height - 34); ctx.lineTo(15, -height - 29); ctx.lineTo(0, -height - 24); ctx.fill();
  } else if (state.worldIndex === 1) {
    ctx.fillStyle = '#245f76'; ctx.beginPath(); ctx.ellipse(0, 8, 36, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = index % 2 ? '#ffb1a5' : '#75f0d9'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-24, 4); ctx.quadraticCurveTo(-22, -height, 0, -height + 3); ctx.quadraticCurveTo(22, -height, 24, 4); ctx.stroke();
    ctx.strokeStyle = '#d9fff1'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -height + 3, 13, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffdb8a'; ctx.beginPath(); ctx.ellipse(0, -height + 1, 8, 12, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(-27, -7, 5, 0, Math.PI * 2); ctx.arc(27, -5, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#202b68'; ctx.strokeStyle = accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-23, -height, 46, height + 9, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = index % 2 ? '#ffda68' : '#79edff';
    for (let row = 0; row < 3; row++) { ctx.fillRect(-13, -height + 10 + row * 13, 6, 5); ctx.fillRect(7, -height + 10 + row * 13, 6, 5); }
    ctx.fillStyle = '#394a9c'; ctx.fillRect(-30, -height + 10, 7, height - 2); ctx.fillRect(23, -height + 16, 7, height - 8);
    ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -height); ctx.lineTo(0, -height - 15); ctx.stroke();
    ctx.fillStyle = '#ffe27e'; ctx.beginPath(); ctx.arc(0, -height - 18, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function drawWayfindingSigns() {
  const theme = currentTheme();
  const signs = ISLANDS.map((island) => [island.x + island.rx * 0.34, island.y + island.ry * 0.52]);
  signs.forEach(([x, y], index) => {
    const label = theme.labels[index].split(' ').slice(0, 2).join(' ');
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(22,35,68,.25)'; ctx.beginPath(); ctx.ellipse(2, 21, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = state.worldIndex === 2 ? '#273371' : state.worldIndex === 1 ? '#287b83' : '#8b684a';
    ctx.fillRect(-3, 2, 6, 22);
    ctx.fillStyle = state.worldIndex === 0 ? '#c28a52' : state.worldIndex === 1 ? '#43bdb2' : '#5168c5';
    ctx.strokeStyle = theme.accent; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-48, -14, 96, 22, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff7cf'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 8px Inter, system-ui, sans-serif';
    ctx.fillText(label, 0, -3, 86);
    ctx.restore();
  });
}
function traceLandShape(island, x = island.x, y = island.y, expand = 0) {
  const rx = island.rx + expand; const ry = island.ry + expand;
  if (state.worldIndex === 2) {
    ctx.beginPath(); ctx.roundRect(x - rx, y - ry, rx * 2, ry * 2, Math.min(32, ry * 0.16));
  } else {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  }
}
function drawIslands() {
  const theme = currentTheme();
  for (let index = 0; index < ISLANDS.length; index++) {
    const island = ISLANDS[index];
    ctx.save();
    ctx.fillStyle = state.worldIndex === 0 ? 'rgba(57,68,137,.25)' : state.worldIndex === 1 ? 'rgba(0,17,44,.46)' : 'rgba(3,5,28,.62)';
    traceLandShape(island, island.x + 5, island.y + 28, 8); ctx.fill();
    ctx.fillStyle = state.worldIndex === 0 ? '#fff' : state.worldIndex === 1 ? '#50d6cb' : '#17224f';
    traceLandShape(island, island.x, island.y + 9, 10); ctx.fill();
    if (state.worldIndex === 0) {
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2;
        cloudPuff(island.x + Math.cos(a) * island.rx * 0.92, island.y + Math.sin(a) * island.ry * 0.92, 35, '#fff');
      }
    } else if (state.worldIndex === 1) {
      ctx.strokeStyle = 'rgba(167,255,232,.7)'; ctx.lineWidth = 5;
      traceLandShape(island, island.x, island.y, -5); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,181,162,.45)'; ctx.lineWidth = 2;
      traceLandShape(island, island.x, island.y, -20); ctx.stroke();
    } else {
      ctx.strokeStyle = theme.accent; ctx.lineWidth = 4;
      traceLandShape(island, island.x, island.y, -4); ctx.stroke();
    }
    ctx.fillStyle = theme.islands[index];
    traceLandShape(island, island.x, island.y, -8); ctx.fill();
    ctx.save(); traceLandShape(island, island.x, island.y, -8); ctx.clip();
    if (state.worldIndex === 0) {
      ctx.translate(island.x, island.y); ctx.rotate(-0.42); ctx.globalAlpha = 0.16;
      ctx.strokeStyle = theme.stitch; ctx.lineWidth = 2;
      for (let x = -island.rx * 1.5; x <= island.rx * 1.5; x += 28) { ctx.beginPath(); ctx.moveTo(x, -island.ry * 1.5); ctx.lineTo(x, island.ry * 1.5); ctx.stroke(); }
      for (let y = -island.ry * 1.5; y <= island.ry * 1.5; y += 28) { ctx.beginPath(); ctx.moveTo(-island.rx * 1.5, y); ctx.lineTo(island.rx * 1.5, y); ctx.stroke(); }
      ctx.globalAlpha = 0.26; ctx.fillStyle = '#fff';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-island.rx * 0.42 + i * island.rx * 0.19, Math.sin(i * 2.3) * 60, 40, 15, -0.2, 0, Math.PI * 2); ctx.fill(); }
    } else if (state.worldIndex === 1) {
      ctx.globalAlpha = 0.2; ctx.strokeStyle = '#bcfff0'; ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        const px = island.x - island.rx * 0.75 + ((i * 97 + index * 31) % Math.max(1, island.rx * 1.5));
        const py = island.y - island.ry * 0.55 + ((i * 71 + index * 19) % Math.max(1, island.ry * 1.1));
        ctx.beginPath(); ctx.ellipse(px, py, 17 + (i % 3) * 8, 7 + (i % 2) * 5, i * 0.4, 0, Math.PI * 2); ctx.stroke();
      }
      for (let i = 0; i < 7; i++) {
        const a = i * 2.399 + index;
        const px = island.x + Math.cos(a) * island.rx * (0.24 + (i % 3) * 0.13);
        const py = island.y + Math.sin(a) * island.ry * (0.22 + (i % 2) * 0.16);
        const coral = i % 2 ? '#ff9c91' : '#ffcf83';
        ctx.globalAlpha = 0.72; ctx.strokeStyle = coral; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(px, py + 15); ctx.lineTo(px, py - 9); ctx.lineTo(px - 8, py - 18); ctx.moveTo(px, py - 4); ctx.lineTo(px + 9, py - 14); ctx.stroke();
        ctx.fillStyle = i % 2 ? '#ffb5a0' : '#c6ffe8'; ctx.beginPath(); ctx.arc(px, py - 20, 4, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.globalAlpha = 0.16; ctx.strokeStyle = '#a8c9ff'; ctx.lineWidth = 2;
      for (let x = island.x - island.rx; x <= island.x + island.rx; x += 36) { ctx.beginPath(); ctx.moveTo(x, island.y - island.ry); ctx.lineTo(x, island.y + island.ry); ctx.stroke(); }
      for (let y = island.y - island.ry; y <= island.y + island.ry; y += 36) { ctx.beginPath(); ctx.moveTo(island.x - island.rx, y); ctx.lineTo(island.x + island.rx, y); ctx.stroke(); }
      ctx.globalAlpha = 0.74;
      for (let i = 0; i < 6; i++) {
        const bx = island.x - island.rx * 0.56 + (i % 3) * island.rx * 0.43;
        const by = island.y + 30 + Math.floor(i / 3) * 54;
        const towerH = 28 + (i % 3) * 15;
        ctx.fillStyle = i % 2 ? '#8b77ef' : '#44c9e9'; ctx.fillRect(bx, by - towerH, 23, towerH);
        ctx.fillStyle = '#fff2a0';
        for (let row = 0; row < 3; row++) { ctx.fillRect(bx + 6, by - towerH + 7 + row * 10, 4, 4); ctx.fillRect(bx + 14, by - towerH + 7 + row * 10, 4, 4); }
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    drawLandmark(index);
    ctx.fillStyle = state.worldIndex === 0 ? '#33466f' : '#f0ffff'; ctx.textAlign = 'center'; ctx.font = '800 13px Inter, system-ui, sans-serif';
    ctx.fillText(theme.labels[index], island.x, island.y - island.ry + 35);
    ctx.restore();
  }
}
function drawObstacle(obstacle) {
  ctx.save(); ctx.translate(obstacle.x, obstacle.y);
  ctx.fillStyle = state.worldIndex === 2 ? 'rgba(0,0,24,.4)' : 'rgba(41,83,114,.18)';
  ctx.beginPath(); ctx.ellipse(3, 9, obstacle.r * 1.2, obstacle.r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
  if (state.worldIndex === 1) {
    ctx.fillStyle = obstacle.kind === 'reef' ? '#ef9b88' : '#44c6a7';
    ctx.beginPath(); ctx.arc(0, -1, obstacle.r * 0.76, Math.PI, Math.PI * 2); ctx.lineTo(obstacle.r * 0.55, 10); ctx.quadraticCurveTo(0, 19, -obstacle.r * 0.55, 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffd2b9'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -2, obstacle.r * 0.44, Math.PI, Math.PI * 1.85); ctx.stroke();
  } else if (state.worldIndex === 2) {
    ctx.fillStyle = obstacle.kind === 'rock' ? '#303c8a' : '#54408f';
    ctx.strokeStyle = currentTheme().accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-obstacle.r * 0.7, -obstacle.r * 0.7, obstacle.r * 1.4, obstacle.r * 1.4, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff2a0'; ctx.fillRect(-4, -7, 5, 7); ctx.fillRect(5, 3, 4, 6);
  } else if (obstacle.kind === 'rock') {
    ctx.fillStyle = '#8fa6ad'; ctx.beginPath(); ctx.ellipse(-4, -2, obstacle.r, obstacle.r * 0.76, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c6d7d9'; ctx.beginPath(); ctx.ellipse(-9, -8, obstacle.r * 0.48, obstacle.r * 0.24, -0.3, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#54b57e'; ctx.beginPath(); ctx.arc(-7, 0, obstacle.r * 0.65, 0, Math.PI * 2); ctx.arc(9, -5, obstacle.r * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a0e8a4'; ctx.beginPath(); ctx.arc(-8, -8, obstacle.r * 0.23, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function drawPortal(time) {
  const theme = currentTheme();
  const { x, y } = currentLayout().gate; const bob = Math.sin(time * 2) * 5;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = state.worldIndex === 2 ? 'rgba(255,202,88,.25)' : 'rgba(58,224,255,.23)';
  ctx.beginPath(); ctx.ellipse(0, 12, 84, 35, 0, 0, Math.PI * 2); ctx.fill();
  if (IMG.portal.complete && IMG.portal.naturalWidth) {
    ctx.save(); ctx.rotate(time * 0.28); ctx.drawImage(IMG.portal, -54, -54, 108, 108); ctx.restore();
  } else {
    ctx.strokeStyle = theme.accent; ctx.lineWidth = 12; ctx.beginPath(); ctx.ellipse(0, 0, 40, 48, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#d271ff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, 28, 37, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '900 15px Inter, system-ui, sans-serif'; ctx.shadowColor = theme.accent; ctx.shadowBlur = 15;
  ctx.fillText(theme.destination, 0, 77); ctx.shadowBlur = 0;
  ctx.font = '700 11px Inter, system-ui, sans-serif'; ctx.fillStyle = portalOpen() ? theme.accent : '#fff';
  const localNpcs = activeNpcs();
  const eventsCleared = localNpcs.filter((npc) => encounterCompleted(npc)).length;
  const portalStatus = portalOpen()
    ? 'GATE OPEN · FLY INTO PORTAL'
    : state.worldIndex === 2
      ? `EVENTS ${eventsCleared}/${localNpcs.length} · ${money(Math.max(0, JOURNEY_TARGET - state.bag))} TO $132`
      : `EVENTS ${eventsCleared}/${localNpcs.length} · CLEAR LOCALS`;
  ctx.fillText(portalStatus, 0, 95);
  ctx.restore();
}
function drawSprite(img, x, y, height, rotation = 0) {
  if (!img.complete || !img.naturalWidth) return;
  const width = height * img.naturalWidth / img.naturalHeight;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rotation); ctx.drawImage(img, -width / 2, -height / 2, width, height); ctx.restore();
}
function drawWolf(npc, time) {
  const bounce = Math.sin(time * 5 + npc.phase) * 2;
  ctx.save(); ctx.translate(npc.x, npc.y + bounce);
  // A friendly gray wolf-like trickster in a bright trader's scarf.
  ctx.fillStyle = 'rgba(44,65,101,.18)'; ctx.beginPath(); ctx.ellipse(0, 23, 30, 12, 0, 0, Math.PI * 2); ctx.fill();
  const stride = Math.sin(time * 8 + npc.phase) * 4;
  ctx.fillStyle = '#425272'; ctx.beginPath(); ctx.ellipse(-12, 13 + stride, 7, 14, -0.15, 0, Math.PI * 2); ctx.ellipse(12, 13 - stride, 7, 14, 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6f83a2'; ctx.beginPath(); ctx.ellipse(0, 2, 22, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8298b7'; ctx.beginPath(); ctx.ellipse(0, -18, 25, 23, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#657797'; ctx.beginPath(); ctx.moveTo(-22, -28); ctx.lineTo(-24, -54); ctx.lineTo(-5, -38); ctx.closePath(); ctx.moveTo(22, -28); ctx.lineTo(24, -54); ctx.lineTo(5, -38); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f3b9c6'; ctx.beginPath(); ctx.moveTo(-18, -33); ctx.lineTo(-20, -47); ctx.lineTo(-10, -38); ctx.closePath(); ctx.moveTo(18, -33); ctx.lineTo(20, -47); ctx.lineTo(10, -38); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f3e9e1'; ctx.beginPath(); ctx.ellipse(0, -10, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.ellipse(-9, -21, 3.5, 5, 0, 0, Math.PI * 2); ctx.ellipse(9, -21, 3.5, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#28344c'; ctx.beginPath(); ctx.ellipse(0, -9, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-5, -4); ctx.quadraticCurveTo(0, 1, 5, -4); ctx.stroke();
  ctx.fillStyle = '#ff6a86'; ctx.beginPath(); ctx.moveTo(-18, 4); ctx.lineTo(18, 3); ctx.lineTo(13, 13); ctx.lineTo(-15, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(0, 8, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function minimapBounds() {
  const compact = viewW < 430;
  const width = compact ? 112 : viewW < 620 ? 132 : 154;
  const height = compact ? 84 : viewW < 620 ? 96 : 112;
  return { x: viewW - width - 14, y: compact ? 68 : 76, width, height };
}
function drawCompetitors(time) {
  if (!state.started) return;
  for (const agent of competitorAgents) {
    const bag = Number(state.competitorBags[agent.id]) || STARTING_BAG;
    const progress = Math.max(0, Math.min(1, (bag - STARTING_BAG) / (TRADING_TEMPLE_TARGET - STARTING_BAG)));
    const bob = Math.sin(time * 4 + agent.phase) * 3;
    const color = agent.colors?.primary || '#65dce8';
    const trim = agent.colors?.accent || '#ffe47a';

    // Their persistent, comic shadow pursuer follows them through the same realm.
    ctx.save();
    ctx.translate(agent.ghostX, agent.ghostY + bob * 0.35);
    ctx.globalAlpha = 0.82;
    ctx.shadowColor = '#b384ff'; ctx.shadowBlur = 15;
    ctx.fillStyle = 'rgba(38,27,81,.88)'; ctx.strokeStyle = '#d9bcff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -5, 15, Math.PI, Math.PI * 2); ctx.lineTo(14, 11); ctx.quadraticCurveTo(8, 7, 3, 13); ctx.quadraticCurveTo(-3, 7, -9, 13); ctx.quadraticCurveTo(-14, 8, -15, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0; ctx.fillStyle = '#fff0a6';
    ctx.beginPath(); ctx.ellipse(-5, -3, 2.2, 3.5, 0, 0, Math.PI * 2); ctx.ellipse(5, -3, 2.2, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    if (time < agent.ghostStunnedUntil) { ctx.fillStyle = '#fff3a6'; ctx.font = 'bold 17px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('✦', 0, -22); }
    ctx.restore();

    // Individual woven rugs and rider markers make each rival legible at map scale.
    ctx.save(); ctx.translate(agent.x, agent.y + bob);
    ctx.fillStyle = 'rgba(13,18,48,.26)'; ctx.beginPath(); ctx.ellipse(2, 17, 29, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.shadowColor = color; ctx.shadowBlur = 13;
    ctx.fillStyle = agent.colors?.secondary || '#394b82'; ctx.strokeStyle = trim; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, 7, 25, 14, Math.sin(time * 1.7 + agent.phase) * 0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,238,183,.82)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(0, 7, 18, 9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '23px "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(agent.icon || '🧭', 0, -4);
    const plateW = 116;
    ctx.fillStyle = 'rgba(17,26,60,.91)'; ctx.strokeStyle = color; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(-plateW / 2, -57, plateW, 31, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '900 8px Inter, system-ui, sans-serif'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(agent.nickname, 0, -45, plateW - 8);
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.roundRect(-46, -40, 92, 4, 2); ctx.fill();
    ctx.fillStyle = progress >= 1 ? '#9cffc4' : trim; ctx.beginPath(); ctx.roundRect(-46, -40, 92 * progress, 4, 2); ctx.fill();
    ctx.fillStyle = '#dceeff'; ctx.font = '700 7px Inter, system-ui, sans-serif'; ctx.fillText(`${money(bag)} / $160`, 0, -31, plateW - 8);
    ctx.restore();
  }
}
function drawCompetitorShots() {
  for (const shot of competitorShots) {
    ctx.save(); ctx.translate(shot.x, shot.y); ctx.rotate(Math.atan2(shot.vy, shot.vx));
    ctx.globalAlpha = Math.min(1, shot.life * 1.8); ctx.shadowColor = '#ff9c37'; ctx.shadowBlur = 14;
    ctx.strokeStyle = '#ffd86e'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(7, 0); ctx.stroke();
    ctx.fillStyle = '#fff5b3'; ctx.beginPath(); ctx.arc(8, 0, 3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
}
function drawNpc(npc, time, targetNpc = null) {
  const isFlasher = npc.role === 'flasher';
  const bob = Math.sin(time * (isFlasher ? 4 : 3) + npc.phase) * (isFlasher ? 7 : 3);
  if (npc.type === 'wolf') drawWolf(npc, time);
  else drawSprite(IMG[npc.type], npc.x, npc.y + bob, isFlasher ? 65 : 73, Math.sin(time * 2 + npc.phase) * 0.035);
  drawRivalRunic(npc, time, bob);
  // Keep nameplates readable, but never pin off-screen creatures to viewport edges.
  const screenX = npc.x - state.camera.x; const screenY = npc.y - state.camera.y;
  if (screenX < -65 || screenX > viewW + 65 || screenY < -82 || screenY > viewH + 65) return;
  const compact = viewW < 540;
  if (npc === targetNpc) {
    const pulse = Math.sin(time * 5) * 2;
    ctx.save(); ctx.strokeStyle = 'rgba(255,226,111,.92)'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.ellipse(npc.x, npc.y + 9, 48 + pulse, 35 + pulse * 0.5, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#fff1a6'; ctx.shadowColor = '#ffc947'; ctx.shadowBlur = 14; ctx.font = '900 23px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('▼', npc.x, npc.y - 82 + bob); ctx.restore();
  }
  ctx.save(); ctx.textAlign = 'center'; ctx.font = compact ? '800 10px Inter, system-ui, sans-serif' : '700 12px Inter, system-ui, sans-serif';
  ctx.fillStyle = encounterCompleted(npc) ? 'rgba(34,105,83,.92)' : 'rgba(34,48,81,.86)';
  const shortName = npc.shortLabel || (npc.id === 'wolf' ? 'WOLFE' : npc.id.toUpperCase());
  const roleBadge = npc.role === 'flasher' ? '⚡ FLASH LOAN' : 'TRADE PRACTICE';
  const status = encounterCompleted(npc) ? '✓ CLEARED' : roleBadge;
  const label = `${shortName} · ${status}`;
  const width = (compact ? Math.max(ctx.measureText(shortName).width, ctx.measureText(status).width) : ctx.measureText(label).width) + 16;
  const height = compact ? 32 : 22;
  const labelTop = npc.y - (compact ? 74 : 67) + bob;
  let labelX = Math.max(state.camera.x + width / 2 + 8, Math.min(state.camera.x + viewW - width / 2 - 8, npc.x));
  const minimap = minimapBounds();
  const labelScreenX = labelX - state.camera.x;
  const labelScreenTop = labelTop - state.camera.y;
  const overlapsMinimap = labelScreenTop < minimap.y + minimap.height && labelScreenTop + height > minimap.y
    && labelScreenX + width / 2 > minimap.x && labelScreenX - width / 2 < minimap.x + minimap.width;
  if (overlapsMinimap) {
    const clearCenter = Math.max(width / 2 + 8, minimap.x - 8 - width / 2);
    labelX = state.camera.x + Math.min(labelScreenX, clearCenter);
  }
  ctx.beginPath(); ctx.roundRect(labelX - width / 2, labelTop, width, height, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  if (compact) {
    ctx.fillText(shortName, labelX, labelTop + 12);
    ctx.fillText(status, labelX, labelTop + 25);
  } else {
    ctx.fillText(label, labelX, labelTop + 15);
  }
  if (distance(state.player.x, state.player.y, npc.x, npc.y) < 100) {
    ctx.strokeStyle = '#ffe479'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(npc.x, npc.y, 39, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
function drawHunter(hunter, time) {
  const palette = currentTheme().hunter;
  const stunned = state.time < hunter.stunnedUntil;
  const bob = Math.sin(time * 6 + hunter.phase) * (stunned ? 1 : 3);
  ctx.save(); ctx.translate(hunter.x, hunter.y + bob);
  ctx.fillStyle = stunned ? 'rgba(255,220,110,.24)' : 'rgba(18,13,52,.28)';
  ctx.beginPath(); ctx.ellipse(0, 20, 29, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = stunned ? 0.68 : 1;
  if (state.worldIndex === 1) {
    ctx.strokeStyle = palette.edge; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      const sway = Math.sin(time * 5 + i + hunter.phase) * 5;
      ctx.beginPath(); ctx.moveTo(i * 9, 5); ctx.quadraticCurveTo(i * 12 + sway, 20, i * 13 + sway, 31 + Math.abs(i) * 2); ctx.stroke();
    }
  }
  // Each realm has its own original shadow species and silhouette details.
  ctx.fillStyle = palette.fill; ctx.strokeStyle = palette.edge; ctx.lineWidth = 2;
  ctx.beginPath();
  if (state.worldIndex === 1) {
    ctx.ellipse(0, -12, 26, 29, 0, 0, Math.PI * 2);
  } else if (state.worldIndex === 2) {
    ctx.moveTo(-25, 12); ctx.lineTo(-20, -24); ctx.lineTo(-8, -36); ctx.lineTo(0, -29); ctx.lineTo(8, -36); ctx.lineTo(20, -24); ctx.lineTo(25, 12); ctx.lineTo(0, 24); ctx.closePath();
  } else {
    ctx.moveTo(-23, 14); ctx.lineTo(-19, -13); ctx.lineTo(-30, -36); ctx.lineTo(-9, -31); ctx.quadraticCurveTo(0, -47, 10, -31); ctx.lineTo(30, -36); ctx.lineTo(20, -10); ctx.lineTo(25, 14); ctx.quadraticCurveTo(0, 26, -23, 14); ctx.closePath();
  }
  ctx.fill(); ctx.stroke();
  if (state.worldIndex === 2) {
    ctx.strokeStyle = palette.edge; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-11, -27); ctx.lineTo(-17, -43); ctx.moveTo(11, -27); ctx.lineTo(17, -43); ctx.stroke();
  }
  ctx.fillStyle = palette.face; ctx.beginPath(); ctx.ellipse(0, -12, 17, 19, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = stunned ? '#fff6ab' : palette.eye; ctx.shadowColor = palette.eye; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.ellipse(-7, -14, 3.5, 5, -0.15, 0, Math.PI * 2); ctx.ellipse(7, -14, 3.5, 5, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = palette.edge; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(0, 4, 6, 0); ctx.stroke();
  ctx.globalAlpha = 1;
  const label = hunter.captureReady ? 'WEAKENED · RUNIC CAPTURE' : `${palette.species} · ${hunter.personalityLabel} · ${hunter.speedClass}`;
  ctx.textAlign = 'center'; ctx.font = '800 10px Inter, system-ui, sans-serif';
  ctx.fillStyle = 'rgba(30,20,65,.92)';
  const width = Math.max(100, ctx.measureText(label).width + 14);
  ctx.beginPath(); ctx.roundRect(-width / 2, -72, width, 19, 9); ctx.fill();
  ctx.fillStyle = '#f4eaff'; ctx.fillText(label, 0, -59);
  ctx.fillStyle = 'rgba(36,24,56,.8)'; ctx.beginPath(); ctx.roundRect(-17, -49, 34, 5, 3); ctx.fill();
  ctx.fillStyle = palette.eye; ctx.beginPath(); ctx.roundRect(-17, -49, 34 * Math.max(0, hunter.hp) / 2, 5, 3); ctx.fill();
  if (hunter.boltCharge > 0) {
    const charge = 1 - hunter.boltCharge / 0.48;
    const targetX = hunter.boltTargetX - hunter.x;
    const targetY = hunter.boltTargetY - hunter.y - bob;
    ctx.save();
    ctx.globalAlpha = 0.32 + 0.58 * charge;
    ctx.strokeStyle = '#92f7ff'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(targetX, targetY); ctx.stroke(); ctx.setLineDash([]);
    ctx.shadowColor = '#77f4ff'; ctx.shadowBlur = 16;
    ctx.strokeStyle = '#d7ffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(targetX, targetY, 14 + Math.sin(time * 25) * 4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(89, 236, 255, .25)'; ctx.beginPath(); ctx.arc(targetX, targetY, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (stunned) { ctx.fillStyle = '#fff1a6'; ctx.font = 'bold 18px Inter, system-ui, sans-serif'; ctx.fillText('✦', Math.sin(time * 12) * 8, -57); }
  ctx.restore();
}
function drawSolarShots() {
  for (const shot of solarShots) {
    const angle = Math.atan2(shot.vy, shot.vx);
    ctx.save(); ctx.translate(shot.x, shot.y); ctx.rotate(angle);
    ctx.globalAlpha = Math.min(1, shot.life * 3);
    ctx.shadowColor = '#ff8c21'; ctx.shadowBlur = 16;
    ctx.strokeStyle = 'rgba(255,178,49,.68)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(1, 0); ctx.stroke();
    ctx.fillStyle = '#ff9d27'; ctx.beginPath(); ctx.ellipse(2, 0, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff9c9'; ctx.beginPath(); ctx.arc(4, 0, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
function drawHunterBolts() {
  for (const bolt of hunterBolts) {
    const angle = Math.atan2(bolt.vy, bolt.vx);
    ctx.save(); ctx.translate(bolt.x, bolt.y); ctx.rotate(angle);
    ctx.globalAlpha = Math.min(1, bolt.life * 1.5);
    ctx.shadowColor = '#57eeff'; ctx.shadowBlur = 18;
    ctx.strokeStyle = '#a5f8ff'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const x = -34 + i * 7;
      const y = Math.sin(bolt.seed + i * 2.2) * (i === 5 ? 1.5 : 5);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = '#dcffff'; ctx.beginPath(); ctx.arc(2, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#52dfff'; ctx.beginPath(); ctx.arc(2, 0, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
function drawCombatEffects() {
  for (const effect of combatEffects) {
    const progress = effect.age / effect.duration; const alpha = 1 - progress;
    ctx.save(); ctx.translate(effect.x, effect.y); ctx.globalAlpha = alpha;
    if (effect.kind === 'impact') {
      ctx.strokeStyle = '#b9faff'; ctx.lineWidth = 4 * alpha + 1;
      ctx.beginPath(); ctx.arc(0, 0, 10 + progress * 31, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const a = effect.seed + i * Math.PI * 2 / 7; const r = 10 + progress * 25;
        ctx.fillStyle = i % 2 ? '#fff4a6' : '#68f5ff'; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 2.5 * alpha + 0.4, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      for (let i = 0; i < 8; i++) {
        const angle = effect.seed + i * Math.PI * 2 / 8;
        const radius = 5 + progress * 25; const size = (1 - progress * 0.72) * (8 + (i % 3) * 2);
        ctx.save(); ctx.translate(Math.cos(angle) * radius, Math.sin(angle) * radius); ctx.rotate(angle);
        ctx.fillStyle = i % 2 ? '#ff7a24' : '#ffd340';
        ctx.beginPath(); ctx.moveTo(0, size); ctx.quadraticCurveTo(size * 1.1, 0, 0, -size * 1.4); ctx.quadraticCurveTo(-size * 1.1, 0, 0, size); ctx.fill();
        ctx.fillStyle = '#fff5b0'; ctx.beginPath(); ctx.ellipse(0, -size * 0.2, size * 0.28, size * 0.55, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
    ctx.restore();
  }
}
function drawRider(x, y, time) {
  const look = state.look;
  ctx.save(); ctx.translate(x, y + Math.sin(time * 5) * 3);
  ctx.globalAlpha = 0.3 + 0.13 * Math.sin(time * 4); ctx.fillStyle = look.aura;
  ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = look.cloth; ctx.beginPath(); ctx.ellipse(0, 8, 13, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = look.fur;
  if (look.animal === 'Bunny') { ctx.beginPath(); ctx.ellipse(-6, -21, 4, 10, -0.1, 0, Math.PI * 2); ctx.ellipse(6, -21, 4, 10, 0.1, 0, Math.PI * 2); ctx.fill(); }
  else { ctx.beginPath(); ctx.arc(-9, -15, look.animal === 'Bear' ? 6 : 7, 0, Math.PI * 2); ctx.arc(9, -15, look.animal === 'Bear' ? 6 : 7, 0, Math.PI * 2); ctx.fill(); }
  ctx.beginPath(); ctx.arc(0, -6, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = look.eye; ctx.beginPath(); ctx.arc(-4, -7, 2, 0, Math.PI * 2); ctx.arc(4, -7, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawRunic(time) {
  const p = state.player; const x = p.x + 46; const y = p.y - 42 + Math.sin(time * 3) * 5;
  ctx.save(); ctx.fillStyle = 'rgba(39,58,115,.85)'; ctx.strokeStyle = '#bdfcff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 19px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ᚱ', x, y + 1);
  ctx.restore();
}
function drawMinimap() {
  const theme = currentTheme();
  const { x, y, width: boxW, height: boxH } = minimapBounds();
  const sx = (boxW - 18) / WORLD.w; const sy = (boxH - 22) / WORLD.h;
  ctx.save(); ctx.fillStyle = 'rgba(22,34,68,.88)'; ctx.beginPath(); ctx.roundRect(x, y, boxW, boxH, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '700 9px Inter, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`${theme.name} · N ↑`, x + 9, y + 13, boxW - 18);
  const ox = x + 9; const oy = y + 18;
  ctx.strokeStyle = 'rgba(255,255,255,.72)'; ctx.lineWidth = 3;
  for (const path of PATHS) { ctx.beginPath(); ctx.moveTo(ox + path.a[0] * sx, oy + path.a[1] * sy); ctx.lineTo(ox + path.b[0] * sx, oy + path.b[1] * sy); ctx.stroke(); }
  for (let i = 0; i < ISLANDS.length; i++) {
    const island = ISLANDS[i]; const ix = ox + island.x * sx; const iy = oy + island.y * sy;
    const rx = Math.max(4, island.rx * sx * 0.65); const ry = Math.max(3, island.ry * sy * 0.65);
    ctx.fillStyle = theme.islands[i]; ctx.beginPath();
    if (theme.key === 'base') ctx.roundRect(ix - rx, iy - ry, rx * 2, ry * 2, 2);
    else ctx.ellipse(ix, iy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const gate = currentLayout().gate;
  ctx.fillStyle = theme.accent; ctx.beginPath(); ctx.arc(ox + gate.x * sx, oy + gate.y * sy, 4, 0, Math.PI * 2); ctx.fill();
  for (const hunter of HUNTERS) {
    ctx.fillStyle = hunter.defeated ? 'rgba(255,255,255,.45)' : theme.hunter.eye;
    ctx.beginPath(); ctx.arc(ox + hunter.x * sx, oy + hunter.y * sy, 3.3, 0, Math.PI * 2); ctx.fill();
  }
  const targetNpc = nextEncounterNpc();
  for (const npc of activeNpcs()) {
    const nx = ox + npc.x * sx; const ny = oy + npc.y * sy;
    if (npc === targetNpc) {
      ctx.strokeStyle = 'rgba(255,231,122,.9)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(nx, ny, 6 + Math.sin(state.time * 4) * 1.1, 0, Math.PI * 2); ctx.stroke();
    }
    if (encounterCompleted(npc)) {
      ctx.fillStyle = '#8bdfb7'; ctx.beginPath(); ctx.arc(nx, ny, 2.7, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = npc === targetNpc ? '#fff0a0' : '#f9c96e';
      ctx.beginPath(); ctx.moveTo(nx, ny - 4.2); ctx.lineTo(nx + 4.2, ny); ctx.lineTo(nx, ny + 4.2); ctx.lineTo(nx - 4.2, ny); ctx.closePath(); ctx.fill();
    }
  }
  for (const agent of competitorAgents) {
    ctx.fillStyle = agent.colors?.primary || '#a8f6ff';
    ctx.beginPath(); ctx.arc(ox + agent.x * sx, oy + agent.y * sy, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c7b0ff';
    ctx.beginPath(); ctx.arc(ox + agent.ghostX * sx, oy + agent.ghostY * sy, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#59fff1'; ctx.beginPath(); ctx.arc(ox + state.player.x * sx, oy + state.player.y * sy, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function render(time) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, viewW, viewH);
  ctx.save(); ctx.translate(-state.camera.x, -state.camera.y);
  worldRenderer.drawWorld({
    worldIndex: state.worldIndex,
    time,
    theme: currentTheme(),
    islands: ISLANDS,
    paths: PATHS,
    obstacles: OBSTACLES,
    currents: AGUA_CURRENTS,
    scenery: currentLayout().scenery,
    pathRadius: pathRadius(),
  });
  drawPortal(time);
  const targetNpc = nextEncounterNpc();
  for (const npc of activeNpcs()) drawNpc(npc, time, targetNpc);
  for (const hunter of HUNTERS) if (!hunter.defeated) drawHunter(hunter, time);
  drawCompetitors(time); drawSolarShots(); drawHunterBolts(); drawCompetitorShots(); drawCombatEffects(); drawMoneyEffects();
  const p = state.player;
  if (state.time < state.invulnerableUntil) {
    ctx.save(); ctx.strokeStyle = 'rgba(122,245,255,.82)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 41, 29, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  ctx.save();
  if (state.time < state.invulnerableUntil && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.38;
  drawSprite(IMG.rug, p.x, p.y + Math.sin(time * 5) * 3, 88, p.direction);
  drawRider(p.x, p.y, time);
  ctx.restore();
  drawRunic(time);
  ctx.restore();
  drawStormOverlay();
  drawMinimap();
  if (joystick.active) {
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.72)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(joystick.sx, joystick.sy, 48, 0, Math.PI * 2); ctx.stroke();
    const length = Math.min(48, Math.hypot(joystick.dx, joystick.dy)); const angle = Math.atan2(joystick.dy, joystick.dx);
    ctx.fillStyle = 'rgba(255,215,106,.88)'; ctx.beginPath(); ctx.arc(joystick.sx + Math.cos(angle) * length, joystick.sy + Math.sin(angle) * length, 21, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
}
function update(dt) {
  state.time += dt;
  updateStorm(dt);
  updateMoneyEffects(dt);
  if (rivalChallenge && !state.paused) updateRivalChallengeTimer(dt);
  if (rivalReplay?.active && !state.paused) updateRivalReplay(dt);
  if (!state.paused) {
    updatePlayer(dt); updateNpcs(dt); updateCompetitors(dt); updateCombatEffects(dt);
    if (!rivalReplay?.active) { updateHunters(dt); updateHunterBolts(dt); updateSolarShots(dt); finishMission(); }
  }
  updateCamera(dt); updateHud(); render(state.time);
  if (state.started && state.time - lastSaveAt >= 6) saveGame();
}
let previous = performance.now();
let lastFrameErrorAt = -Infinity;
function loop(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  try {
    update(dt);
  } catch (error) {
    // A single transient drawing/UI error must not permanently stop the game loop.
    if (now - lastFrameErrorAt >= 4000) {
      console.error('[HUNTERS] Recovered from a game-frame error:', error);
      lastFrameErrorAt = now;
    }
    // Reset the canvas backing surface and its drawing-state stack before
    // retrying. A thrown draw call can otherwise leave clipping/transforms
    // active and make subsequent frames appear as sky-only or blank.
    try {
      resize();
      updateCamera(dt);
      render(state.time);
      updateHud();
    } catch (recoveryError) {
      if (now - lastFrameErrorAt >= 4000) {
        console.error('[HUNTERS] Frame recovery also encountered an error:', recoveryError);
        lastFrameErrorAt = now;
      }
    }
  } finally {
    requestAnimationFrame(loop);
  }
}
state.paused = true;
state.started = false;
titleScreen.style.display = 'grid';
storyScreen.style.display = 'none';
hideModal();
updateContinueButton();
updateHud();
requestAnimationFrame(loop);
