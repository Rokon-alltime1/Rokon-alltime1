(() => {
  const audio = document.getElementById("audioPlayer");
  const playPauseBtn = document.getElementById("playPauseBtn");
  const playIcon = document.getElementById("playIcon");
  const pauseIcon = document.getElementById("pauseIcon");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const rewindBtn = document.getElementById("rewindBtn");
  const forwardBtn = document.getElementById("forwardBtn");
  const shuffleBtn = document.getElementById("shuffleBtn");
  const repeatBtn = document.getElementById("repeatBtn");
  const repeatOneBadge = document.getElementById("repeatOneBadge");
  const seekBar = document.getElementById("seekBar");
  const currentTimeEl = document.getElementById("currentTime");
  const totalDurationEl = document.getElementById("totalDuration");
  const volumeBar = document.getElementById("volumeBar");
  const volPercentEl = document.getElementById("volPercent");
  const muteBtn = document.getElementById("muteBtn");
  const volHighIcon = document.getElementById("volHighIcon");
  const volMuteIcon = document.getElementById("volMuteIcon");
  const trackTitleEl = document.getElementById("trackTitle");
  const trackArtistEl = document.getElementById("trackArtist");
  const statusTextEl = document.getElementById("statusText");
  const vinylLabel = document.getElementById("vinylLabel");
  const playlistList = document.getElementById("playlistList");
  const trackCountEl = document.getElementById("trackCount");
  const searchInput = document.getElementById("searchInput");
  const fileInput = document.getElementById("fileInput");
  const dropZone = document.getElementById("dropZone");
  const urlForm = document.getElementById("urlForm");
  const urlInput = document.getElementById("urlInput");
  const speedBtns = document.querySelectorAll(".speed-btn");
  const canvas = document.getElementById("visualizerCanvas");
  const ctx = canvas.getContext("2d");

  let tracks = [
    {
      id: "demo-1",
      title: "Midnight Horizon",
      artist: "PulseWave Synth · Demo Track",
      src: "./tracks/midnight-horizon.wav",
      duration: 20,
      accent: "linear-gradient(135deg, #38bdf8, #818cf8)",
      removable: false
    },
    {
      id: "demo-2",
      title: "Neon Drift",
      artist: "Chill Electronic · Demo Track",
      src: "./tracks/neon-drift.wav",
      duration: 20,
      accent: "linear-gradient(135deg, #818cf8, #f472b6)",
      removable: false
    },
    {
      id: "demo-3",
      title: "Emerald Dawn",
      artist: "Lo-Fi Pad · Demo Track",
      src: "./tracks/emerald-dawn.wav",
      duration: 20,
      accent: "linear-gradient(135deg, #34d399, #38bdf8)",
      removable: false
    }
  ];

  let currentIndex = 0;
  let isPlaying = false;
  let isShuffle = false;
  let repeatMode = "off"; // "off" | "all" | "one"
  let searchQuery = "";
  let lastVolume = 0.85;

  // Web Audio API Visualizer setup
  let audioCtx = null;
  let analyser = null;
  let dataArray = null;
  let sourceConnected = false;

  function initAudioContext() {
    if (sourceConnected) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioCtx = new AudioContextClass();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      const source = audioCtx.createMediaElementSource(audio);
      source.connect(analyser);
      analyser.connect(audioCtx.destination);
      dataArray = new Uint8Array(analyser.frequencyBinCount);
      sourceConnected = true;
    } catch {
      // Fallback visualizer runs cleanly if browser restricts MediaElementSource
    }
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  function updatePlayUI(playing) {
    isPlaying = playing;
    document.body.classList.toggle("is-playing", playing);
    playIcon.hidden = playing;
    pauseIcon.hidden = !playing;
    statusTextEl.textContent = playing ? "NOW PLAYING" : "PAUSED";
  }

  function loadTrack(index, autoplay = false) {
    if (tracks.length === 0) return;
    currentIndex = (index + tracks.length) % tracks.length;
    const track = tracks[currentIndex];
    audio.src = track.src;
    trackTitleEl.textContent = track.title;
    trackArtistEl.textContent = track.artist;
    vinylLabel.style.background = track.accent;
    seekBar.value = 0;
    currentTimeEl.textContent = "0:00";
    totalDurationEl.textContent = track.duration ? formatTime(track.duration) : "0:00";
    renderPlaylist();

    if (autoplay) {
      playCurrent();
    } else {
      updatePlayUI(false);
      statusTextEl.textContent = "READY TO PLAY";
    }
  }

  async function playCurrent() {
    if (tracks.length === 0) return;
    initAudioContext();
    if (audioCtx && audioCtx.state === "suspended") {
      try { await audioCtx.resume(); } catch {}
    }
    try {
      await audio.play();
      updatePlayUI(true);
    } catch {
      updatePlayUI(false);
    }
  }

  function togglePlay() {
    if (tracks.length === 0) return;
    if (audio.paused) {
      playCurrent();
    } else {
      audio.pause();
      updatePlayUI(false);
    }
  }

  function playNext() {
    if (tracks.length === 0) return;
    if (isShuffle && tracks.length > 1) {
      let nextIdx;
      do {
        nextIdx = Math.floor(Math.random() * tracks.length);
      } while (nextIdx === currentIndex);
      loadTrack(nextIdx, true);
    } else {
      loadTrack(currentIndex + 1, true);
    }
  }

  function playPrev() {
    if (tracks.length === 0) return;
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    loadTrack(currentIndex - 1, true);
  }

  function renderPlaylist() {
    const query = searchQuery.trim().toLowerCase();
    const filtered = tracks
      .map((t, idx) => ({ ...t, idx }))
      .filter((t) => t.title.toLowerCase().includes(query) || t.artist.toLowerCase().includes(query));

    trackCountEl.textContent = `${tracks.length} ${tracks.length === 1 ? "track" : "tracks"}`;

    if (filtered.length === 0) {
      playlistList.innerHTML = `<li class="empty-state">No tracks match your filter. Drop MP3 files above to add music!</li>`;
      return;
    }

    playlistList.innerHTML = "";
    filtered.forEach((track) => {
      const li = document.createElement("li");
      li.className = `playlist-item${track.idx === currentIndex ? " active" : ""}`;
      li.innerHTML = `
        <div class="track-left">
          <div class="track-index">${track.idx === currentIndex && isPlaying ? "▶" : track.idx + 1}</div>
          <div class="track-info">
            <div class="track-name">${escapeHtml(track.title)}</div>
            <div class="track-sub">${escapeHtml(track.artist)}</div>
          </div>
        </div>
        <div class="track-right">
          <span class="track-dur">${track.duration ? formatTime(track.duration) : "--:--"}</span>
          ${track.removable ? `<button class="remove-track-btn" type="button" title="Remove track" aria-label="Remove track">✕</button>` : ""}
        </div>
      `;

      li.addEventListener("click", (e) => {
        if (e.target.closest(".remove-track-btn")) {
          e.stopPropagation();
          removeTrack(track.idx);
          return;
        }
        loadTrack(track.idx, true);
      });

      playlistList.appendChild(li);
    });
  }

  function removeTrack(idx) {
    const removed = tracks[idx];
    if (removed && removed.src.startsWith("blob:")) {
      URL.revokeObjectURL(removed.src);
    }
    tracks.splice(idx, 1);
    if (tracks.length === 0) {
      audio.pause();
      audio.src = "";
      trackTitleEl.textContent = "No Track Loaded";
      trackArtistEl.textContent = "Drop MP3 files to begin";
      updatePlayUI(false);
      renderPlaylist();
      return;
    }
    if (idx === currentIndex) {
      loadTrack(Math.min(idx, tracks.length - 1), isPlaying);
    } else if (idx < currentIndex) {
      currentIndex -= 1;
      renderPlaylist();
    } else {
      renderPlaylist();
    }
  }

  function addFiles(fileList) {
    const validFiles = Array.from(fileList).filter(
      (f) => f.type.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(f.name)
    );
    if (validFiles.length === 0) return;

    const accents = [
      "linear-gradient(135deg, #38bdf8, #34d399)",
      "linear-gradient(135deg, #f472b6, #818cf8)",
      "linear-gradient(135deg, #facc15, #fb923c)",
      "linear-gradient(135deg, #22d3ee, #818cf8)"
    ];

    const startNewIdx = tracks.length;
    validFiles.forEach((file, i) => {
      const url = URL.createObjectURL(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, "");
      const trackObj = {
        id: `local-${Date.now()}-${i}`,
        title: cleanName,
        artist: "Local Audio File",
        src: url,
        duration: 0,
        accent: accents[(tracks.length + i) % accents.length],
        removable: true
      };
      tracks.push(trackObj);

      // Probe duration silently
      const probe = new Audio();
      probe.src = url;
      probe.addEventListener("loadedmetadata", () => {
        trackObj.duration = probe.duration;
        renderPlaylist();
      });
    });

    loadTrack(startNewIdx, true);
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[ch]);
  }

  // Event Listeners
  playPauseBtn.addEventListener("click", togglePlay);
  nextBtn.addEventListener("click", playNext);
  prevBtn.addEventListener("click", playPrev);
  rewindBtn.addEventListener("click", () => {
    audio.currentTime = Math.max(0, audio.currentTime - 5);
  });
  forwardBtn.addEventListener("click", () => {
    if (audio.duration) audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
  });

  shuffleBtn.addEventListener("click", () => {
    isShuffle = !isShuffle;
    shuffleBtn.classList.toggle("active", isShuffle);
    shuffleBtn.setAttribute("aria-pressed", String(isShuffle));
  });

  repeatBtn.addEventListener("click", () => {
    const order = ["off", "all", "one"];
    repeatMode = order[(order.indexOf(repeatMode) + 1) % order.length];
    repeatBtn.classList.toggle("active", repeatMode !== "off");
    repeatOneBadge.hidden = repeatMode !== "one";
    repeatBtn.title = `Repeat Mode: ${repeatMode.toUpperCase()}`;
  });

  audio.addEventListener("loadedmetadata", () => {
    totalDurationEl.textContent = formatTime(audio.duration);
    if (tracks[currentIndex]) {
      tracks[currentIndex].duration = audio.duration;
      renderPlaylist();
    }
  });

  audio.addEventListener("timeupdate", () => {
    if (!audio.duration) return;
    const pct = (audio.currentTime / audio.duration) * 100;
    seekBar.value = pct;
    currentTimeEl.textContent = formatTime(audio.currentTime);
  });

  audio.addEventListener("ended", () => {
    if (repeatMode === "one") {
      audio.currentTime = 0;
      playCurrent();
    } else if (repeatMode === "all" || currentIndex < tracks.length - 1 || isShuffle) {
      playNext();
    } else {
      updatePlayUI(false);
    }
  });

  seekBar.addEventListener("input", () => {
    if (!audio.duration) return;
    audio.currentTime = (Number(seekBar.value) / 100) * audio.duration;
  });

  function syncVolumeUI(val) {
    const pct = Math.round(val * 100);
    volPercentEl.textContent = `${pct}%`;
    const muted = val === 0;
    volHighIcon.hidden = muted;
    volMuteIcon.hidden = !muted;
  }

  audio.volume = 0.85;
  volumeBar.addEventListener("input", () => {
    const val = Number(volumeBar.value);
    audio.volume = val;
    if (val > 0) lastVolume = val;
    syncVolumeUI(val);
  });

  muteBtn.addEventListener("click", () => {
    if (audio.volume > 0) {
      lastVolume = audio.volume;
      audio.volume = 0;
      volumeBar.value = 0;
    } else {
      audio.volume = lastVolume || 0.85;
      volumeBar.value = audio.volume;
    }
    syncVolumeUI(audio.volume);
  });

  speedBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      speedBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      audio.playbackRate = Number(btn.dataset.speed);
    });
  });

  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    renderPlaylist();
  });

  fileInput.addEventListener("change", (e) => {
    if (e.target.files.length) addFiles(e.target.files);
    fileInput.value = "";
  });

  dropZone.addEventListener("click", () => fileInput.click());
  dropZone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput.click();
    }
  });

  ["dragenter", "dragover"].forEach((evt) => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.add("drag-over");
    });
  });

  ["dragleave", "drop"].forEach((evt) => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.remove("drag-over");
    });
  });

  dropZone.addEventListener("drop", (e) => {
    if (e.dataTransfer && e.dataTransfer.files.length) {
      addFiles(e.dataTransfer.files);
    }
  });

  urlForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const raw = urlInput.value.trim();
    if (!raw) return;
    const filename = raw.split("/").pop().split("?")[0] || "Remote Audio";
    tracks.push({
      id: `url-${Date.now()}`,
      title: decodeURIComponent(filename.replace(/\.[^/.]+$/, "")) || "Remote Stream",
      artist: "Audio URL",
      src: raw,
      duration: 0,
      accent: "linear-gradient(135deg, #38bdf8, #f472b6)",
      removable: true
    });
    urlInput.value = "";
    loadTrack(tracks.length - 1, true);
  });

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if (["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
    if (e.code === "Space") {
      e.preventDefault();
      togglePlay();
    } else if (e.code === "ArrowRight") {
      if (audio.duration) audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
    } else if (e.code === "ArrowLeft") {
      audio.currentTime = Math.max(0, audio.currentTime - 5);
    } else if (e.key.toLowerCase() === "n") {
      playNext();
    } else if (e.key.toLowerCase() === "p") {
      playPrev();
    }
  });

  // Smooth Canvas Spectrum Visualizer Loop
  let phase = 0;
  function drawVisualizer() {
    requestAnimationFrame(drawVisualizer);
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const bars = 42;
    const gap = 4;
    const barW = (w - gap * (bars - 1)) / bars;

    if (analyser && isPlaying) {
      analyser.getByteFrequencyData(dataArray);
    }

    phase += isPlaying ? 0.09 : 0.025;

    for (let i = 0; i < bars; i++) {
      let norm;
      if (analyser && isPlaying && dataArray) {
        const val = dataArray[i % dataArray.length];
        norm = Math.max(0.08, val / 255);
      } else if (isPlaying) {
        norm = 0.25 + 0.55 * Math.abs(Math.sin(phase + i * 0.32));
      } else {
        norm = 0.08 + 0.06 * Math.sin(phase + i * 0.28);
      }

      const barH = Math.max(6, norm * (h - 8));
      const x = i * (barW + gap);
      const y = h - barH;

      const grad = ctx.createLinearGradient(0, y, 0, h);
      grad.addColorStop(0, "#38bdf8");
      grad.addColorStop(0.55, "#818cf8");
      grad.addColorStop(1, "#34d399");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x, y, barW, barH, 3);
      ctx.fill();
    }
  }

  loadTrack(0, false);
  drawVisualizer();
})();
