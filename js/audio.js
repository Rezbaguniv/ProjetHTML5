// =========================================================
// 1. MOTEUR AUDIO (Web Audio API - Synthèse sans MP3)
// =========================================================
class SoundEngine {
  constructor() {
    this.ctx = null;
    // Gamme mineure pentatonique (en Hz) pour les 8 pas du synthé
    this.synthNotes = [261.63, 311.13, 349.23, 392.00, 466.16, 523.25, 466.16, 392.00];
  }

  init() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContextClass();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  playKick() {
    this.init();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);

    gain.gain.setValueAtTime(0.9, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.2);
  }

  playSnare() {
    this.init();
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.15;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 900;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.6, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noise.start(now);
  }

  playSynth(stepIndex) {
    this.init();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(this.synthNotes[stepIndex % this.synthNotes.length], now);

    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.22);
  }
}

// =========================================================
// 2. ÉTAT DU SÉQUENCEUR & CONTRÔLES
// =========================================================
const engine = new SoundEngine();
const STEPS = 8;
let isPlaying = false;
let currentStep = 0;
let timerId = null;

// Modèle de données JSON partagé entre le studio et la galerie
let currentSong = {
  bpm: 120,
  tracks: {
    kick:  [1, 0, 0, 0, 1, 0, 0, 0],
    snare: [0, 0, 1, 0, 0, 0, 1, 0],
    synth: [1, 0, 1, 0, 0, 1, 0, 0]
  }
};

const TRACK_CONFIG = [
  { key: "kick", label: "🥁 Kick" },
  { key: "snare", label: "👏 Snare" },
  { key: "synth", label: "🎹 Synthé" }
];

const gridEl = document.getElementById("sequencer-grid");
const bpmSlider = document.getElementById("bpm-slider");
const bpmValueEl = document.getElementById("bpm-value");

function renderGrid() {
  gridEl.innerHTML = "";

  TRACK_CONFIG.forEach((track) => {
    const row = document.createElement("div");
    row.className = "track-row";

    const label = document.createElement("span");
    label.className = "track-label";
    label.textContent = track.label;
    row.appendChild(label);

    for (let step = 0; step < STEPS; step++) {
      const pad = document.createElement("button");
      pad.type = "button";
      pad.className = "pad";
      pad.dataset.track = track.key;
      pad.dataset.step = step;

      if (currentSong.tracks[track.key][step] === 1) {
        pad.classList.add("active");
      }

      pad.addEventListener("click", () => {
        const isActive = currentSong.tracks[track.key][step] === 1;
        currentSong.tracks[track.key][step] = isActive ? 0 : 1;
        pad.classList.toggle("active");

        // Pré-écoute immédiate lorsqu'on active une case
        if (!isActive) {
          triggerInstrument(track.key, step);
        }
      });

      row.appendChild(pad);
    }

    gridEl.appendChild(row);
  });
}

function triggerInstrument(trackKey, step) {
  if (trackKey === "kick") engine.playKick();
  if (trackKey === "snare") engine.playSnare();
  if (trackKey === "synth") engine.playSynth(step);
}

function playStep() {
  // Mise à jour visuelle de la colonne active
  document.querySelectorAll(".pad").forEach((pad) => {
    pad.classList.toggle("step-current", Number(pad.dataset.step) === currentStep);
  });

  // Lecture des instruments actifs sur ce pas
  if (currentSong.tracks.kick[currentStep]) engine.playKick();
  if (currentSong.tracks.snare[currentStep]) engine.playSnare();
  if (currentSong.tracks.synth[currentStep]) engine.playSynth(currentStep);

  currentStep = (currentStep + 1) % STEPS;
}

function startPlayback() {
  if (isPlaying) return;
  engine.init();
  isPlaying = true;
  currentStep = 0;

  const stepDurationMs = (60 / currentSong.bpm / 2) * 1000;
  playStep();
  timerId = setInterval(playStep, stepDurationMs);
}

function stopPlayback() {
  isPlaying = false;
  clearInterval(timerId);
  currentStep = 0;
  document.querySelectorAll(".pad").forEach((pad) => pad.classList.remove("step-current"));
}

document.getElementById("btn-play").addEventListener("click", startPlayback);
document.getElementById("btn-stop").addEventListener("click", stopPlayback);

document.getElementById("btn-clear").addEventListener("click", () => {
  stopPlayback();
  TRACK_CONFIG.forEach((t) => {
    currentSong.tracks[t.key] = Array(STEPS).fill(0);
  });
  renderGrid();
});

bpmSlider.addEventListener("input", (e) => {
  currentSong.bpm = Number(e.target.value);
  bpmValueEl.textContent = currentSong.bpm;
  if (isPlaying) {
    stopPlayback();
    startPlayback();
  }
});

// =========================================================
// 3. PUBLICATION & GALERIE COMMUNAUTAIRE (LocalStorage)
// =========================================================
const STORAGE_KEY = "soundforge_published_tracks";
const galleryListEl = document.getElementById("gallery-list");
const trackCountEl = document.getElementById("track-count");

function getPublishedTracks() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) return JSON.parse(saved);

  // Morceau de démonstration affiché au premier lancement
  return [
    {
      id: "demo-1",
      title: "Midnight Groove (Démo)",
      author: "StudioBot",
      bpm: 124,
      tracks: {
        kick:  [1, 0, 1, 0, 1, 0, 1, 0],
        snare: [0, 0, 1, 0, 0, 0, 1, 1],
        synth: [1, 1, 0, 1, 0, 1, 1, 0]
      }
    }
  ];
}

function savePublishedTracks(tracks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks));
}

function loadSongIntoStudio(song, autoPlay = false) {
  stopPlayback();
  currentSong = {
    bpm: song.bpm,
    tracks: JSON.parse(JSON.stringify(song.tracks))
  };
  bpmSlider.value = currentSong.bpm;
  bpmValueEl.textContent = currentSong.bpm;
  renderGrid();
  if (autoPlay) startPlayback();
}

function renderGallery() {
  const tracks = getPublishedTracks();
  trackCountEl.textContent = `${tracks.length} morceau${tracks.length > 1 ? "x" : ""}`;
  galleryListEl.innerHTML = "";

  tracks.forEach((song) => {
    const card = document.createElement("article");
    card.className = "track-card";

    card.innerHTML = `
      <div class="track-info">
        <h4>${escapeHtml(song.title)}</h4>
        <div class="track-meta">Par <strong>${escapeHtml(song.author)}</strong> • ${song.bpm} BPM</div>
      </div>
      <div class="track-actions">
        <button type="button" class="btn btn-primary btn-listen">▶ Écouter</button>
      </div>
    `;

    card.querySelector(".btn-listen").addEventListener("click", () => {
      loadSongIntoStudio(song, true);
    });

    galleryListEl.appendChild(card);
  });
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

document.getElementById("publish-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const titleInput = document.getElementById("track-title");
  const authorInput = document.getElementById("track-author");

  const newTrack = {
    id: `track-${Date.now()}`,
    title: titleInput.value.trim(),
    author: authorInput.value.trim(),
    bpm: currentSong.bpm,
    tracks: JSON.parse(JSON.stringify(currentSong.tracks))
  };

  const tracks = getPublishedTracks();
  tracks.unshift(newTrack);
  savePublishedTracks(tracks);

  titleInput.value = "";
  renderGallery();
});

// Initialisation au chargement de la page
renderGrid();
renderGallery();