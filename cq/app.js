// app.js — Quest Map UI + Quest Manager for Campus Quest (pixel treasure-map theme).
import { QUESTS, CAMPUS_CENTER } from "./quests.js";
import { checkIn, completeQuest, badgesFor, nextBadge, BADGES } from "./geo.js";
import { chestSVG, coinSVG, medalSVG } from "./sprites.js";

const STORAGE_KEY = "campusQuestProgress";
let progress = loadProgress();
let selected = null;

// Display text for badges (rules themselves live in geo.js).
const BADGE_INFO = {
  "first-steps": "Open your first treasure",
  "explorer": "Open 3 treasures",
  "master": "Open 5 treasures",
};

// ---------- Quest & Progress Data (this device only) ----------
function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.completed)) return saved;
  } catch (e) { /* storage blocked or empty */ }
  return { completed: [], points: 0 };
}
function saveProgress() {
  // Only quest IDs and points are saved — never coordinates.
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch (e) {}
}

const $ = (id) => document.getElementById(id);
const isDone = (q) => progress.completed.includes(q.id);
const stateOf = (q) => (!q.available ? "locked" : isDone(q) ? "open" : "closed");

// ---------- Quest Map UI (S1-AC1) ----------
const map = L.map("map").setView([CAMPUS_CENTER.lat, CAMPUS_CENTER.lng], 17);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "&copy; OpenStreetMap contributors",
}).addTo(map);

// Dashed treasure route between the available quests (decoration only).
const ROUTE = ["q1", "q4", "q2", "q3"];
const routePts = ROUTE.map((id) => QUESTS.find((q) => q.id === id)).filter(Boolean).map((q) => [q.lat, q.lng]);
L.polyline(routePts, { color: "#b0302a", weight: 3, dashArray: "4 8", lineCap: "butt", interactive: false }).addTo(map);

function chestIcon(q) {
  const state = stateOf(q);
  return L.divIcon({
    className: `chest-marker ${state}`,
    html: `<div class="chest-wrap">${chestSVG(state === "open", 3)}${state === "closed" ? '<i class="sparkle"></i>' : ""}</div>`,
    iconSize: [48, 36],
    iconAnchor: [24, 30],
  });
}

const markers = {};
for (const q of QUESTS) {
  markers[q.id] = L.marker([q.lat, q.lng], { icon: chestIcon(q), title: q.title, keyboard: true })
    .addTo(map)
    .bindTooltip(q.title, { direction: "top", offset: [0, -26], className: "pixel-tip" })
    .on("click", () => openChest(q.id));
}

// Tapping a chest: shake it, then unroll the quest scroll.
function openChest(id) {
  const el = markers[id].getElement();
  if (el) {
    el.classList.remove("opening");
    void el.offsetWidth; // restart animation
    el.classList.add("opening");
  }
  setTimeout(() => selectQuest(id), 380);
}

function statusTag(q) {
  if (!q.available) return '<span class="tag off">Locked</span>';
  if (isDone(q)) return '<span class="tag done">Found!</span>';
  return `<span class="tag">${q.points} pts</span>`;
}

function renderList() {
  const list = $("quest-list");
  list.innerHTML = "";
  for (const q of QUESTS) {
    const li = document.createElement("li");
    li.className = stateOf(q);
    li.tabIndex = 0;
    li.innerHTML = `<span class="mini">${chestSVG(isDone(q), 2)}</span>
      <span class="qtext"><b>${q.title}</b><small>${q.place}</small></span>${statusTag(q)}`;
    li.addEventListener("click", () => openChest(q.id));
    li.addEventListener("keydown", (e) => { if (e.key === "Enter") openChest(q.id); });
    list.appendChild(li);
  }
}

function renderScore(bump = false) {
  $("score-num").textContent = progress.points;
  if (bump) {
    $("score").classList.remove("bump");
    void $("score").offsetWidth;
    $("score").classList.add("bump");
  }
  const count = progress.completed.length;
  const earned = badgesFor(count).map((b) => b.id);
  const next = nextBadge(count);
  const max = BADGES[BADGES.length - 1].needed;
  const pct = Math.min(100, (count / max) * 100);

  $("badges").innerHTML = `
    <div class="shelf">
      ${BADGES.map((b) => {
        const got = earned.includes(b.id);
        return `<div class="badge-slot ${got ? "got" : "locked"}">
          <div class="medal-wrap">${medalSVG(b.id, 5)}${got ? "" : '<span class="lock">?</span>'}</div>
          <b>${got ? b.name : "???"}</b>
          <small>${BADGE_INFO[b.id] || `Complete ${b.needed} quests`}</small>
        </div>`;
      }).join("")}
    </div>
    <div class="xp" aria-label="Treasures found: ${count} of ${max}">
      <div class="xp-fill" style="width:${pct}%"></div>
      ${BADGES.map((b) => `<span class="xp-mark ${count >= b.needed ? "on" : ""}" style="left:${(b.needed / max) * 100}%"></span>`).join("")}
    </div>
    <p class="muted center">${count} treasure${count === 1 ? "" : "s"} found · ${
      next ? `${next.remaining} more to unlock <b>${next.name}</b>` : "All badges unlocked! 👑"
    }</p>`;
}

// ---------- The quest scroll (S1-AC2) ----------
function selectQuest(id) {
  selected = QUESTS.find((q) => q.id === id);
  map.panTo([selected.lat, selected.lng]);
  const done = isDone(selected);
  const locked = !selected.available;
  $("details").innerHTML = `
    <div class="scroll-head">${chestSVG(done, 4)}</div>
    <h3>${selected.title}</h3>
    <p class="place">📍 ${selected.place}</p>
    <div class="stats">
      <span>${coinSVG(2)} ${selected.points} pts</span>
      <span>🎯 within ${selected.radius} m</span>
    </div>
    <p class="task">${selected.task}</p>
    <button class="primary" id="checkin" ${done || locked ? "disabled" : ""}>${
      done ? "Treasure already found ✓" : locked ? "Chest is locked" : "Check in here"
    }</button>`;
  if (!done && !locked) $("checkin").addEventListener("click", onCheckIn);
  hideResult();
  openScroll();
}

function openScroll() {
  const m = $("scroll-modal");
  m.classList.remove("hidden", "open");
  void m.offsetWidth;
  m.classList.add("open");
  $("close-scroll").focus();
}
function closeScroll() { $("scroll-modal").classList.add("hidden"); $("scroll-modal").classList.remove("open"); }
$("close-scroll").addEventListener("click", closeScroll);
$("scroll-modal").addEventListener("click", (e) => { if (e.target.id === "scroll-modal") closeScroll(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeScroll(); closeBadgePop(); } });

// ---------- Quest Manager: check-in flow (S2-AC1, S2-AC2, alternate case) ----------
function onCheckIn() {
  const quest = selected;
  if ($("demo").checked) {
    // Simulated position for demos: exactly at the quest.
    handlePosition(quest, { lat: quest.lat, lng: quest.lng }, "demo");
    return;
  }
  if (!navigator.geolocation) {
    showResult(false, "This browser cannot read your location.");
    return;
  }
  showResult(null, "🧭 Reading your location…");
  // Location is read once, only now, and is not stored anywhere.
  navigator.geolocation.getCurrentPosition(
    (pos) => handlePosition(quest, { lat: pos.coords.latitude, lng: pos.coords.longitude }, "gps", pos.coords.accuracy),
    (err) => showResult(false, err.code === 1
      ? "Location permission was denied, so we cannot check you in."
      : "Could not get your location. Try again outside or near a window."),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  );
}

function handlePosition(quest, position, source, accuracy) {
  const result = checkIn(quest, position); // Location Checker
  const where = source === "demo" ? " (demo location)" : accuracy ? ` (GPS accuracy ±${Math.round(accuracy)} m)` : "";

  if (!result.ok) {
    const msg = result.reason === "unavailable"
      ? "This quest is currently unavailable, so it cannot be completed."
      : `Not there yet! You are about <b>${result.distance} m</b> away — get within ${quest.radius} m${where}.`;
    showResult(false, msg); // no points change in the failure case
    return;
  }

  const r = completeQuest(progress, quest); // Points & Badge System
  progress = r.progress;
  saveProgress();
  markers[quest.id].setIcon(chestIcon(quest));
  renderList();
  renderScore(true);
  selectQuest(quest.id);
  showResult(true, `<b class="big">TREASURE FOUND!</b><br>+${r.added} points (you were ${result.distance} m away${where}).`);
  coinBurst();
  playCoin();
  if (r.newBadges.length) setTimeout(() => showBadgePop(r.newBadges[0]), 1100);
}

function showResult(ok, html) {
  const el = $("result");
  el.className = "result" + (ok === true ? " ok" : ok === false ? " fail" : "");
  el.innerHTML = html;
}
function hideResult() { $("result").className = "result hidden"; }

// ---------- Fun effects ----------
function coinBurst() {
  const fx = $("fx");
  for (let i = 0; i < 16; i++) {
    const c = document.createElement("div");
    c.className = "flying-coin";
    c.innerHTML = coinSVG(3);
    const angle = (Math.PI * 2 * i) / 16 + Math.random() * 0.3;
    const dist = 90 + Math.random() * 90;
    c.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    c.style.setProperty("--dy", `${Math.sin(angle) * dist - 60}px`);
    fx.appendChild(c);
    setTimeout(() => c.remove(), 1000);
  }
}

function playCoin() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [988, 1319].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "square";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.06, ctx.currentTime + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.09 + 0.25);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.09);
      o.stop(ctx.currentTime + i * 0.09 + 0.26);
    });
  } catch (e) { /* sound is optional */ }
}

function showBadgePop(badge) {
  $("badge-pop-medal").innerHTML = medalSVG(badge.id, 8);
  $("badge-pop-name").textContent = badge.name;
  $("badge-pop").classList.remove("hidden");
  playCoin();
}
function closeBadgePop() { $("badge-pop").classList.add("hidden"); }
$("badge-pop-ok").addEventListener("click", closeBadgePop);

$("reset").addEventListener("click", () => {
  progress = { completed: [], points: 0 };
  saveProgress();
  QUESTS.forEach((q) => markers[q.id].setIcon(chestIcon(q)));
  renderList(); renderScore();
  closeScroll();
});

document.querySelector(".coin-ico").innerHTML = coinSVG(2);
renderList();
renderScore();

// Installable app (PWA): register the service worker when supported.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => { /* app still works without it */ });
  });
}
