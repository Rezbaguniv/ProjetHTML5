// =========================================================
// 1. MOTEUR AUDIO MULTI-INSTRUMENTS (Web Audio API)
// =========================================================
class MultiSoundEngine {
  constructor() {
    this.ctx = null;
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

  triggerRow(instrument, row) {
    this.init();
    if (instrument.type === "drums") {
      this.playDrumPart(row.id, instrument.params);
    } else {
      this.playMelodicNote(row.freq, instrument.params, instrument.type);
    }
  }

  playDrumPart(partId, params) {
    const now = this.ctx.currentTime;
    const vol = params.volume;
    const rel = params.release;

    if (partId === "kick") {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(155, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + Math.min(rel, 0.25));

      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + Math.min(rel + 0.05, 0.35));

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
      return;
    }

    // Bruit blanc filtré pour Snare, Hi-Hat et Clap
    const duration = partId === "hihat" ? 0.07 : Math.min(rel, 0.25);
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    if (partId === "hihat") {
      filter.type = "highpass";
      filter.frequency.value = Math.max(3500, params.cutoff);
    } else if (partId === "clap") {
      filter.type = "bandpass";
      filter.frequency.value = 1400;
    } else {
      filter.type = "highpass";
      filter.frequency.value = 850;
    }

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol * 0.75, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  playMelodicNote(baseFreq, params, instType) {
    const now = this.ctx.currentTime;
    const freq = baseFreq * Math.pow(2, params.octave || 0);
    const vol = params.volume * 0.45;
    const release = params.release;

    const osc = this.ctx.createOscillator();
    osc.type = params.waveform || "triangle";
    osc.frequency.setValueAtTime(freq, now);

    // Filtre passe-bas contrôlé par le paramètre "Brillance / Cutoff"
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(params.cutoff, now);

    const gain = this.ctx.createGain();
    const attack = instType === "keys" ? 0.01 : 0.02;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, now + release);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + release + 0.02);
  }
}

// =========================================================
// 2. CATALOGUE D'INSTRUMENTS & MODÈLE DU PROJET
// =========================================================
const engine = new MultiSoundEngine();

const INSTRUMENT_TEMPLATES = {
  drums: {
    name: "Batterie Studio",
    type: "drums",
    color: "#f43f5e",
    params: { volume: 0.85, waveform: "sine", cutoff: 4500, release: 0.2, octave: 0 },
    rows: [
      { id: "kick",  label: "Kick (Grosse caisse)", key: "a" },
      { id: "snare", label: "Snare (Caisse claire)", key: "z" },
      { id: "hihat", label: "Hi-Hat (Charleston)", key: "e" },
      { id: "clap",  label: "Clap / Perc", key: "r" }
    ]
  },
  synth: {
    name: "Synthétiseur Lead",
    type: "synth",
    color: "#38bdf8",
    params: { volume: 0.75, waveform: "sawtooth", cutoff: 3500, release: 0.28, octave: 0 },
    rows: [
      { id: "C5", label: "Do 5 (C5)",  freq: 523.25, key: "u" },
      { id: "A4", label: "La 4 (A4)",  freq: 440.00, key: "y" },
      { id: "G4", label: "Sol 4 (G4)", freq: 392.00, key: "t" },
      { id: "E4", label: "Mi 4 (E4)",  freq: 329.63, key: "r" },
      { id: "D4", label: "Ré 4 (D4)",  freq: 293.66, key: "e" },
      { id: "C4", label: "Do 4 (C4)",  freq: 261.63, key: "z" },
      { id: "A3", label: "La 3 (A3)",  freq: 220.00, key: "a" }
    ]
  },
  bass: {
    name: "Basse Profonde",
    type: "bass",
    color: "#f59e0b",
    params: { volume: 0.85, waveform: "square", cutoff: 900, release: 0.3, octave: -1 },
    rows: [
      { id: "C4", label: "Do (C3)",  freq: 261.63, key: "t" },
      { id: "A3", label: "La (A2)",  freq: 220.00, key: "r" },
      { id: "G3", label: "Sol (G2)", freq: 196.00, key: "e" },
      { id: "E3", label: "Mi (E2)",  freq: 164.81, key: "z" },
      { id: "C3", label: "Do grave", freq: 130.81, key: "a" }
    ]
  },
  keys: {
    name: "Piano Électrique",
    type: "keys",
    color: "#a855f7",
    params: { volume: 0.75, waveform: "triangle", cutoff: 5000, release: 0.45, octave: 0 },
    rows: [
      { id: "C5", label: "Do 5 (C5)",  freq: 523.25, key: "u" },
      { id: "A4", label: "La 4 (A4)",  freq: 440.00, key: "y" },
      { id: "G4", label: "Sol 4 (G4)", freq: 392.00, key: "t" },
      { id: "E4", label: "Mi 4 (E4)",  freq: 329.63, key: "r" },
      { id: "D4", label: "Ré 4 (D4)",  freq: 293.66, key: "e" },
      { id: "C4", label: "Do 4 (C4)",  freq: 261.63, key: "z" },
      { id: "A3", label: "La 3 (A3)",  freq: 220.00, key: "a" }
    ]
  }
};

let project = {
  bpm: 120,
  length: 16,
  instruments: []
};

let selectedInstrumentId = null;
let isPlaying = false;
let currentStep = 0;
let timerId = null;
let dragSource = null;

function createInstrumentInstance(templateKey, prefillDemo = false) {
  const tpl = INSTRUMENT_TEMPLATES[templateKey];
  const countSameType = project.instruments.filter((i) => i.type === tpl.type).length + 1;
  const inst = {
    id: `inst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: countSameType > 1 ? `${tpl.name} #${countSameType}` : tpl.name,
    type: tpl.type,
    color: tpl.color,
    params: { ...tpl.params },
    rows: tpl.rows.map((r) => ({
      ...r,
      steps: Array(project.length).fill(0)
    }))
  };

  if (prefillDemo && templateKey === "drums") {
    inst.rows[0].steps = [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0].slice(0, project.length);
    inst.rows[1].steps = [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0].slice(0, project.length);
    inst.rows[2].steps = [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0].slice(0, project.length);
  }
  if (prefillDemo && templateKey === "synth") {
    inst.rows[5].steps = [1,0,0,0, 0,0,1,0, 0,0,0,0, 0,0,0,0].slice(0, project.length);
    inst.rows[3].steps = [0,0,1,0, 0,0,0,0, 1,0,0,0, 0,0,0,0].slice(0, project.length);
    inst.rows[2].steps = [0,0,0,0, 1,0,0,0, 0,0,1,0, 0,0,0,0].slice(0, project.length);
  }

  return inst;
}

// =========================================================
// 3. GESTION DES ONGLETS
// =========================================================
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));

    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

// =========================================================
// 4. RENDU DE L'INSPECTEUR & DU CLAVIER EN DIRECT
// =========================================================
function getSelectedInstrument() {
  return project.instruments.find((i) => i.id === selectedInstrumentId) || project.instruments[0] || null;
}

function selectInstrument(instId) {
  selectedInstrumentId = instId;
  renderTracks();
  renderInspector();
  renderLiveKeyboard();
}

function renderInspector() {
  const inst = getSelectedInstrument();
  const nameEl = document.getElementById("selected-inst-name");
  const typeEl = document.getElementById("selected-inst-type");
  const controlsEl = document.getElementById("inspector-controls");

  if (!inst) {
    nameEl.textContent = "Aucun instrument";
    typeEl.textContent = "Ajoutez un instrument";
    controlsEl.style.opacity = "0.4";
    return;
  }

  controlsEl.style.opacity = "1";
  nameEl.textContent = inst.name;
  typeEl.textContent = inst.type === "drums" ? "Percussions" : "Instrument Mélodique";

  document.getElementById("param-volume").value = inst.params.volume;
  document.getElementById("val-volume").textContent = `${Math.round(inst.params.volume * 100)}%`;

  document.getElementById("param-waveform").value = inst.params.waveform;
  document.getElementById("param-cutoff").value = inst.params.cutoff;
  document.getElementById("val-cutoff").textContent = `${inst.params.cutoff} Hz`;

  document.getElementById("param-release").value = inst.params.release;
  document.getElementById("val-release").textContent = `${inst.params.release} s`;

  document.getElementById("param-octave").value = inst.params.octave;

  // Masquer forme d'onde et octave pour la batterie
  const isMelodic = inst.type !== "drums";
  document.getElementById("wrap-waveform").style.display = isMelodic ? "block" : "none";
  document.getElementById("wrap-octave").style.display = isMelodic ? "block" : "none";
}

// Écouteurs des paramètres de l'inspecteur
document.getElementById("param-volume").addEventListener("input", (e) => {
  const inst = getSelectedInstrument();
  if (!inst) return;
  inst.params.volume = Number(e.target.value);
  document.getElementById("val-volume").textContent = `${Math.round(inst.params.volume * 100)}%`;
});

document.getElementById("param-waveform").addEventListener("change", (e) => {
  const inst = getSelectedInstrument();
  if (inst) inst.params.waveform = e.target.value;
});

document.getElementById("param-cutoff").addEventListener("input", (e) => {
  const inst = getSelectedInstrument();
  if (!inst) return;
  inst.params.cutoff = Number(e.target.value);
  document.getElementById("val-cutoff").textContent = `${inst.params.cutoff} Hz`;
});

document.getElementById("param-release").addEventListener("input", (e) => {
  const inst = getSelectedInstrument();
  if (!inst) return;
  inst.params.release = Number(e.target.value);
  document.getElementById("val-release").textContent = `${inst.params.release} s`;
});

document.getElementById("param-octave").addEventListener("change", (e) => {
  const inst = getSelectedInstrument();
  if (inst) inst.params.octave = Number(e.target.value);
});

// Clavier visuel interactif en bas de l'onglet Création
function renderLiveKeyboard() {
  const inst = getSelectedInstrument();
  const kbContainer = document.getElementById("live-keyboard");
  const kbLabel = document.getElementById("kb-inst-label");
  kbContainer.innerHTML = "";

  if (!inst) {
    kbLabel.textContent = "Aucun instrument sélectionné";
    return;
  }

  kbLabel.textContent = inst.name;

  // Afficher les touches de la plus grave/première à la plus aiguë
  const orderedRows = inst.type === "drums" ? inst.rows : [...inst.rows].reverse();

  orderedRows.forEach((row) => {
    const keyBtn = document.createElement("button");
    keyBtn.type = "button";
    keyBtn.className = "kb-key";
    keyBtn.dataset.key = row.key;
    keyBtn.innerHTML = `
      <span class="kb-shortcut">${row.key.toUpperCase()}</span>
      <span class="kb-note-name">${row.label}</span>
    `;

    keyBtn.addEventListener("mousedown", () => {
      engine.triggerRow(inst, row);
      flashKeyVisual(row.key);
    });

    kbContainer.appendChild(keyBtn);
  });
}

function flashKeyVisual(keyChar) {
  document.querySelectorAll(`[data-key="${keyChar}"]`).forEach((el) => {
    el.classList.add("pressed");
    setTimeout(() => el.classList.remove("pressed"), 160);
  });
}

// Jouer en direct avec le clavier d'ordinateur (AZERTY)
window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)) return;

  const inst = getSelectedInstrument();
  if (!inst) return;

  const pressedChar = e.key.toLowerCase();
  const matchingRow = inst.rows.find((r) => r.key === pressedChar);
  if (matchingRow) {
    engine.triggerRow(inst, matchingRow);
    flashKeyVisual(pressedChar);
  }
});

// =========================================================
// 5. RENDU DES PISTES MULTI-LIGNES & DÉPLACEMENT (DRAG & DROP)
// =========================================================
function renderTracks() {
  const container = document.getElementById("tracks-container");
  container.innerHTML = "";

  project.instruments.forEach((inst) => {
    const block = document.createElement("article");
    block.className = "instrument-block" + (inst.id === selectedInstrumentId ? " selected" : "");

    // En-tête de l'instrument + outils de déplacement
    const header = document.createElement("div");
    header.className = "instrument-block-header";
    header.innerHTML = `
      <div class="inst-title-area">
        <span class="inst-color-dot" style="background:${inst.color}"></span>
        <strong>${inst.name}</strong>
        <span class="badge">${inst.rows.length} lignes</span>
      </div>
      <div class="inst-move-tools">
        <button type="button" class="btn btn-outline btn-sm" data-action="shift-left" title="Décaler toutes les notes d'un pas vers la gauche">⬅ Décaler</button>
        <button type="button" class="btn btn-outline btn-sm" data-action="shift-right" title="Décaler toutes les notes d'un pas vers la droite">➡ Décaler</button>
        <button type="button" class="btn btn-outline btn-sm" data-action="duplicate" title="Répéter le motif sur la longueur du morceau">📋 Dupliquer</button>
        <button type="button" class="btn btn-danger btn-sm" data-action="delete" title="Supprimer cet instrument">✖</button>
      </div>
    `;

    header.addEventListener("click", (e) => {
      const actionBtn = e.target.closest("[data-action]");
      if (actionBtn) {
        e.stopPropagation();
        const action = actionBtn.dataset.action;
        if (action === "shift-left") shiftInstrumentSteps(inst.id, -1);
        if (action === "shift-right") shiftInstrumentSteps(inst.id, 1);
        if (action === "duplicate") duplicateInstrumentPattern(inst.id);
        if (action === "delete") removeInstrument(inst.id);
        return;
      }
      selectInstrument(inst.id);
    });

    block.appendChild(header);

    // Grille défilable horizontalement
    const scrollWrap = document.createElement("div");
    scrollWrap.className = "grid-scroll-wrapper";

    // Ligne des numéros de pas
    const stepNumbersRow = document.createElement("div");
    stepNumbersRow.className = "step-numbers-row";
    const spacer = document.createElement("div");
    spacer.className = "row-header-spacer";
    stepNumbersRow.appendChild(spacer);

    for (let s = 0; s < project.length; s++) {
      const numEl = document.createElement("span");
      numEl.className = "step-num" + (s % 4 === 0 ? " beat-start" : "");
      numEl.textContent = s + 1;
      stepNumbersRow.appendChild(numEl);
    }
    scrollWrap.appendChild(stepNumbersRow);

    // Lignes d'éléments ou de notes de l'instrument
    inst.rows.forEach((row, rowIdx) => {
      const rowDiv = document.createElement("div");
      rowDiv.className = "note-row";

      const labelCell = document.createElement("div");
      labelCell.className = "note-label-cell";
      labelCell.innerHTML = `
        <span class="key-badge" data-key="${row.key}" title="Touche clavier ${row.key.toUpperCase()}">${row.key.toUpperCase()}</span>
        <span>${row.label}</span>
      `;
      labelCell.style.cursor = "pointer";
      labelCell.addEventListener("click", () => {
        selectInstrument(inst.id);
        engine.triggerRow(inst, row);
        flashKeyVisual(row.key);
      });
      rowDiv.appendChild(labelCell);

      for (let stepIdx = 0; stepIdx < project.length; stepIdx++) {
        const pad = document.createElement("button");
        pad.type = "button";
        pad.className = "pad" + (stepIdx % 4 === 0 ? " beat-start" : "");
        pad.dataset.step = stepIdx;
        pad.style.setProperty("--pad-color", inst.color);

        const isActive = row.steps[stepIdx] === 1;
        if (isActive) {
          pad.classList.add("active");
          pad.draggable = true; // Permet de déplacer la note par glisser-déposer
        }

        // Clic pour activer/désactiver
        pad.addEventListener("click", () => {
          selectInstrument(inst.id);
          row.steps[stepIdx] = row.steps[stepIdx] === 1 ? 0 : 1;
          if (row.steps[stepIdx] === 1) {
            engine.triggerRow(inst, row);
          }
          renderTracks();
        });

        // Drag & Drop HTML5 pour déplacer une note dans le morceau
        pad.addEventListener("dragstart", (e) => {
          dragSource = { instId: inst.id, rowIdx, stepIdx };
          e.dataTransfer.effectAllowed = "move";
        });

        pad.addEventListener("dragover", (e) => {
          if (dragSource && dragSource.instId === inst.id) {
            e.preventDefault();
            pad.classList.add("drag-over");
          }
        });

        pad.addEventListener("dragleave", () => {
          pad.classList.remove("drag-over");
        });

        pad.addEventListener("drop", (e) => {
          e.preventDefault();
          pad.classList.remove("drag-over");
          if (!dragSource || dragSource.instId !== inst.id) return;

          inst.rows[dragSource.rowIdx].steps[dragSource.stepIdx] = 0;
          inst.rows[rowIdx].steps[stepIdx] = 1;
          dragSource = null;

          engine.triggerRow(inst, row);
          renderTracks();
        });

        rowDiv.appendChild(pad);
      }

      scrollWrap.appendChild(rowDiv);
    });

    block.appendChild(scrollWrap);
    container.appendChild(block);
  });
}

// Fonctions de déplacement global d'un instrument
function shiftInstrumentSteps(instId, direction) {
  const inst = project.instruments.find((i) => i.id === instId);
  if (!inst) return;

  inst.rows.forEach((row) => {
    if (direction === 1) {
      const last = row.steps.pop();
      row.steps.unshift(last);
    } else {
      const first = row.steps.shift();
      row.steps.push(first);
    }
  });
  renderTracks();
}

function duplicateInstrumentPattern(instId) {
  const inst = project.instruments.find((i) => i.id === instId);
  if (!inst) return;

  const half = Math.floor(project.length / 2);
  if (half < 2) return;

  inst.rows.forEach((row) => {
    for (let i = 0; i < half; i++) {
      if (i + half < project.length) {
        row.steps[i + half] = row.steps[i];
      }
    }
  });
  renderTracks();
}

function removeInstrument(instId) {
  if (project.instruments.length <= 1) {
    alert("Gardez au moins un instrument dans le studio.");
    return;
  }
  project.instruments = project.instruments.filter((i) => i.id !== instId);
  if (selectedInstrumentId === instId) {
    selectedInstrumentId = project.instruments[0].id;
  }
  renderTracks();
  renderInspector();
  renderLiveKeyboard();
}

// =========================================================
// 6. CONTRÔLES DE LONGUEUR, BPM & LECTURE
// =========================================================
function updateSongLength(newLength) {
  const clamped = Math.max(4, Math.min(128, Number(newLength) || 16));
  project.length = clamped;

  document.getElementById("song-length").value = clamped;
  document.querySelectorAll(".btn-chip").forEach((chip) => {
    chip.classList.toggle("active", Number(chip.dataset.len) === clamped);
  });

  project.instruments.forEach((inst) => {
    inst.rows.forEach((row) => {
      if (row.steps.length < clamped) {
        row.steps = row.steps.concat(Array(clamped - row.steps.length).fill(0));
      } else {
        row.steps = row.steps.slice(0, clamped);
      }
    });
  });

  if (currentStep >= clamped) currentStep = 0;
  renderTracks();
}

document.getElementById("song-length").addEventListener("change", (e) => {
  updateSongLength(e.target.value);
});

document.querySelectorAll(".btn-chip").forEach((chip) => {
  chip.addEventListener("click", () => updateSongLength(chip.dataset.len));
});

// Ajout d'instruments
document.querySelectorAll("[data-add-inst]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const newInst = createInstrumentInstance(btn.dataset.addInst, false);
    project.instruments.push(newInst);
    selectInstrument(newInst.id);
  });
});

// Contrôle BPM synchronisé
function updateBpm(val) {
  const bpm = Math.max(60, Math.min(200, Number(val) || 120));
  project.bpm = bpm;
  document.getElementById("bpm-slider").value = bpm;
  document.getElementById("bpm-input").value = bpm;

  if (isPlaying) {
    stopPlayback();
    startPlayback();
  }
}

document.getElementById("bpm-slider").addEventListener("input", (e) => updateBpm(e.target.value));
document.getElementById("bpm-input").addEventListener("change", (e) => updateBpm(e.target.value));

// Boucle de lecture
function playStep() {
  document.querySelectorAll(".pad").forEach((pad) => {
    pad.classList.toggle("step-current", Number(pad.dataset.step) === currentStep);
  });

  project.instruments.forEach((inst) => {
    inst.rows.forEach((row) => {
      if (row.steps[currentStep] === 1) {
        engine.triggerRow(inst, row);
      }
    });
  });

  currentStep = (currentStep + 1) % project.length;
}

function startPlayback() {
  if (isPlaying) return;
  engine.init();
  isPlaying = true;
  currentStep = 0;

  const stepMs = (60 / project.bpm / 4) * 1000; // Double-croches (16 pas = 1 mesure 4/4)
  playStep();
  timerId = setInterval(playStep, stepMs);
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
  project.instruments.forEach((inst) => {
    inst.rows.forEach((row) => row.steps.fill(0));
  });
  renderTracks();
});

// =========================================================
// 7. PUBLICATION & ONGLET MORCEAUX PUBLIÉS
// =========================================================
const STORAGE_KEY = "soundforge_v2_tracks";

function getPublishedTracks() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved ? JSON.parse(saved) : [];
}

function renderGallery() {
  const tracks = getPublishedTracks();
  document.getElementById("track-count").textContent = `${tracks.length} morceau${tracks.length > 1 ? "x" : ""}`;
  document.getElementById("tab-badge-count").textContent = tracks.length;

  const listEl = document.getElementById("gallery-list");
  listEl.innerHTML = "";

  if (tracks.length === 0) {
    listEl.innerHTML = `<p class="hint">Aucun morceau publié pour le moment. Créez le vôtre dans l'onglet Création !</p>`;
    return;
  }

  tracks.forEach((song) => {
    const card = document.createElement("article");
    card.className = "track-card";
    card.innerHTML = `
      <div>
        <h4>${song.title}</h4>
        <div class="track-meta">Par <strong>${song.author}</strong> • ${song.bpm} BPM • ${song.length} pas • ${song.instruments.length} instrument(s)</div>
      </div>
      <button type="button" class="btn btn-primary">🎛️ Ouvrir et écouter</button>
    `;

    card.querySelector("button").addEventListener("click", () => {
      stopPlayback();
      project = JSON.parse(JSON.stringify(song));
      selectedInstrumentId = project.instruments[0]?.id || null;
      document.getElementById("bpm-slider").value = project.bpm;
      document.getElementById("bpm-input").value = project.bpm;
      document.getElementById("song-length").value = project.length;

      // Basculer sur l'onglet Création et lancer la lecture
      document.querySelector('[data-tab="tab-creation"]').click();
      renderTracks();
      renderInspector();
      renderLiveKeyboard();
      startPlayback();
    });

    listEl.appendChild(card);
  });
}

document.getElementById("publish-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const title = document.getElementById("track-title").value.trim();
  const author = document.getElementById("track-author").value.trim();

  const tracks = getPublishedTracks();
  tracks.unshift({
    id: `song_${Date.now()}`,
    title,
    author,
    bpm: project.bpm,
    length: project.length,
    instruments: JSON.parse(JSON.stringify(project.instruments))
  });

  localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks));
  document.getElementById("track-title").value = "";
  renderGallery();

  // Basculer automatiquement sur l'onglet Morceaux publiés pour voir la publication
  document.querySelector('[data-tab="tab-published"]').click();
});

// =========================================================
// 8. INITIALISATION AU DÉMARRAGE
// =========================================================
const initialDrums = createInstrumentInstance("drums", true);
const initialSynth = createInstrumentInstance("synth", true);
project.instruments.push(initialDrums, initialSynth);
selectedInstrumentId = initialDrums.id;

renderTracks();
renderInspector();
renderLiveKeyboard();
renderGallery();