// ===== 設定値 =====
const NIGHT_START_HOUR = 23;
const NIGHT_START_MIN = 30;
const NIGHT_END_HOUR = 7; // 翌朝7:00まで夜間ロック対象
const LOCK_DURATION_SEC = 5 * 60; // 5分間（300秒）

// 2分着火用のタスクリスト（後で自由に編集・追加できるようにしよう）
const IGNITE_TASKS = [
  "懸垂バーに1回ぶら下がる（または1回引く）",
  "英単語帳・英語アプリを1ページだけ開く",
  "PCを開いてVSCodeを立ち上げる",
  "ダンベルを1回だけ握って持ち上げる",
  "コップ1杯の水を飲んで深呼吸を3回する",
  "机の上の不要なものを1つだけ片付ける"
];

let nightInterval = null;
let instaInterval = null;
let igniteInterval = null;

// ===== 初期化処理 =====
window.addEventListener("DOMContentLoaded", () => {
  updateClock();
  setInterval(updateClock, 1000);
  checkTimeAndRoute();
});

// 時計更新 & 23:30跨ぎ監視
function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  document.getElementById("current-time").textContent = `${h}:${m}`;
}

// 夜間ロック時間帯（23:30〜翌7:00）かどうか判定
function isNightLockTime() {
  const now = new Date();
  const hour = now.getHours();
  const min = now.getMinutes();

  if (hour === NIGHT_START_HOUR && min >= NIGHT_START_MIN) return true;
  if (hour > NIGHT_START_HOUR) return true;
  if (hour < NIGHT_END_HOUR) return true;
  return false;
}

// 画面切り替え制御
function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach(el => el.classList.add("hidden"));
  document.getElementById(screenId).classList.remove("hidden");
}

// 時間帯に応じた初期ルーティング
function checkTimeAndRoute() {
  if (isNightLockTime()) {
    startNightLock();
  } else {
    // すでにナイトロックのタイマーが残っていたらクリア
    localStorage.removeItem("nightLockEndTime");
    document.getElementById("mode-badge").textContent = "DAY GATE";
    showScreen("screen-day-gate");
  }
}

// ===== ① 23:30以降 5分間強制ロック =====
function startNightLock() {
  document.getElementById("mode-badge").textContent = "NIGHT LOCK";
  showScreen("screen-night-lock");

  // リロードしても逃げられないように終了時刻をlocalStorageに保存
  let endTime = localStorage.getItem("nightLockEndTime");
  if (!endTime) {
    endTime = Date.now() + LOCK_DURATION_SEC * 1000;
    localStorage.setItem("nightLockEndTime", endTime);
  } else {
    endTime = Number(endTime);
  }

  clearInterval(nightInterval);
  updateNightTimer(endTime);
  nightInterval = setInterval(() => updateNightTimer(endTime), 1000);
}

function updateNightTimer(endTime) {
  const remainingMs = endTime - Date.now();
  if (remainingMs <= 0) {
    clearInterval(nightInterval);
    document.getElementById("night-timer").textContent = "00:00";
    document.getElementById("night-complete-msg").classList.remove("hidden");
    return;
  }
  const totalSec = Math.ceil(remainingMs / 1000);
  const min = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const sec = String(totalSec % 60).padStart(2, "0");
  document.getElementById("night-timer").textContent = `${min}:${sec}`;
}

// ===== ② Instagram 5分制限モード =====
function startInstaMode() {
  if (isNightLockTime()) return startNightLock();
  document.getElementById("mode-badge").textContent = "INSTA LIMIT";
  showScreen("screen-insta");

  let remaining = 5 * 60; // 5分
  clearInterval(instaInterval);
  updateSimpleTimer("insta-timer", remaining);

  instaInterval = setInterval(() => {
    remaining--;
    updateSimpleTimer("insta-timer", remaining);
    if (remaining <= 0) {
      clearInterval(instaInterval);
      alert("【時間切れ】5分経過した！今すぐInstagramを閉じろ！");
      goHome();
    }
  }, 1000);
}

function finishInstaEarly() {
  clearInterval(instaInterval);
  goHome();
}

// ===== ③ 2分着火モード =====
function startIgniteMode() {
  if (isNightLockTime()) return startNightLock();
  document.getElementById("mode-badge").textContent = "IGNITE MODE";
  pickRandomTask();
  document.getElementById("ignite-timer").textContent = "02:00";
  document.getElementById("ignite-start-btn").disabled = false;
  document.getElementById("ignite-start-btn").textContent = "今すぐ開始する（2分）";
  clearInterval(igniteInterval);
  showScreen("screen-ignite");
}

function pickRandomTask() {
  const randomIndex = Math.floor(Math.random() * IGNITE_TASKS.length);
  document.getElementById("ignite-task-text").textContent = IGNITE_TASKS[randomIndex];
}

function runIgniteTimer() {
  let remaining = 2 * 60; // 2分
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

// ===== 共通ヘルパー =====
function updateSimpleTimer(elementId, totalSec) {
  const min = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const sec = String(totalSec % 60).padStart(2, "0");
  document.getElementById(elementId).textContent = `${min}:${sec}`;
}

function goHome() {
  clearInterval(instaInterval);
  clearInterval(igniteInterval);
  checkTimeAndRoute();
}