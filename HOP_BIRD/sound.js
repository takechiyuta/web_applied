// サウンド：ステージごとのBGM・前座からのクロスフェード・効果音（SE）・マスター音量管理

let currentBgmKey = "";
let fadeIntervalId = null;
let stage1MainStarted = false;     // ステージ1で中ボス用メインBGMへ移行済みか
let stage1CrossfadeTimerId = null; // 前座BGMのフェードアウト用タイマー
let stage1OverlapTimerId = null;   // メインBGMの重ね再生開始タイマー

// 保存された音量を読み込み（初期値 0.7）
let masterVolume = (() => {
  const saved = localStorage.getItem("hopbird_volume");
  return saved !== null ? Math.max(0, Math.min(1, parseFloat(saved))) : 0.7;
})();

const titleBgmAudio = new Audio("Title_BGM.mp3");
titleBgmAudio.loop = true;
titleBgmAudio.volume = masterVolume;

// ステージ1の前座BGM（中ボス出現前）
const stage1ZenzaAudio = new Audio("stage_1_zenza_BGM.mp3");
stage1ZenzaAudio.loop = true;
stage1ZenzaAudio.volume = masterVolume;

// ステージ1のメインBGM（中ボス出現時〜）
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
// 効果音（SE）の設定・微調整エリア
// ==========================================
// 1. 選択肢決定SE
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

// 2. ステージ2中ボス（泥濘の鋼鉄巨兵）落下SE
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

// ==========================================
// ★★★ ステージ1：前座BGM → メインBGM クロスフェード切り替え ★★★
// ==========================================
function transitionStage1ToMainBgm() {
  if (stage1MainStarted) {
    return;
  }
  stage1MainStarted = true;
  currentBgmKey = "stage0_main";
  clearStage1CrossfadeTimers();

  // ★ 前座BGMが完全に消えるまでの時間（ミリ秒）
  const zenzaFadeMs = 1500;
  // ★ 前座BGMが消え切る前にメインBGMを流し始めるまでの待ち時間（ミリ秒）
  //    （1500ms の途中で 450ms 後に開始するので、約1秒間2曲が重なってフェード切り替わりする）
  const mainStartDelayMs = 450;

  const steps = 20;
  const stepTime = Math.floor(zenzaFadeMs / steps);
  const startZenzaVol = stage1ZenzaAudio.paused ? 0 : stage1ZenzaAudio.volume;
  let step = 0;

  // 1. 前座BGMをゆっくりフェードアウト開始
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

  // 2. 前座BGMがまだ消えるより前に、今のメインBGM（stage_1_BGM.mp3）をフェードイン再生開始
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

// 画面暗転と同時にBGMをフェードアウトさせ、完了したら完全無音にする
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
  // ロード中および画面暗転フェードアウト中は新規再生や切り替えを行わない
  if (state === "loading" || fadeIntervalId !== null) {
    return;
  }

  let nextKey = "";
  if (state === "title" || state === "save_select" || state === "option" || state === "map") {
    nextKey = "title_menu";
  } else if (state === "play" || state === "clear" || state === "pause") {
    if (stageIdx === 0) {
      // ステージ1は中ボス出現前なら前座BGM、出現後（クリア・ポーズ含む）はメインBGMを維持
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
