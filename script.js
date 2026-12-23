/* ==========================================================================
   Food Printer — Interactive Logic (Plain JavaScript)
   ========================================================================== */

const FOODS = [
  {
    id: "dal-khichdi",
    name: "Dal Khichdi",
    emoji: "🍲",
    desc: "Warm home-style rice & lentils with mild ghee.",
    kcal: 360,
    protein: "14g",
    prep: "15s",
    category: "comfort",
    tint: "#fff3df",
  },
  {
    id: "paneer-wrap",
    name: "Paneer Wrap",
    emoji: "🌯",
    desc: "Spiced grilled paneer, crunchy veggies & mint.",
    kcal: 420,
    protein: "20g",
    prep: "14s",
    category: "protein",
    tint: "#e9f6ee",
  },
  {
    id: "masala-oats",
    name: "Masala Oats",
    emoji: "🥣",
    desc: "Savory oats cooked with peas, carrots & spices.",
    kcal: 290,
    protein: "11g",
    prep: "10s",
    category: "quick",
    tint: "#fef0e6",
  },
  {
    id: "egg-rice",
    name: "Egg Fried Rice",
    emoji: "🍳",
    desc: "Fluffy rice tossed with soft eggs & spring greens.",
    kcal: 450,
    protein: "18g",
    prep: "16s",
    category: "protein",
    tint: "#fff7dc",
  },
  {
    id: "idli-sambar",
    name: "Idli & Sambar",
    emoji: "🍚",
    desc: "Soft steamed idlis served with lentil sambar.",
    kcal: 310,
    protein: "10g",
    prep: "12s",
    category: "comfort",
    tint: "#eef5fb",
  },
  {
    id: "poha",
    name: "Peanut Poha",
    emoji: "🥗",
    desc: "Light flattened rice with lemon, herbs & peanuts.",
    kcal: 280,
    protein: "8g",
    prep: "9s",
    category: "quick",
    tint: "#f1f8e7",
  },
  {
    id: "rajma-chawal",
    name: "Rajma Chawal",
    emoji: "🍛",
    desc: "Comforting kidney bean curry over steamed rice.",
    kcal: 440,
    protein: "16g",
    prep: "18s",
    category: "comfort",
    tint: "#fdeee8",
  },
  {
    id: "berry-smoothie",
    name: "Protein Smoothie",
    emoji: "🥤",
    desc: "Oats, banana, berries & creamy yogurt blend.",
    kcal: 260,
    protein: "15g",
    prep: "8s",
    category: "protein",
    tint: "#f5ecfa",
  },
];

// App state
const HISTORY_STORAGE_KEY = "food-printer-history";
const MAX_HISTORY_ITEMS = 50;

let selectedFoodId = FOODS[0].id;
let activeFilter = "all";
let activeScreen = "printer"; // "printer" | "history"
let printerState = "ready"; // "ready" | "printing" | "ejecting" | "served"
let soundEnabled = true;
let mealHistory = loadHistory();
let printTimer = null;
let ejectTimer = null;
let toastTimer = null;
let audioCtx = null;

// DOM references
const tabPrinter = document.getElementById("tabPrinter");
const tabHistory = document.getElementById("tabHistory");
const historyTabBadge = document.getElementById("historyTabBadge");
const printerScreen = document.getElementById("printerScreen");
const historyScreen = document.getElementById("historyScreen");
const actionBar = document.getElementById("actionBar");
const openHistoryPill = document.getElementById("openHistoryPill");

const printerUnit = document.getElementById("printerUnit");
const statusBadge = document.getElementById("statusBadge");
const oledStep = document.getElementById("oledStep");
const oledPercent = document.getElementById("oledPercent");
const oledMessage = document.getElementById("oledMessage");
const chamberEmoji = document.getElementById("chamberEmoji");
const buildVeil = document.getElementById("buildVeil");
const chamberProgressBar = document.getElementById("chamberProgressBar");

const servedEmoji = document.getElementById("servedEmoji");
const servedName = document.getElementById("servedName");
const servedMacros = document.getElementById("servedMacros");
const takePlateBtn = document.getElementById("takePlateBtn");
const printAgainBtn = document.getElementById("printAgainBtn");

const mealsCountEl = document.getElementById("mealsCount");
const filterRow = document.getElementById("filterRow");
const foodGrid = document.getElementById("foodGrid");

const summaryEmoji = document.getElementById("summaryEmoji");
const summaryName = document.getElementById("summaryName");
const summaryMeta = document.getElementById("summaryMeta");
const printBtn = document.getElementById("printBtn");
const printBtnFill = document.getElementById("printBtnFill");
const printBtnLabel = document.getElementById("printBtnLabel");

const soundToggle = document.getElementById("soundToggle");
const toastEl = document.getElementById("toast");

const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const historySummary = document.getElementById("historySummary");
const histTotalMeals = document.getElementById("histTotalMeals");
const histTodayMeals = document.getElementById("histTodayMeals");
const histTotalProtein = document.getElementById("histTotalProtein");
const historyList = document.getElementById("historyList");
const historyEmpty = document.getElementById("historyEmpty");
const goToPrinterBtn = document.getElementById("goToPrinterBtn");

// Helpers
function getEmoji(food) {
  return food.emoji;
}

function getSelectedFood() {
  return FOODS.find((item) => item.id === selectedFoodId) || FOODS[0];
}

function getLocalDateKey(dateInput = new Date()) {
  const d = new Date(dateInput);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDateLabel(timestamp) {
  const entryKey = getLocalDateKey(timestamp);
  const todayKey = getLocalDateKey(new Date());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);

  if (entryKey === todayKey) return "Today";
  if (entryKey === yesterdayKey) return "Yesterday";

  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function parseProteinGrams(proteinStr) {
  const value = parseInt(String(proteinStr), 10);
  return Number.isFinite(value) ? value : 0;
}

function loadHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((item) => item && item.foodId && item.name && item.timestamp);
  } catch {
    return [];
  }
}

function saveHistory() {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(mealHistory));
  } catch {
    // Ignore storage errors (e.g., private browsing)
  }
}

function recordMealInHistory(food) {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    foodId: food.id,
    name: food.name,
    emoji: getEmoji(food),
    kcal: food.kcal,
    protein: food.protein,
    tint: food.tint,
    timestamp: Date.now(),
  };
  mealHistory.unshift(entry);
  if (mealHistory.length > MAX_HISTORY_ITEMS) {
    mealHistory = mealHistory.slice(0, MAX_HISTORY_ITEMS);
  }
  saveHistory();
  updateHistoryUI();
}

function getTodayCount() {
  const todayKey = getLocalDateKey(new Date());
  return mealHistory.filter((item) => getLocalDateKey(item.timestamp) === todayKey).length;
}

function switchScreen(screen) {
  activeScreen = screen;
  const isHistory = screen === "history";

  tabPrinter.classList.toggle("is-active", !isHistory);
  tabPrinter.setAttribute("aria-selected", String(!isHistory));
  tabHistory.classList.toggle("is-active", isHistory);
  tabHistory.setAttribute("aria-selected", String(isHistory));

  printerScreen.hidden = isHistory;
  actionBar.hidden = isHistory;
  historyScreen.hidden = !isHistory;

  if (isHistory) {
    updateHistoryUI();
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function updateHistoryUI() {
  const todayCount = getTodayCount();
  const totalCount = mealHistory.length;
  const totalProtein = mealHistory.reduce(
    (sum, item) => sum + parseProteinGrams(item.protein),
    0
  );

  // Update Printer screen pill & History tab badge
  mealsCountEl.textContent = String(todayCount);
  historyTabBadge.textContent = String(totalCount);
  historyTabBadge.hidden = totalCount === 0;

  // Toggle empty state vs summary + list
  const hasItems = totalCount > 0;
  historyEmpty.hidden = hasItems;
  historySummary.hidden = !hasItems;
  clearHistoryBtn.hidden = !hasItems;
  historyList.innerHTML = "";

  if (!hasItems) return;

  histTotalMeals.textContent = String(totalCount);
  histTodayMeals.textContent = String(todayCount);
  histTotalProtein.textContent = `${totalProtein}g`;

  // Group entries by date label while keeping newest first
  const groups = [];
  mealHistory.forEach((entry) => {
    const label = getDateLabel(entry.timestamp);
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup.label === label) {
      lastGroup.items.push(entry);
    } else {
      groups.push({ label, items: [entry] });
    }
  });

  groups.forEach((group) => {
    const section = document.createElement("div");
    section.className = "history-group";

    const heading = document.createElement("h3");
    heading.className = "history-group-label";
    heading.textContent = group.label;
    section.appendChild(heading);

    group.items.forEach((entry) => {
      const card = document.createElement("article");
      card.className = "history-card";
      card.style.setProperty("--tint", entry.tint || "#f5efe4");

      const emojiWrap = document.createElement("div");
      emojiWrap.className = "history-emoji-wrap";
      emojiWrap.setAttribute("aria-hidden", "true");
      emojiWrap.textContent = entry.emoji;

      const info = document.createElement("div");
      info.className = "history-info";

      const title = document.createElement("h4");
      title.className = "history-name";
      title.textContent = entry.name;

      const time = document.createElement("p");
      time.className = "history-time";
      time.textContent = formatTime(entry.timestamp);

      const tags = document.createElement("div");
      tags.className = "history-tags";

      const kcalTag = document.createElement("span");
      kcalTag.className = "meta-tag";
      kcalTag.textContent = `${entry.kcal} kcal`;

      const proteinTag = document.createElement("span");
      proteinTag.className = "meta-tag is-protein";
      proteinTag.textContent = `${entry.protein} protein`;

      tags.append(kcalTag, proteinTag);
      info.append(title, time, tags);

      const reprintBtn = document.createElement("button");
      reprintBtn.type = "button";
      reprintBtn.className = "reprint-btn";
      reprintBtn.textContent = "Reprint";
      reprintBtn.setAttribute("aria-label", `Print ${entry.name} again`);
      reprintBtn.addEventListener("click", () => reprintFromHistory(entry.foodId));

      card.append(emojiWrap, info, reprintBtn);
      section.appendChild(card);
    });

    historyList.appendChild(section);
  });
}

function reprintFromHistory(foodId) {
  const exists = FOODS.some((item) => item.id === foodId);
  if (!exists) return;

  if (printerState === "printing" || printerState === "ejecting") {
    switchScreen("printer");
    showToast("Wait for current meal to finish printing");
    return;
  }

  selectedFoodId = foodId;
  renderMenu();
  updateSelectedUI();
  switchScreen("printer");
  setTimeout(startPrint, 120);
}

function clearHistory() {
  if (mealHistory.length === 0) return;
  const confirmed = window.confirm("Clear all meal history?");
  if (!confirmed) return;

  mealHistory = [];
  saveHistory();
  updateHistoryUI();
  showToast("Meal history cleared");
}

// Gentle Web Audio chimes (works offline, no audio files required)
function ensureAudio() {
  if (!soundEnabled) return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration, type = "sine", volume = 0.08, delay = 0) {
  const ctx = ensureAudio();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + duration + 0.03);
}

function playStartSound() {
  playTone(440, 0.1, "triangle", 0.07, 0);
  playTone(587.33, 0.12, "triangle", 0.07, 0.09);
}

function playEjectSound() {
  playTone(320, 0.14, "sine", 0.06, 0);
  playTone(480, 0.16, "sine", 0.06, 0.1);
}

function playReadyChime() {
  playTone(523.25, 0.22, "triangle", 0.08, 0);
  playTone(659.25, 0.22, "triangle", 0.08, 0.12);
  playTone(783.99, 0.34, "triangle", 0.09, 0.24);
}

// Toast
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove("is-visible");
  }, 2400);
}

// Rendering
function renderMenu() {
  const visibleFoods =
    activeFilter === "all"
      ? FOODS
      : FOODS.filter((food) => food.category === activeFilter);

  foodGrid.innerHTML = "";

  visibleFoods.forEach((food) => {
    const isSelected = food.id === selectedFoodId;
    const card = document.createElement("button");
    card.type = "button";
    card.className = `food-card${isSelected ? " is-selected" : ""}`;
    card.setAttribute("role", "radio");
    card.setAttribute("aria-checked", String(isSelected));
    card.style.setProperty("--tint", food.tint);

    card.innerHTML = `
      <div class="food-card-top">
        <span class="food-emoji-wrap" aria-hidden="true">${getEmoji(food)}</span>
        <span class="food-check" aria-hidden="true">${isSelected ? "✓" : ""}</span>
      </div>
      <h3 class="food-name">${food.name}</h3>
      <p class="food-desc">${food.desc}</p>
      <div class="food-meta">
        <span class="meta-tag">${food.kcal} kcal</span>
        <span class="meta-tag is-protein">${food.protein} protein</span>
      </div>
    `;

    card.addEventListener("click", () => selectFood(food.id));
    foodGrid.appendChild(card);
  });
}

function updateSelectedUI() {
  const food = getSelectedFood();
  const emoji = getEmoji(food);

  summaryEmoji.textContent = emoji;
  summaryName.textContent = food.name;
  summaryMeta.textContent = `${food.kcal} kcal · ${food.protein} protein`;

  if (printerState === "ready") {
    chamberEmoji.textContent = emoji;
    buildVeil.style.transform = "scaleY(0)";
    oledStep.textContent = "STANDBY";
    oledPercent.textContent = "READY";
    oledMessage.textContent = food.name;
  }
}

function setPrinterState(state) {
  printerState = state;
  printerUnit.dataset.state = state;

  if (state === "ready") {
    statusBadge.textContent = "READY";
    printBtn.disabled = false;
    printBtnFill.style.width = "0%";
    printBtnLabel.textContent = "Print Food";
    chamberProgressBar.style.width = "0%";
    buildVeil.style.transform = "scaleY(0)";
    updateSelectedUI();
  } else if (state === "printing") {
    statusBadge.textContent = "PRINTING";
    printBtn.disabled = true;
  } else if (state === "ejecting") {
    statusBadge.textContent = "EJECTING";
    printBtn.disabled = true;
    printBtnLabel.textContent = "Ejecting…";
  } else if (state === "served") {
    statusBadge.textContent = "SERVED";
    printBtn.disabled = false;
    printBtnFill.style.width = "0%";
    printBtnLabel.textContent = "Print Food";
  }
}

function selectFood(foodId) {
  if (printerState === "printing" || printerState === "ejecting") {
    showToast("Wait for current meal to finish printing");
    return;
  }

  selectedFoodId = foodId;
  renderMenu();

  if (printerState === "served") {
    // Retract previous plate smoothly when choosing a new meal
    setPrinterState("ready");
  } else {
    updateSelectedUI();
  }

  playTone(620, 0.06, "sine", 0.04);
}

function startPrint() {
  if (printerState === "printing" || printerState === "ejecting") return;

  const food = getSelectedFood();
  const emoji = getEmoji(food);

  // If a plate is already out, reset chamber and start fresh
  chamberEmoji.textContent = emoji;
  servedEmoji.textContent = emoji;
  servedName.textContent = food.name;
  servedMacros.textContent = `${food.kcal} kcal · ${food.protein} protein`;

  setPrinterState("printing");
  playStartSound();

  // Gentle mobile vibration if supported
  if (navigator.vibrate) {
    navigator.vibrate(25);
  }

  // Smoothly scroll printer into view on small phones
  printerUnit.scrollIntoView({ behavior: "smooth", block: "nearest" });

  const phases = [
    { at: 0, text: "Heating nozzle" },
    { at: 22, text: `Printing ${food.name}` },
    { at: 62, text: "Balancing nutrients" },
    { at: 86, text: "Warming & sealing" },
  ];

  let progress = 0;
  buildVeil.style.transform = "scaleY(1)";
  chamberProgressBar.style.width = "0%";
  printBtnFill.style.width = "0%";
  oledStep.textContent = "PRINTING";
  oledPercent.textContent = "0%";
  oledMessage.textContent = phases[0].text;
  printBtnLabel.textContent = "Printing… 0%";

  clearInterval(printTimer);
  printTimer = setInterval(() => {
    progress = Math.min(100, progress + 4);

    // Reveal the dish gradually from top to bottom as it prints
    const remaining = Math.max(0, 1 - progress / 100);
    buildVeil.style.transform = `scaleY(${remaining.toFixed(2)})`;
    chamberProgressBar.style.width = `${progress}%`;
    printBtnFill.style.width = `${progress}%`;
    oledPercent.textContent = `${progress}%`;
    printBtnLabel.textContent = `Printing… ${progress}%`;

    const currentPhase = [...phases].reverse().find((p) => progress >= p.at);
    if (currentPhase) {
      oledMessage.textContent = currentPhase.text;
    }

    if (progress >= 100) {
      clearInterval(printTimer);
      ejectFood(food);
    }
  }, 125); // ~3.1s total print time so it feels lively and responsive
}

function ejectFood(food) {
  setPrinterState("ejecting");
  oledStep.textContent = "EJECTING";
  oledPercent.textContent = "100%";
  oledMessage.textContent = `Serving ${food.name}…`;
  playEjectSound();

  clearTimeout(ejectTimer);
  ejectTimer = setTimeout(() => {
    setPrinterState("served");
    oledStep.textContent = "ENJOY";
    oledPercent.textContent = "HOT";
    oledMessage.textContent = `${food.name} is ready!`;

    recordMealInHistory(food);

    playReadyChime();
    if (navigator.vibrate) {
      navigator.vibrate([30, 60, 45]);
    }
    showToast(`${food.name} ejected! Enjoy your meal`);
  }, 750);
}

function takePlate() {
  const food = getSelectedFood();
  setPrinterState("ready");
  playTone(740, 0.1, "sine", 0.05);
  showToast(`Enjoy your ${food.name}!`);
}

// Event listeners
tabPrinter.addEventListener("click", () => switchScreen("printer"));
tabHistory.addEventListener("click", () => switchScreen("history"));
openHistoryPill.addEventListener("click", () => switchScreen("history"));
goToPrinterBtn.addEventListener("click", () => switchScreen("printer"));
clearHistoryBtn.addEventListener("click", clearHistory);

printBtn.addEventListener("click", startPrint);
takePlateBtn.addEventListener("click", takePlate);
printAgainBtn.addEventListener("click", startPrint);

filterRow.addEventListener("click", (event) => {
  const chip = event.target.closest(".filter-chip");
  if (!chip) return;

  activeFilter = chip.dataset.filter;
  filterRow.querySelectorAll(".filter-chip").forEach((btn) => {
    const active = btn === chip;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  renderMenu();
});

soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  soundToggle.title = soundEnabled ? "Sound on" : "Sound off";
  if (soundEnabled) {
    playTone(580, 0.08, "sine", 0.05);
  }
});

// Initialize
renderMenu();
updateSelectedUI();
updateHistoryUI();
