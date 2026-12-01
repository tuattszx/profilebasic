// Danh sách bài hát
const playlist = [
    {
        title: "That Girl x Boyfriend",
        artist: "Olly Murs x Justin Bieber",
        cover: "assets/thatgirlxboyfriend.jpeg",
        src: "assets/thatgirlxboyfriend.mp3"
    },
    {
        title: "Tìm Em",
        artist: "Hngle",
        cover: "assets/timem.jpeg",
        src: "assets/timem.mp3"
    },
    {
        title: "24 Wn",
        artist: "W/n",
        cover: "assets/24wn.jpg",
        src: "assets/24wn.mp3"
    },
    {
        title: "Biển Đảo Và Em",
        artist: "海屿你",
        cover: "assets/biendaovaem.jpg",
        src: "assets/biendaovaem.mp3"
    },
    {
        title: "Buông Bỏ Sự Phụ Thuộc Nơi Anh",
        artist: "王艳薇",
        cover: "assets/buongbosuphuthuocnoianh.jpeg",
        src: "assets/buongbosuphuthuocnoianh.mp3"
    },
    {
        title: "Trang Giấy Cuối Cùng",
        artist: "詹宇豪",
        cover: "assets/tranggiaycuoicung.jpg",
        src: "assets/tranggiaycuoicung.mp3"
    },
];

const bgVideo = document.getElementById("bg-video");
const audio = document.getElementById("bg-audio");

const albumArt = document.getElementById("album-art");
const trackTitle = document.getElementById("track-title");
const trackArtist = document.getElementById("track-artist");

const playPauseBtn = document.getElementById("play-pause-btn");
const playIcon = document.getElementById("play-icon");
const pauseIcon = document.getElementById("pause-icon");
const prevBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");

const currentTimeEl = document.getElementById("current-time");
const durationTimeEl = document.getElementById("duration-time");
const progressContainer = document.getElementById("progress-container");
const progressFill = document.getElementById("progress-fill");
const progressThumb = document.getElementById("progress-thumb");

const volumeBtn = document.getElementById("volume-btn");
const volumeSlider = document.getElementById("volume-slider");

const playlistToggleBtn = document.getElementById("playlist-toggle-btn");
const playlistPopover = document.getElementById("playlist-popover");
const playlistList = document.getElementById("playlist-list");
const playlistCount = document.getElementById("playlist-count");

let currentTrackIndex = 0;
let isDragging = false;

bgVideo.playbackRate = 0.75;

function formatTime(seconds) {
  if (isNaN(seconds) || !isFinite(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

// ================= MINI PLAYLIST POPOVER =================
function renderPlaylist() {
  playlistCount.textContent = `${playlist.length} bài`;
  playlistList.innerHTML = "";

  playlist.forEach((track, idx) => {
    const li = document.createElement("li");
    li.className = `playlist-item${idx === currentTrackIndex ? " active" : ""}`;
    li.innerHTML = `
      <img src="${track.cover}" alt="${track.title}" />
      <div class="playlist-item-info">
        <div class="playlist-item-title">${track.title}</div>
        <div class="playlist-item-artist">${track.artist}</div>
      </div>
      ${idx === currentTrackIndex ? '<span class="playlist-playing-dot"></span>' : ""}
    `;
    li.addEventListener("click", () => {
      currentTrackIndex = idx;
      loadTrack(currentTrackIndex);
      playTrack();
      playlistPopover.classList.add("hidden");
      playlistToggleBtn.classList.remove("active");
    });
    playlistList.appendChild(li);
  });
}

playlistToggleBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  const willOpen = playlistPopover.classList.contains("hidden");
  playlistPopover.classList.toggle("hidden", !willOpen);
  playlistToggleBtn.classList.toggle("active", willOpen);
});

document.addEventListener("click", (e) => {
  if (!playlistPopover.contains(e.target) && !playlistToggleBtn.contains(e.target)) {
    playlistPopover.classList.add("hidden");
    playlistToggleBtn.classList.remove("active");
  }
});

// ================= HÀO QUANG PHẢN ỨNG THEO NHẠC (WEB AUDIO API) =================
let audioCtx = null;
let analyser = null;
let freqData = null;
let audioReactiveReady = false;

function initAudioReactive() {
  if (audioReactiveReady) {
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return;
  }

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    audioCtx = new AudioContextClass();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.82;

    const source = audioCtx.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(audioCtx.destination);

    freqData = new Uint8Array(analyser.frequencyBinCount);
    audioReactiveReady = true;

    const avatarWrapper = document.getElementById("avatar-wrapper");
    const equalizer = document.getElementById("music-equalizer");
    const eqBars = equalizer ? Array.from(equalizer.querySelectorAll("span")) : [];
    const sampleBins = [2, 5, 9, 14, 20];

    if (avatarWrapper) avatarWrapper.classList.add("is-reactive");
    if (equalizer) equalizer.classList.add("is-reactive");

    function updateBassAura() {
      if (!audio.paused && analyser && freqData) {
        analyser.getByteFrequencyData(freqData);
        let sum = 0;
        const bins = 6;
        for (let i = 0; i < bins; i++) sum += freqData[i];
        const norm = sum / (bins * 255); // 0 -> 1

        const scale = 1 + norm * 0.16;
        const glow = 0.4 + norm * 0.55;
        document.documentElement.style.setProperty("--bass-scale", scale.toFixed(3));
        document.documentElement.style.setProperty("--bass-glow", glow.toFixed(3));

        // Cập nhật chiều cao 5 cột sóng nhạc theo tần số âm thanh thật
        eqBars.forEach((bar, i) => {
          const val = freqData[sampleBins[i]] / 255;
          const barHeight = Math.max(4, Math.round(4 + val * 11));
          bar.style.height = `${barHeight}px`;
        });
      } else {
        document.documentElement.style.setProperty("--bass-scale", "1");
        document.documentElement.style.setProperty("--bass-glow", "0.45");

        // Hạ 5 cột sóng về mức nghỉ khi tạm dừng nhạc
        eqBars.forEach((bar) => {
          bar.style.height = "4px";
        });
      }
      requestAnimationFrame(updateBassAura);
    }

    requestAnimationFrame(updateBassAura);
  } catch (err) {
    // Nếu trình duyệt chặn Web Audio trên file cục bộ, sóng nhạc tự chạy bằng CSS animation
  }
}
function loadTrack(index) {
  const track = playlist[index];
  trackTitle.textContent = track.title;
  trackArtist.textContent = track.artist;
  albumArt.src = track.cover;
  audio.src = track.src;
  progressFill.style.width = "0%";
  progressThumb.style.left = "0%";
  currentTimeEl.textContent = "0:00";
  renderPlaylist();
}

function updatePlayState(isPlaying) {
  const equalizer = document.getElementById("music-equalizer");
  if (equalizer) {
    equalizer.classList.toggle("is-playing", isPlaying);
  }

  if (isPlaying) {
    playIcon.classList.add("hidden");
    pauseIcon.classList.remove("hidden");
  } else {
    playIcon.classList.remove("hidden");
    pauseIcon.classList.add("hidden");
  }
}
const unlockAudio = (e) => {
  if (e && e.target && e.target.closest("#play-pause-btn")) return;
  if (audio.paused) {
    playTrack();
  }
};

function playTrack() {
  initAudioReactive();
  audio.play()
    .then(() => {
      updatePlayState(true);
      document.removeEventListener("click", unlockAudio);
      document.removeEventListener("keydown", unlockAudio);
    })
    .catch(() => updatePlayState(false));
}

function pauseTrack() {
  audio.pause();
  updatePlayState(false);
}


playPauseBtn.addEventListener("click", () => {
  if (audio.paused) {
    playTrack();
  } else {
    pauseTrack();
  }
});

prevBtn.addEventListener("click", () => {
  currentTrackIndex = (currentTrackIndex - 1 + playlist.length) % playlist.length;
  loadTrack(currentTrackIndex);
  playTrack();
});

nextBtn.addEventListener("click", () => {
  currentTrackIndex = (currentTrackIndex + 1) % playlist.length;
  loadTrack(currentTrackIndex);
  playTrack();
});

audio.addEventListener("loadedmetadata", () => {
  durationTimeEl.textContent = formatTime(audio.duration);
});

audio.addEventListener("timeupdate", () => {
  if (isDragging || !audio.duration) return;
  const percent = (audio.currentTime / audio.duration) * 100;
  progressFill.style.width = `${percent}%`;
  progressThumb.style.left = `${percent}%`;
  currentTimeEl.textContent = formatTime(audio.currentTime);
});

audio.addEventListener("ended", () => {
  nextBtn.click();
});

function seekFromEvent(e) {
  const rect = progressContainer.getBoundingClientRect();
  const ratio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
  progressFill.style.width = `${ratio * 100}%`;
  progressThumb.style.left = `${ratio * 100}%`;
  if (audio.duration) {
    audio.currentTime = ratio * audio.duration;
    currentTimeEl.textContent = formatTime(audio.currentTime);
  }
}

progressContainer.addEventListener("mousedown", (e) => {
  isDragging = true;
  seekFromEvent(e);
});

window.addEventListener("mousemove", (e) => {
  if (isDragging) seekFromEvent(e);
});

window.addEventListener("mouseup", () => {
  isDragging = false;
});

audio.volume = parseFloat(volumeSlider.value);

volumeSlider.addEventListener("input", (e) => {
  audio.volume = parseFloat(e.target.value);
  audio.muted = audio.volume === 0;
});

volumeBtn.addEventListener("click", () => {
  audio.muted = !audio.muted;
  volumeSlider.value = audio.muted ? 0 : audio.volume || 0.7;
});

// Hiệu ứng ánh sáng Liquid Glass chạy theo con trỏ chuột & nghiêng nhẹ 3D
document.querySelectorAll(".liquid-glass").forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    card.style.setProperty("--mouse-x", `${x}px`);
    card.style.setProperty("--mouse-y", `${y}px`);

    if (card.hasAttribute("data-tilt")) {
      const rotateY = ((x / rect.width) - 0.5) * 5;
      const rotateX = (0.5 - (y / rect.height)) * 5;
      card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    }
  });

  card.addEventListener("mouseleave", () => {
    if (card.hasAttribute("data-tilt")) {
      card.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
    }
  });
});
// ================= SAO CHÉP NHANH GMAIL =================
function initGmailCopy() {
  const btn = document.getElementById("copy-gmail-btn");
  const label = document.getElementById("gmail-label");
  if (!btn || !label) return;

  const gmailAddress = btn.dataset.gmail || "emailcuaban@gmail.com";
  let resetTimer = null;

  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(gmailAddress);
    } catch (err) {
      const tempInput = document.createElement("input");
      tempInput.value = gmailAddress;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand("copy");
      document.body.removeChild(tempInput);
    }

    label.textContent = "Copied!";
    btn.classList.add("copied");
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      label.textContent = gmailAddress;
      btn.classList.remove("copied");
    }, 1800);
  });
}

// ================= BIO GÕ CHỮ LUÂN PHIÊN (TYPEWRITER) =================
function initTypewriterBio() {
  const el = document.getElementById("typewriter-text");
  if (!el) return;

  const phrases = [
    "30 năm Hà Đông, 30 năm Hà Tây, chớ khinh thiếu niên nghèo...",
    "love my family...",
    "coding in C++ & Python...",
    "just vibing with music...",
    "solving DSA on LeetCode...",
  ];

  let phraseIdx = 0;
  let charIdx = phrases[0].length;
  let isDeleting = true;

  function tick() {
    const current = phrases[phraseIdx];

    if (isDeleting) {
      charIdx--;
      el.textContent = current.slice(0, charIdx);
      if (charIdx === 0) {
        isDeleting = false;
        phraseIdx = (phraseIdx + 1) % phrases.length;
        setTimeout(tick, 350);
        return;
      }
      setTimeout(tick, 35);
    } else {
      charIdx++;
      el.textContent = current.slice(0, charIdx);
      if (charIdx === current.length) {
        isDeleting = true;
        setTimeout(tick, 2400);
        return;
      }
      setTimeout(tick, 65);
    }
  }

  setTimeout(tick, 2400);
}

// ================= BỘ ĐẾM LƯỢT XEM THẬT =================
async function updateRealViewCount() {
  const viewCountEl = document.getElementById("view-count");
  if (!viewCountEl) return;

  const namespace = "xwntwt-profile-site";
  const key = "visits";
  const alreadyCounted = sessionStorage.getItem("xwntwt_session_counted");
  const endpoint = alreadyCounted
    ? `https://api.counterapi.dev/v1/${namespace}/${key}`
    : `https://api.counterapi.dev/v1/${namespace}/${key}/up`;

  try {
    const res = await fetch(endpoint);
    if (!res.ok) throw new Error("Counter API error");
    const data = await res.json();
    if (typeof data.count === "number") {
      viewCountEl.textContent = data.count;
      sessionStorage.setItem("xwntwt_session_counted", "1");
      return;
    }
  } catch (err) {
    // Dự phòng bằng localStorage nếu offline
  }

  let localViews = parseInt(localStorage.getItem("profile_views") || "8", 10);
  if (!alreadyCounted) {
    localViews += 1;
    localStorage.setItem("profile_views", localViews);
    sessionStorage.setItem("xwntwt_session_counted", "1");
  }
  viewCountEl.textContent = localViews;
}

// ================= DẢI BĂNG TRƯỢT THẺ LIỀN MẠCH + VUỐT CHUỘT =================
function initContinuousCarousel() {
  const carousel = document.getElementById("cards-carousel");
  if (!carousel) return;

  const cards = Array.from(carousel.querySelectorAll(".sub-card"));
  if (cards.length <= 1) return;

  const MOVE_PX = 20;
  const DURATION_S = 0.5;
  const SPEED = MOVE_PX / DURATION_S;
  const GAP = 14;

  const track = document.createElement("div");
  track.className = "carousel-track";
  cards.forEach((card) => track.appendChild(card));
  carousel.appendChild(track);

  let offsetX = 0;
  let lastTime = performance.now();
  let isHovered = false;
  let isPointerDown = false;
  let lastClientX = 0;
  let totalDrag = 0;
  let hasDragged = false;

  function getStepWidth() {
    const firstCard = track.firstElementChild;
    return firstCard ? firstCard.offsetWidth + GAP : 0;
  }

  function normalizePosition() {
    const step = getStepWidth();
    if (!step) return;

    while (offsetX <= -step) {
      offsetX += step;
      track.appendChild(track.firstElementChild);
    }
    while (offsetX > 0) {
      track.insertBefore(track.lastElementChild, track.firstElementChild);
      offsetX -= step;
    }
  }

  function animate(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (!isHovered && !isPointerDown) {
      offsetX -= SPEED * dt;
      normalizePosition();
      track.style.transform = `translate3d(${offsetX}px, 0, 0)`;
    }

    requestAnimationFrame(animate);
  }

  carousel.addEventListener("dragstart", (e) => e.preventDefault());

  carousel.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    isPointerDown = true;
    lastClientX = e.clientX;
    totalDrag = 0;
    hasDragged = false;
    carousel.classList.add("is-dragging");
  });

  window.addEventListener("pointermove", (e) => {
    if (!isPointerDown) return;
    const dx = e.clientX - lastClientX;
    lastClientX = e.clientX;
    totalDrag += Math.abs(dx);

    if (totalDrag > 6) hasDragged = true;

    offsetX += dx;
    normalizePosition();
    track.style.transform = `translate3d(${offsetX}px, 0, 0)`;
  });

  function handlePointerEnd() {
    if (!isPointerDown) return;
    isPointerDown = false;
    carousel.classList.remove("is-dragging");
  }

  window.addEventListener("pointerup", handlePointerEnd);
  window.addEventListener("pointercancel", handlePointerEnd);

  carousel.addEventListener(
    "click",
    (e) => {
      if (hasDragged) {
        e.preventDefault();
        e.stopPropagation();
        hasDragged = false;
      }
    },
    true
  );

  carousel.addEventListener("mouseenter", () => {
    isHovered = true;
  });

  carousel.addEventListener("mouseleave", () => {
    isHovered = false;
  });

  requestAnimationFrame(animate);
}

// ================= CẬP NHẬT SỐ LIỆU MẠNG XÃ HỘI =================
async function loadGitHubStats(username) {
  try {
    const res = await fetch(`https://api.github.com/users/${username}`);
    if (!res.ok) return;
    const data = await res.json();

    document.getElementById("gh-repos").textContent = data.public_repos;
    document.getElementById("gh-followers").textContent = data.followers;
    if (data.avatar_url) {
      document.getElementById("gh-avatar").src = data.avatar_url;
    }
  } catch (err) {
    // Giữ nguyên số liệu mặc định trong HTML
  }
}

async function loadTikTokStats(username) {
  try {
    const res = await fetch(`https://www.tikwm.com/api/user/info?unique_id=${username}`);
    if (!res.ok) return;
    const json = await res.json();

    if (json.code === 0 && json.data && json.data.stats) {
      const stats = json.data.stats;
      document.getElementById("tt-followers").textContent = stats.followerCount;
      document.getElementById("tt-following").textContent = stats.followingCount;
      document.getElementById("tt-hearts").textContent = stats.heartCount;
    }
  } catch (err) {
    // Giữ nguyên số liệu mặc định trong HTML
  }
}

async function loadLeetCodeStats(username) {
  try {
    const res = await fetch(`https://alfa-leetcode-api.onrender.com/${username}/solved`);
    if (!res.ok) return;
    const data = await res.json();
    if (typeof data.solvedProblem === "number") {
      document.getElementById("lc-solved").textContent = data.solvedProblem;
    }
  } catch (err) {
    // Giữ nguyên số liệu mặc định trong HTML
  }
}

loadTrack(currentTrackIndex);
// Tự động chạy video và nhạc ngay khi mở trang
bgVideo.play().catch(() => {});
playTrack();

// Dự phòng: nếu trình duyệt chặn tự phát tiếng khi chưa có thao tác, tự bật nhạc ở lần chạm/click đầu tiên
document.addEventListener("click", unlockAudio);
document.addEventListener("keydown", unlockAudio);
initGmailCopy();
initTypewriterBio();
updateRealViewCount();
initContinuousCarousel();
loadGitHubStats("tuattszx");
loadTikTokStats("16.th_xt");
loadLeetCodeStats("16th_tviu");