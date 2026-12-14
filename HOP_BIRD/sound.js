// サウンド：ステージごとのBGM
// STAGE 1は stage_1_BGM.mp3 / STAGE 2は stage_2_BGM.mp3 / FINAL STAGEは final_bgm.mp3 を再生

let audioCtx = null;
let currentBgmKey = "";
let bgmTimerId = null;
let bgmStep = 0;

// ステージ1用の外部音声ファイル（中ボス撃破までループ再生）
const stage1Audio = new Audio("stage_1_BGM.mp3");
stage1Audio.loop = true;
stage1Audio.volume = 0.7;

// ステージ2用の外部音声ファイル（中ボス撃破までループ再生）
const stage2Audio = new Audio("stage_2_BGM.mp3");
stage2Audio.loop = true;
stage2Audio.volume = 0.7;

// 最終ステージ用の外部音声ファイル
const finalStageAudio = new Audio("final_bgm.mp3");
finalStageAudio.loop = true;
finalStageAudio.volume = 0.7;

function initAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function playTone(midi, duration, type = "triangle", volume = 0.06) {
  if (!audioCtx || midi <= 0) {
    return;
  }
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(midiToFreq(midi), now);

  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + duration);
}

// バックアップ用オーケストラ音源
function playOrchestraStrings(midiNotes, duration, volume = 0.032) {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1400, now);

  const masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(0.001, now);
  masterGain.gain.linearRampToValueAtTime(volume, now + 0.14);
  masterGain.gain.setValueAtTime(volume * 0.85, now + duration * 0.7);
  masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.25);

  filter.connect(masterGain);
  masterGain.connect(audioCtx.destination);

  const detunes = Array.of(-8, 0, 8);
  for (const midi of midiNotes) {
    if (midi <= 0) continue;
    const freq = midiToFreq(midi);
    for (const dt of detunes) {
      const osc = audioCtx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(dt, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.3);
    }
  }
}

function playOrchestraBrass(midi, duration, volume = 0.055) {
  if (!audioCtx || midi <= 0) return;
  const now = audioCtx.currentTime;
  const freq = midiToFreq(midi);

  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(600, now);
  filter.frequency.exponentialRampToValueAtTime(2400, now + 0.09);
  filter.frequency.exponentialRampToValueAtTime(1600, now + duration);

  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.06);
  gain.gain.setValueAtTime(volume * 0.9, now + duration * 0.8);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.15);

  filter.connect(gain);
  gain.connect(audioCtx.destination);

  const detunes = Array.of(-5, 5);
  for (const dt of detunes) {
    const osc = audioCtx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, now);
    osc.detune.setValueAtTime(dt, now);
    osc.connect(filter);
    osc.start(now);
    osc.stop(now + duration + 0.2);
  }
}

function playTimpani(midi, volume = 0.14) {
  if (!audioCtx || midi <= 0) return;
  const now = audioCtx.currentTime;
  const freq = midiToFreq(midi);

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(freq * 1.45, now);
  osc.frequency.exponentialRampToValueAtTime(freq, now + 0.07);

  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + 0.6);
}

const BGM_TRACKS = {
  title: {
    tempo: 220,
    type: "triangle",
    notes: Array.of(72, 76, 79, 84, 79, 76, 74, 77, 81, 86, 81, 77, 72, 76, 79, 84)
  },
  map: {
    tempo: 200,
    type: "triangle",
    notes: Array.of(67, 72, 76, 74, 72, 69, 67, 0, 69, 74, 77, 76, 74, 71, 72, 0)
  },
  stage0: {
    tempo: 185,
    type: "triangle",
    notes: Array.of(72, 74, 76, 79, 76, 74, 72, 0, 74, 76, 79, 81, 79, 76, 74, 0)
  },
  stage1: {
    tempo: 210,
    type: "sine",
    notes: Array.of(69, 72, 76, 74, 72, 69, 68, 0, 69, 72, 77, 76, 74, 71, 69, 0)
  },
  stage2: {
    tempo: 170,
    type: "square",
    notes: Array.of(52, 52, 55, 52, 58, 57, 55, 52, 50, 50, 53, 50, 57, 55, 53, 50)
  },
  stage3: {
    tempo: 145,
    type: "sawtooth",
    notes: Array.of(60, 67, 72, 75, 60, 67, 72, 75, 58, 65, 70, 74, 58, 65, 70, 74)
  }
};

const FINAL_ORCHESTRA = {
  stepMs: 165,
  chords: Array.of(
    Array.of(50, 57, 62, 65),
    Array.of(46, 53, 58, 62),
    Array.of(48, 55, 60, 64),
    Array.of(45, 52, 57, 60),
    Array.of(46, 53, 58, 62),
    Array.of(43, 50, 55, 58),
    Array.of(45, 52, 57, 62),
    Array.of(45, 52, 57, 61)
  ),
  melody: Array.of(
    62, 0, 69, 0, 70, 0, 69, 67,
    65, 0, 0, 62, 65, 67, 69, 0,
    67, 0, 72, 0, 74, 0, 72, 70,
    69, 0, 0, 0, 64, 67, 69, 72,
    74, 0, 0, 72, 74, 76, 77, 0,
    76, 0, 74, 0, 72, 0, 70, 69,
    69, 0, 0, 0, 67, 0, 69, 0,
    69, 0, 0, 0, 0, 0, 64, 67
  ),
  ostinato: Array.of(
    50, 57, 62, 57, 50, 57, 62, 57,
    46, 53, 58, 53, 46, 53, 58, 53,
    48, 55, 60, 55, 48, 55, 60, 55,
    45, 52, 57, 52, 45, 52, 57, 52,
    46, 53, 58, 53, 46, 53, 58, 53,
    43, 50, 55, 50, 43, 50, 55, 50,
    45, 52, 57, 52, 45, 52, 57, 52,
    45, 52, 57, 61, 64, 61, 57, 52
  ),
  timpani: Array.of(
    38, 0, 0, 38, 38, 0, 38, 0,
    34, 0, 0, 34, 34, 0, 34, 0,
    36, 0, 0, 36, 36, 0, 36, 0,
    33, 0, 0, 33, 33, 0, 33, 0,
    34, 0, 0, 34, 34, 0, 34, 0,
    31, 0, 0, 31, 31, 0, 31, 0,
    33, 0, 0, 33, 33, 0, 33, 33,
    33, 0, 33, 0, 33, 33, 33, 33
  )
};

function startFallbackSynth(trackKey) {
  if (!audioCtx || audioCtx.state !== "running") {
    return;
  }
  const track = BGM_TRACKS[trackKey];
  if (!track) {
    return;
  }
  const vol = track.type === "sawtooth" || track.type === "square" ? 0.035 : 0.065;

  bgmTimerId = setInterval(() => {
    const note = track.notes[bgmStep % track.notes.length];
    if (note > 0) {
      playTone(note, (track.tempo / 1000) * 0.9, track.type, vol);
    }
    bgmStep += 1;
  }, track.tempo);
}

function startFallbackOrchestra() {
  const orch = FINAL_ORCHESTRA;
  const stepSec = orch.stepMs / 1000;

  const tickOrchestra = () => {
    const idx = bgmStep % 64;
    if (idx % 8 === 0) {
      const chordIdx = Math.floor(idx / 8);
      playOrchestraStrings(orch.chords[chordIdx], stepSec * 8, 0.032);
    }
    const ostNote = orch.ostinato[idx];
    if (ostNote > 0) {
      playTone(ostNote, stepSec * 0.85, "triangle", 0.045);
    }
    const melNote = orch.melody[idx];
    if (melNote > 0) {
      let holdSteps = 1;
      while (idx + holdSteps < 64 && orch.melody[idx + holdSteps] === 0 && holdSteps < 4) {
        holdSteps += 1;
      }
      playOrchestraBrass(melNote, stepSec * holdSteps * 0.95, 0.052);
    }
    const timpNote = orch.timpani[idx];
    if (timpNote > 0) {
      playTimpani(timpNote, 0.14);
    }
    bgmStep += 1;
  };

  tickOrchestra();
  bgmTimerId = setInterval(tickOrchestra, orch.stepMs);
}

function stopBgm() {
  if (bgmTimerId !== null) {
    clearInterval(bgmTimerId);
    bgmTimerId = null;
  }
  stage1Audio.pause();
  stage1Audio.currentTime = 0;

  stage2Audio.pause();
  stage2Audio.currentTime = 0;

  finalStageAudio.pause();
  finalStageAudio.currentTime = 0;

  currentBgmKey = "";
}

function updateBgm(state, stageIdx) {
  initAudio();

  let nextKey = "";
  if (state === "title") {
    nextKey = "title";
  } else if (state === "map") {
    nextKey = "map";
  } else if (state === "play") {
    nextKey = "stage" + stageIdx;
  } else {
    // クリア・ポーズ・ゲームオーバーになったらBGMを停止
    if (currentBgmKey !== "") {
      stopBgm();
    }
    return;
  }

  if (nextKey === currentBgmKey) {
    return;
  }

  stopBgm();
  currentBgmKey = nextKey;
  bgmStep = 0;

  // ==========================================
  // STAGE 1（木漏れ日の森）：stage_1_BGM.mp3 を中ボス撃破まで再生
  // ==========================================
  if (nextKey === "stage0") {
    stage1Audio.currentTime = 0;
    const playPromise = stage1Audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        startFallbackSynth("stage0");
      });
    }
    return;
  }

  // ==========================================
  // STAGE 2（緑の廃墟都市）：stage_2_BGM.mp3 を中ボス撃破まで再生
  // ==========================================
  if (nextKey === "stage1") {
    stage2Audio.currentTime = 0;
    const playPromise = stage2Audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        startFallbackSynth("stage1");
      });
    }
    return;
  }

  // ==========================================
  // FINAL STAGE（創造神戦）：final_bgm.mp3 を再生
  // ==========================================
  if (nextKey === "stage4") {
    finalStageAudio.currentTime = 0;
    const playPromise = finalStageAudio.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        startFallbackOrchestra();
      });
    }
    return;
  }

  // ==========================================
  // その他のステージ・タイトル・マップのBGM再生
  // ==========================================
  startFallbackSynth(nextKey);
}
