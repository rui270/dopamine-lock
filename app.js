// ===== 設定値 =====
const YOUTUBE_API_KEY = "AIzaSyDZ7kHWfpAt3KKGenA2yvS6R9SSItfQe2s"; // ここに自分のYouTube Data API v3キーを入れる

const LOCK_DURATION_SEC = 7 * 60; // 夜間7分間（420秒）
const NIGHT_END_HOUR = 7; // 翌朝7:00まで夜間30分スロット判定対象

const INSTA_ALLOW_SEC = 5 * 60; // インスタ利用可能時間：5分
const INSTA_COOLDOWN_SEC = 15 * 60; // 時間切れ後の再ロック時間：15分

const IGNITE_TASKS = [
  "懸垂バーに1回ぶら下がる（または1回引く）",
  "英単語帳・英語アプリを1ページだけ開く",
  "PCを開いてVSCodeを立ち上げる",
  "ダンベルを1回だけ握って持ち上げる",
  "コップ1杯の水を飲んで深呼吸を3回する",
  "机の上の不要なものを1つだけ片付ける"
];

const URGE_TASKS = [
  "冷たい水をコップ1杯飲んで席を立つ",
  "懸垂バーにぶら下がるか腕立て10回やって血を散らす",
  "ベッドから出て部屋の電気をつけて立つ",
  "明日のやるべきことを1行だけ紙に書く"
];

let nightInterval = null;
let freeSlotInterval = null;
let instaInterval = null;
let igniteInterval = null;
let urgeInterval = null;

window.addEventListener("DOMContentLoaded", () => {
  updateClock();
  setInterval(updateClock, 1000);
  checkTimeAndRoute();
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    updateClock();
    const currentBadge = document.getElementById("mode-badge").textContent;
    if (currentBadge === "INSTA ACTIVE" || currentBadge === "INSTA LOCKED") {
      renderInstaState();
    } else {
      checkTimeAndRoute();
    }
  }
});

function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  document.getElementById("current-time").textContent = `${h}:${m}`;
}

function getNightSlotId(date = new Date()) {
  const h = date.getHours();
  const m = date.getMinutes();

  const isAfter2330 = (h === 23 && m >= 30) || h > 23;
  const isBefore0700 = h < NIGHT_END_HOUR;

  if (!isAfter2330 && !isBefore0700) {
    return null;
  }

  const slotMin = m < 30 ? "00" : "30";
  const y = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(h).padStart(2, "0");

  return `${y}-${mo}-${d}_${hh}:${slotMin}`;
}

function getSecondsUntilNextSlot(date = new Date()) {
  const next = new Date(date);
  next.setSeconds(0, 0);
  if (date.getMinutes() < 30) {
    next.setMinutes(30);
  } else {
    next.setHours(date.getHours() + 1, 0);
  }
  return Math.max(0, Math.floor((next.getTime() - date.getTime()) / 1000));
}

function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach(el => el.classList.add("hidden"));
  document.getElementById(screenId).classList.remove("hidden");
}

function checkTimeAndRoute() {
  clearInterval(nightInterval);
  clearInterval(freeSlotInterval);

  const slotId = getNightSlotId();

  if (slotId) {
    const completedKey = `nightSlotCompleted_${slotId}`;
    const isCompleted = localStorage.getItem(completedKey) === "true";

    if (isCompleted) {
      startNightFreeMode(slotId);
    } else {
      startNightLock(slotId);
    }
  } else {
    document.getElementById("mode-badge").textContent = "DAY GATE";
    showScreen("screen-day-gate");
  }
}

// ===== ① 夜間 7分間強制ロック =====
function startNightLock(slotId) {
  document.getElementById("mode-badge").textContent = "NIGHT LOCK (7M)";
  document.getElementById("night-complete-box").classList.add("hidden");
  document.getElementById("night-slot-info").textContent =
    `対象スロット: ${slotId.split("_")[1]}〜 / 7分間は操作を禁ずる。ここで夜更かしコースに入れば明日のパフォーマンスは崩壊する。`;
  showScreen("screen-night-lock");

  const endTimeKey = `nightSlotEndTime_${slotId}`;
  let endTime = localStorage.getItem(endTimeKey);

  if (!endTime) {
    endTime = Date.now() + LOCK_DURATION_SEC * 1000;
    localStorage.setItem(endTimeKey, endTime);
  } else {
    endTime = Number(endTime);
  }

  updateNightTimer(slotId, endTime);
  nightInterval = setInterval(() => updateNightTimer(slotId, endTime), 1000);
}

function updateNightTimer(slotId, endTime) {
  const remainingMs = endTime - Date.now();
  if (remainingMs <= 0) {
    clearInterval(nightInterval);
    document.getElementById("night-timer").textContent = "00:00";
    localStorage.setItem(`nightSlotCompleted_${slotId}`, "true");
    document.getElementById("night-complete-box").classList.remove("hidden");
    return;
  }

  const totalSec = Math.ceil(remainingMs / 1000);
  const min = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const sec = String(totalSec % 60).padStart(2, "0");
  document.getElementById("night-timer").textContent = `${min}:${sec}`;
}

function startNightFreeMode(slotId) {
  document.getElementById("mode-badge").textContent = "SLOT UNLOCKED";
  showScreen("screen-night-free");

  const updateFreeText = () => {
    const currentSlot = getNightSlotId();
    if (currentSlot !== slotId) {
      checkTimeAndRoute();
      return;
    }
    const secLeft = getSecondsUntilNextSlot();
    const m = String(Math.floor(secLeft / 60)).padStart(2, "0");
    const s = String(secLeft % 60).padStart(2, "0");
    document.getElementById("next-slot-countdown").textContent =
      `次の30分再判定まで：${m}分${s}秒`;
  };

  updateFreeText();
  freeSlotInterval = setInterval(updateFreeText, 1000);
}

// ===== ② Instagram 5分制限＆時間切れ後15分再ロック =====
function startInstaMode() {
  if (getNightSlotId()) return checkTimeAndRoute();

  const allowEnd = Number(localStorage.getItem("instaAllowEndTime") || 0);
  const cooldownEnd = Number(localStorage.getItem("instaCooldownEndTime") || 0);
  const now = Date.now();

  if (now > allowEnd && now < cooldownEnd) {
    showScreen("screen-insta");
    renderInstaState();
    return;
  }

  if (now >= allowEnd) {
    const newAllowEnd = now + INSTA_ALLOW_SEC * 1000;
    const newCooldownEnd = newAllowEnd + INSTA_COOLDOWN_SEC * 1000;
    localStorage.setItem("instaAllowEndTime", String(newAllowEnd));
    localStorage.setItem("instaCooldownEndTime", String(newCooldownEnd));
  }

  showScreen("screen-insta");
  clearInterval(instaInterval);
  renderInstaState();
  instaInterval = setInterval(renderInstaState, 1000);
}

function renderInstaState() {
  const allowEnd = Number(localStorage.getItem("instaAllowEndTime") || 0);
  const cooldownEnd = Number(localStorage.getItem("instaCooldownEndTime") || 0);
  const now = Date.now();

  const titleEl = document.querySelector("#screen-insta .sergeant-msg");
  const tagEl = document.querySelector("#screen-insta .sergeant-tag");
  const labelEl = document.querySelector("#screen-insta .timer-label");
  const linkEl = document.getElementById("open-insta-link");

  if (now < allowEnd) {
    document.getElementById("mode-badge").textContent = "INSTA ACTIVE";
    tagEl.textContent = "【INSTAGRAM 5分制限中】";
    titleEl.innerHTML = "用事だけ済ませて即戻れ。<br>リールタブには指一本触れるな。";
    labelEl.textContent = "利用可能残り時間（5分）";
    linkEl.classList.remove("hidden");

    const secLeft = Math.ceil((allowEnd - now) / 1000);
    updateSimpleTimer("insta-timer", secLeft);
  } else if (now < cooldownEnd) {
    document.getElementById("mode-badge").textContent = "INSTA LOCKED";
    tagEl.textContent = "【時間切れ：INSTAGRAM 再ロック中】";
    titleEl.innerHTML = "5分経過した。もう終わりだ。<br>再ロック中につき閲覧は禁止する。";
    labelEl.textContent = "再ロック解除まで";
    linkEl.classList.add("hidden");

    const secLeft = Math.ceil((cooldownEnd - now) / 1000);
    updateSimpleTimer("insta-timer", secLeft);
  } else {
    clearInterval(instaInterval);
    localStorage.removeItem("instaAllowEndTime");
    localStorage.removeItem("instaCooldownEndTime");
    goHome();
  }
}

function finishInstaEarly() {
  clearInterval(instaInterval);
  const now = Date.now();
  localStorage.setItem("instaAllowEndTime", String(now));
  localStorage.setItem("instaCooldownEndTime", String(now + INSTA_COOLDOWN_SEC * 1000));
  goHome();
}

// ===== ③ 2分着火モード =====
function startIgniteMode() {
  if (getNightSlotId()) return checkTimeAndRoute();
  document.getElementById("mode-badge").textContent = "IGNITE MODE";
  pickRandomTask();
  document.getElementById("ignite-timer").textContent = "02:00";
  document.getElementById("ignite-start-btn").disabled = false;
  document.getElementById("ignite-start-btn").textContent = "今すぐ開始する（2分）";
  clearInterval(igniteInterval);
  showScreen("screen-ignite");
}

function pickRandomTask() {
  const idx = Math.floor(Math.random() * IGNITE_TASKS.length);
  document.getElementById("ignite-task-text").textContent = IGNITE_TASKS[idx];
}

function runIgniteTimer() {
  let remaining = 2 * 60;
  const btn = document.getElementById("ignite-start-btn");
  btn.disabled = true;
  btn.textContent = "実行中... 手を止めずに続けろ！";

  clearInterval(igniteInterval);
  igniteInterval = setInterval(() => {
    remaining--;
    updateSimpleTimer("ignite-timer", remaining);
    if (remaining <= 0) {
      clearInterval(igniteInterval);
      alert("【着火完了】よくやった！そのまま作業を続けろ！");
      goHome();
    }
  }, 1000);
}

// ===== ④ オナニー衝動ブレーキ（3分クールダウン） =====
function startUrgeBrakeMode() {
  document.getElementById("mode-badge").textContent = "URGE BRAKE";
  pickRandomUrgeTask();
  document.getElementById("urge-timer").textContent = "03:00";
  document.getElementById("urge-start-btn").disabled = false;
  document.getElementById("urge-start-btn").textContent = "3分間クールダウンを開始する";
  clearInterval(urgeInterval);
  showScreen("screen-urge-brake");
}

function pickRandomUrgeTask() {
  const idx = Math.floor(Math.random() * URGE_TASKS.length);
  document.getElementById("urge-task-text").textContent = URGE_TASKS[idx];
}

function runUrgeTimer() {
  let remaining = 3 * 60;
  const btn = document.getElementById("urge-start-btn");
  btn.disabled = true;
  btn.textContent = "クールダウン中... 衝動が引くのを待て";

  clearInterval(urgeInterval);
  urgeInterval = setInterval(() => {
    remaining--;
    updateSimpleTimer("urge-timer", remaining);
    if (remaining <= 0) {
      clearInterval(urgeInterval);
      alert("【3分経過】頭は冷えたか？無駄な連鎖に入るな！");
      goHome();
    }
  }, 1000);
}

// ===== ⑤ YouTube 検索専用・ショート動画除外 =====
function openYouTubeSearchMode() {
  if (getNightSlotId()) return checkTimeAndRoute();
  document.getElementById("mode-badge").textContent = "YT SEARCH ONLY";
  const cleanKey = YOUTUBE_API_KEY.trim();
  document.getElementById("yt-status").textContent = cleanKey
    ? "キーワードを入力して検索しろ。"
    : "注意: app.js の YOUTUBE_API_KEY が未設定だ。キーを設定してから検索しろ。";
  showScreen("screen-youtube");
}

async function searchYouTube() {
  const query = document.getElementById("yt-query-input").value.trim();
  const statusEl = document.getElementById("yt-status");
  const resultsEl = document.getElementById("yt-results");
  const cleanKey = YOUTUBE_API_KEY.trim();

  if (!query) {
    statusEl.textContent = "検索キーワードを入れろ。";
    return;
  }

  if (!cleanKey) {
    statusEl.textContent = "YOUTUBE_API_KEY が設定されていないため検索できない。";
    return;
  }

  statusEl.textContent = "検索中...";
  resultsEl.innerHTML = "";
  closeYouTubePlayer();

  try {
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=15&q=${encodeURIComponent(query)}&key=${encodeURIComponent(cleanKey)}`;
    const res = await fetch(searchUrl);
    const data = await res.json();

    if (!res.ok) {
      const detail = data.error?.message || `HTTP ${res.status}`;
      throw new Error(`${res.status}: ${detail}`);
    }

    const items = (data.items || []).filter(item => {
      const title = (item.snippet?.title || "").toLowerCase();
      const desc = (item.snippet?.description || "").toLowerCase();
      return !title.includes("#shorts") && !title.includes("shorts") && !desc.includes("#shorts");
    });

    if (items.length === 0) {
      statusEl.textContent = "該当する通常動画が見つからなかった。別の言葉で検索しろ。";
      return;
    }

    statusEl.textContent = `${items.length}件の通常動画を表示中（ショート動画除外済）。`;
    resultsEl.innerHTML = "";

    items.forEach(item => {
      const videoId = item.id?.videoId;
      const title = item.snippet?.title || "タイトル不明";
      const channel = item.snippet?.channelTitle || "";
      const thumb = item.snippet?.thumbnails?.medium?.url || "";
      if (!videoId) return;

      const btn = document.createElement("button");
      btn.className = "yt-item";
      btn.onclick = () => playYouTubeVideo(videoId);

      const img = document.createElement("img");
      img.src = thumb;
      img.alt = title;

      const info = document.createElement("div");
      const titleDiv = document.createElement("div");
      titleDiv.className = "yt-item-title";
      titleDiv.textContent = title;

      const chDiv = document.createElement("div");
      chDiv.className = "yt-item-channel";
      chDiv.textContent = channel;

      info.appendChild(titleDiv);
      info.appendChild(chDiv);
      btn.appendChild(img);
      btn.appendChild(info);
      resultsEl.appendChild(btn);
    });
  } catch (err) {
    statusEl.textContent = `検索に失敗した：${err.message}`;
  }
}

function playYouTubeVideo(videoId) {
  const wrap = document.getElementById("yt-player-wrap");
  const iframe = document.getElementById("yt-iframe");
  iframe.src = `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`;
  wrap.classList.remove("hidden");
}

function closeYouTubePlayer() {
  const wrap = document.getElementById("yt-player-wrap");
  const iframe = document.getElementById("yt-iframe");
  iframe.src = "";
  wrap.classList.add("hidden");
}

function updateSimpleTimer(elementId, totalSec) {
  const min = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const sec = String(totalSec % 60).padStart(2, "0");
  document.getElementById(elementId).textContent = `${min}:${sec}`;
}

function goHome() {
  clearInterval(instaInterval);
  clearInterval(igniteInterval);
  clearInterval(urgeInterval);
  closeYouTubePlayer();
  checkTimeAndRoute();
}
