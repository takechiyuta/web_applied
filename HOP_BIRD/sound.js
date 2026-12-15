// サウンド：ステージごとのBGM・前座からのクロスフェード・効果音（SE・シンセSE）・マスター音量管理

let currentBgmKey = "";
let fadeIntervalId = null;
let stage1MainStarted = false;
let stage1CrossfadeTimerId = null;
let stage1OverlapTimerId = null;

// Web Audio API コンテキスト（ダークファンタジー風SE合成用）
let seAudioCtx = null;

function ensureSeAudioCtx() {
  if (!seAudioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      seAudioCtx = new AudioCtx();
    }
  }
  if (seAudioCtx && seAudioCtx.state === "suspended") {
    seAudioCtx.resume().catch(() => {});
  }
  return seAudioCtx;
}

// 保存された音量を読み込み（初期値 0.7）
let masterVolume = (() => {
  const saved = localStorage.getItem("hopbird_volume");
  return saved !== null ? Math.max(0, Math.min(1, parseFloat(saved))) : 0.7;
})();

const titleBgmAudio = new Audio("Title_BGM.mp3");
titleBgmAudio.loop = true;
titleBgmAudio.volume = masterVolume;

const stage1ZenzaAudio = new Audio("stage_1_zenza_BGM.mp3");
stage1ZenzaAudio.loop = true;
stage1ZenzaAudio.volume = masterVolume;

const stage1Audio = new Audio("stage_1_BGM.mp3");
stage1Audio.loop = true;
stage1Audio.volume = masterVolume;

const stage2Audio = new Audio("stage_2_BGM.mp3");
stage2Audio.loop = true;
stage2Audio.volume = masterVolume;

const finalStageAudio = new Audio("final_bgm.mp3");
finalStageAudio.loop = true;
finalStageAudio.volume = masterVolume;

const ALL_BGM_AUDIOS = Array.of(
  titleBgmAudio,
  stage1ZenzaAudio,
  stage1Audio,
  stage2Audio,
  finalStageAudio
);

// ==========================================
// 外部MP3効果音（SE）
// ==========================================
const selectSeAudio = new Audio("sentakusi_SE.mp3");
const SELECT_SE_VOLUME_RATE = 1.0;

function playSelectSe() {
  if (masterVolume <= 0) {
    return;
  }
  selectSeAudio.pause();
  selectSeAudio.currentTime = 0;
  selectSeAudio.volume = Math.max(0, Math.min(1, masterVolume * SELECT_SE_VOLUME_RATE));
  selectSeAudio.play().catch(() => {});
}

const mechDropSeAudio = new Audio("stage_2_Boss_BGM.mp3");
const MECH_DROP_SE_VOLUME_RATE = 1.0;
const MECH_DROP_SE_START_SEC = 0.0;

function playMechDropSe() {
  if (masterVolume <= 0) {
    return;
  }
  mechDropSeAudio.pause();
  mechDropSeAudio.currentTime = MECH_DROP_SE_START_SEC;
  mechDropSeAudio.volume = Math.max(0, Math.min(1, masterVolume * MECH_DROP_SE_VOLUME_RATE));
  mechDropSeAudio.play().catch(() => {});
}

// ==========================================
// ★★★ ダークファンタジー風 合成SE（ホバー・斬撃・大攻撃） ★★★
// ==========================================

// 1. 選択肢ホバーSE：「フォン…」と深く響くダークファンタジー風カーソル音
function playHoverSe() {
  if (masterVolume <= 0) {
    return;
  }
  const ctx = ensureSeAudioCtx();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;
  const volScale = masterVolume / 0.7;

  // 基音（柔らかい正弦波：フワッと立ち上がり余韻を引く）
  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = "sine";
  osc1.frequency.setValueAtTime(310, now);
  osc1.frequency.exponentialRampToValueAtTime(246.94, now + 0.38); // B3へわずかに沈む余韻

  gain1.gain.setValueAtTime(0.0001, now);
  gain1.gain.linearRampToValueAtTime(0.14 * volScale, now + 0.035);
  gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

  // 倍音（神秘的な金属・鐘の残響）
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = "triangle";
  osc2.frequency.setValueAtTime(620, now);
  osc2.frequency.exponentialRampToValueAtTime(493.88, now + 0.32);

  gain2.gain.setValueAtTime(0.0001, now);
  gain2.gain.linearRampToValueAtTime(0.045 * volScale, now + 0.02);
  gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

  osc1.connect(gain1);
  gain1.connect(ctx.destination);
  osc2.connect(gain2);
  gain2.connect(ctx.destination);

  osc1.start(now);
  osc1.stop(now + 0.48);
  osc2.start(now);
  osc2.stop(now + 0.38);
}

// 2. 通常斬撃SE：「ヴン…」と大気を切る低い風切り音
function playSlashSe() {
  if (masterVolume <= 0) {
    return;
  }
  const ctx = ensureSeAudioCtx();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;
  const volScale = masterVolume / 0.7;

  // 低い唸り（ヴン…の芯）
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(165, now);
  osc.frequency.exponentialRampToValueAtTime(68, now + 0.22);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(520, now);
  filter.frequency.exponentialRampToValueAtTime(140, now + 0.22);
  filter.Q.setValueAtTime(2.5, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.22 * volScale, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.26);

  // 風切りノイズ（刃の風圧）
  const bufferSize = Math.floor(ctx.sampleRate * 0.22);
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;

  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.setValueAtTime(680, now);
  band.frequency.exponentialRampToValueAtTime(220, now + 0.2);
  band.Q.setValueAtTime(1.8, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.0001, now);
  noiseGain.gain.linearRampToValueAtTime(0.14 * volScale, now + 0.025);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);

  noise.connect(band);
  band.connect(noiseGain);
  noiseGain.connect(ctx.destination);

  noise.start(now);
  noise.stop(now + 0.22);
}

// 3. 右クリック大攻撃の振り下ろしSE：通常斬撃より遥かに重厚な大剣の轟音（「ズヴゥゥン…！」）
function playHeavySlamSe() {
  if (masterVolume <= 0) {
    return;
  }
  const ctx = ensureSeAudioCtx();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;
  const volScale = masterVolume / 0.7;

  // 重低音のうなり（大剣の質量感）
  const subOsc = ctx.createOscillator();
  const subGain = ctx.createGain();
  subOsc.type = "sine";
  subOsc.frequency.setValueAtTime(125, now);
  subOsc.frequency.exponentialRampToValueAtTime(34, now + 0.45);

  subGain.gain.setValueAtTime(0.0001, now);
  subGain.gain.linearRampToValueAtTime(0.38 * volScale, now + 0.035);
  subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

  subOsc.connect(subGain);
  subGain.connect(ctx.destination);
  subOsc.start(now);
  subOsc.stop(now + 0.5);

  // 重厚な鋸歯状波の風圧（「ヴゥゥン」の厚み）
  const bladeOsc = ctx.createOscillator();
  const bladeFilter = ctx.createBiquadFilter();
  const bladeGain = ctx.createGain();

  bladeOsc.type = "sawtooth";
  bladeOsc.frequency.setValueAtTime(115, now);
  bladeOsc.frequency.exponentialRampToValueAtTime(42, now + 0.42);

  bladeFilter.type = "lowpass";
  bladeFilter.frequency.setValueAtTime(420, now);
  bladeFilter.frequency.exponentialRampToValueAtTime(95, now + 0.42);
  bladeFilter.Q.setValueAtTime(3.2, now);

  bladeGain.gain.setValueAtTime(0.0001, now);
  bladeGain.gain.linearRampToValueAtTime(0.28 * volScale, now + 0.03);
  bladeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);

  bladeOsc.connect(bladeFilter);
  bladeFilter.connect(bladeGain);
  bladeGain.connect(ctx.destination);
  bladeOsc.start(now);
  bladeOsc.stop(now + 0.46);

  // 激しい大気の轟音ノイズ
  const bufferSize = Math.floor(ctx.sampleRate * 0.42);
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;

  const lowFilter = ctx.createBiquadFilter();
  lowFilter.type = "lowpass";
  lowFilter.frequency.setValueAtTime(480, now);
  lowFilter.frequency.exponentialRampToValueAtTime(110, now + 0.4);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.0001, now);
  noiseGain.gain.linearRampToValueAtTime(0.26 * volScale, now + 0.03);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.41);

  noise.connect(lowFilter);
  lowFilter.connect(noiseGain);
  noiseGain.connect(ctx.destination);

  noise.start(now);
  noise.stop(now + 0.42);
}

function stopAllSe() {
  mechDropSeAudio.pause();
  mechDropSeAudio.currentTime = 0;
}
// ==========================================

function clearStage1CrossfadeTimers() {
  if (stage1CrossfadeTimerId !== null) {
    clearInterval(stage1CrossfadeTimerId);
    stage1CrossfadeTimerId = null;
  }
  if (stage1OverlapTimerId !== null) {
    clearTimeout(stage1OverlapTimerId);
    stage1OverlapTimerId = null;
  }
}

function setMasterVolume(val) {
  masterVolume = Math.max(0, Math.min(1, val));
  if (fadeIntervalId === null && stage1CrossfadeTimerId === null) {
    for (const a of ALL_BGM_AUDIOS) {
      a.volume = masterVolume;
    }
  }
  selectSeAudio.volume = Math.max(0, Math.min(1, masterVolume * SELECT_SE_VOLUME_RATE));
  mechDropSeAudio.volume = Math.max(0, Math.min(1, masterVolume * MECH_DROP_SE_VOLUME_RATE));
  localStorage.setItem("hopbird_volume", String(masterVolume));
}

function initAudio() {
  ensureSeAudioCtx();
  if (currentBgmKey === "title_menu" && titleBgmAudio.paused && fadeIntervalId === null) {
    titleBgmAudio.volume = masterVolume;
    titleBgmAudio.play().catch(() => {});
  }
}

function stopBgm() {
  if (fadeIntervalId !== null) {
    clearInterval(fadeIntervalId);
    fadeIntervalId = null;
  }
  clearStage1CrossfadeTimers();
  for (const a of ALL_BGM_AUDIOS) {
    a.pause();
    a.currentTime = 0;
    a.volume = masterVolume;
  }
  stopAllSe();
  currentBgmKey = "";
  stage1MainStarted = false;
}

function transitionStage1ToMainBgm() {
  if (stage1MainStarted) {
    return;
  }
  stage1MainStarted = true;
  currentBgmKey = "stage0_main";
  clearStage1CrossfadeTimers();

  const zenzaFadeMs = 1500;
  const mainStartDelayMs = 450;

  const steps = 20;
  const stepTime = Math.floor(zenzaFadeMs / steps);
const startZenzaVol = stage1ZenzaAudio.paused ? 0 : stage1ZenzaAudio.volume;
let step = 0;
stage1CrossfadeTimerId = setInterval(() => {
step += 1;
const ratio = Math.max(0, 1 - step / steps);
stage1ZenzaAudio.volume = startZenzaVol * ratio;
if (step >= steps) {
clearInterval(stage1CrossfadeTimerId);
stage1CrossfadeTimerId = null;
stage1ZenzaAudio.pause();
stage1ZenzaAudio.currentTime = 0;
stage1ZenzaAudio.volume = masterVolume;
}
}, stepTime);
stage1OverlapTimerId = setTimeout(() => {
stage1OverlapTimerId = null;
if (fadeIntervalId !== null) {
return;
}
stage1Audio.currentTime = 0;
stage1Audio.volume = 0;
stage1Audio.play().catch(() => {});
const inSteps = 12;
const inStepTime = 50;
let inStep = 0;
const fadeInId = setInterval(() => {
if (fadeIntervalId !== null) {
clearInterval(fadeInId);
return;
}
inStep += 1;
const inRatio = Math.min(1, inStep / inSteps);
stage1Audio.volume = masterVolume * inRatio;
if (inStep >= inSteps) {
clearInterval(fadeInId);
}
}, inStepTime);
}, mainStartDelayMs);
}
function fadeOutBgm(durationMs = 340) {
if (fadeIntervalId !== null) {
return;
}
clearStage1CrossfadeTimers();
const playingAudios = ALL_BGM_AUDIOS.filter((a) => !a.paused && a.volume > 0);
if (playingAudios.length === 0) {
stopBgm();
return;
}
const steps = 14;
const stepTime = Math.max(15, Math.floor(durationMs / steps));
const initialVolumes = playingAudios.map((a) => a.volume);
let currentStep = 0;
fadeIntervalId = setInterval(() => {
currentStep += 1;
const ratio = Math.max(0, 1 - currentStep / steps);
for (let i = 0; i < playingAudios.length; i++) {
playingAudios[i].volume = initialVolumes[i] * ratio;
}
if (currentStep >= steps) {
stopBgm();
}
}, stepTime);
}
function getAudioForKey(key) {
if (key === "title_menu") return titleBgmAudio;
if (key === "stage0_zenza") return stage1ZenzaAudio;
if (key === "stage0_main") return stage1Audio;
if (key === "stage1") return stage2Audio;
if (key === "stage4") return finalStageAudio;
return null;
}
function updateBgm(state, stageIdx) {
if (state === "loading" || fadeIntervalId !== null) {
return;
}
let nextKey = "";
if (state === "title" || state === "save_select" || state === "option" || state === "map") {
nextKey = "title_menu";
} else if (state === "play" || state === "clear" || state === "pause") {
if (stageIdx === 0) {
const isMidBossOut = (typeof midBossSpawned !== "undefined" && midBossSpawned) || stage1MainStarted;
nextKey = isMidBossOut ? "stage0_main" : "stage0_zenza";
} else {
nextKey = "stage" + stageIdx;
}
} else {
if (currentBgmKey !== "") {
stopBgm();
}
return;
}
if (nextKey === currentBgmKey) {
const targetAudio = getAudioForKey(nextKey);
if (targetAudio && targetAudio.paused && stage1CrossfadeTimerId === null) {
targetAudio.volume = masterVolume;
targetAudio.play().catch(() => {});
}
return;
}
stopBgm();
currentBgmKey = nextKey;
const nextAudio = getAudioForKey(nextKey);
if (nextAudio) {
nextAudio.volume = masterVolume;
nextAudio.currentTime = 0;
nextAudio.play().catch(() => {});
}
}