// サウンド：ステージごとのBGM・効果音（SE）・マスター音量管理・フェードアウト対応

let currentBgmKey = "";
let fadeIntervalId = null;

// 保存された音量を読み込み（初期値 0.7）
let masterVolume = (() => {
  const saved = localStorage.getItem("hopbird_volume");
  return saved !== null ? Math.max(0, Math.min(1, parseFloat(saved))) : 0.7;
})();

const titleBgmAudio = new Audio("Title_BGM.mp3");
titleBgmAudio.loop = true;
titleBgmAudio.volume = masterVolume;

const stage1Audio = new Audio("stage_1_BGM.mp3");
stage1Audio.loop = true;
stage1Audio.volume = masterVolume;

const stage2Audio = new Audio("stage_2_BGM.mp3");
stage2Audio.loop = true;
stage2Audio.volume = masterVolume;

const finalStageAudio = new Audio("final_bgm.mp3");
finalStageAudio.loop = true;
finalStageAudio.volume = masterVolume;

const ALL_BGM_AUDIOS = [titleBgmAudio, stage1Audio, stage2Audio, finalStageAudio];

// ==========================================
// ★★★ 効果音（SE）の設定・微調整エリア ★★★
// ==========================================
// 1. ステージ2中ボス（泥濘の鋼鉄巨兵）落下SE
const mechDropSeAudio = new Audio("stage_2_Boss_BGM.mp3");
const MECH_DROP_SE_VOLUME_RATE = 1.0;
const MECH_DROP_SE_START_SEC = 0.0;

// 2. 選択肢カーソル移動・決定時のSE
// ※ファイル名を変えた場合はここの文字列を書き換えてください
const selectSeAudio = new Audio("sentakusi_SE.mp3");
const SELECT_SE_VOLUME_RATE = 0.95;

function playSelectSe() {
  if (masterVolume <= 0) {
    return;
  }
  selectSeAudio.pause();
  selectSeAudio.currentTime = 0;
  selectSeAudio.volume = Math.max(0, Math.min(1, masterVolume * SELECT_SE_VOLUME_RATE));
  selectSeAudio.play().catch(() => {});
}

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

function setMasterVolume(val) {
  masterVolume = Math.max(0, Math.min(1, val));
  if (fadeIntervalId === null) {
    for (const a of ALL_BGM_AUDIOS) {
      a.volume = masterVolume;
    }
  }
  mechDropSeAudio.volume = Math.max(0, Math.min(1, masterVolume * MECH_DROP_SE_VOLUME_RATE));
  selectSeAudio.volume = Math.max(0, Math.min(1, masterVolume * SELECT_SE_VOLUME_RATE));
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
  for (const a of ALL_BGM_AUDIOS) {
    a.pause();
    a.currentTime = 0;
    a.volume = masterVolume;
  }
  stopAllSe();
  currentBgmKey = "";
}

function fadeOutBgm(durationMs = 340) {
  if (fadeIntervalId !== null) {
    return;
  }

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
  if (key === "stage0") return stage1Audio;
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
    nextKey = "stage" + stageIdx;
  } else {
    if (currentBgmKey !== "") {
      stopBgm();
    }
    return;
  }

  if (nextKey === currentBgmKey) {
    const targetAudio = getAudioForKey(nextKey);
    if (targetAudio && targetAudio.paused) {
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
