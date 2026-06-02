const STORAGE_KEY = "checksystem.todos";
const STREAK_KEY = "checksystem.streak";
const COMPLETED_KEY = "checksystem.completed";
const CHARGES_KEY = "checksystem.charges";
const CUSTOMS_KEY = "checksystem.customs";
const PLAYTIME_KEY = "checksystem.playtime";
const DAILY_LIMIT_SEC = 300;
const TASKS_PER_UNLOCK = 5;

const ARCHETYPES = {
  brawler:  { hp: 30, atk: 11, spDmg: 18, label: "Brawler — fast & strong" },
  tank:     { hp: 52, atk: 7,  spDmg: 14, label: "Tank — sturdy & slow" },
  mage:     { hp: 26, atk: 8,  spDmg: 24, label: "Mage — glass cannon" },
  balanced: { hp: 36, atk: 9,  spDmg: 18, label: "Balanced — well-rounded" },
  healer:   { hp: 38, atk: 7,  spDmg: 0,  label: "Healer — sustain build" },
};

const ACCESSORIES = ["none", "wizard", "witch", "horns", "crown", "antenna", "headband"];
const SPECIAL_TYPES = {
  damage: "Damage — high-damage projectile",
  heal:   "Heal — restore HP",
  boost:  "Boost — permanent attack +",
  dodge:  "Dodge — damage + evade next hit",
};

const CHARACTERS = [
  {
    id: "sparky",
    name: "Sparky the Wizard",
    icon: "⚡",
    power: "Bolt — instantly grants +1 streak.",
    use: () => {
      streak += 1;
      saveStreak();
      renderStreak(true);
      toast("⚡ Sparky zaps you a streak point!");
    },
  },
  {
    id: "ninja",
    name: "Shadow Ninja",
    icon: "🥷",
    power: "Stealth Strike — silently checks off one open todo.",
    use: () => {
      const open = todos.filter((t) => !t.done);
      if (open.length === 0) {
        toast("🥷 Nothing to strike — add a todo first.");
        return false;
      }
      const target = open[Math.floor(Math.random() * open.length)];
      toggle(target.id);
      toast(`🥷 Ninja struck "${target.text}"`);
    },
  },
  {
    id: "phoenix",
    name: "Phoenix",
    icon: "🔥",
    power: "Cleanse — clears all completed todos in a blaze.",
    use: () => {
      const cleared = todos.filter((t) => t.done).length;
      if (cleared === 0) {
        toast("🔥 No ashes to scatter.");
        return false;
      }
      clearCompleted();
      toast(`🔥 Phoenix burned away ${cleared} completed.`);
    },
  },
  {
    id: "owl",
    name: "Owl Sage",
    icon: "🦉",
    power: "Wisdom — grants +5 streak from ancient knowledge.",
    use: () => {
      streak += 5;
      saveStreak();
      renderStreak(true);
      toast("🦉 The Owl bestows +5 streak.");
    },
  },
  {
    id: "dragon",
    name: "Inferno Dragon",
    icon: "🐉",
    power: "Wildfire — instantly completes every open todo.",
    use: () => {
      const open = todos.filter((t) => !t.done);
      if (open.length === 0) {
        toast("🐉 The land is already scorched.");
        return false;
      }
      for (const t of open) toggle(t.id);
      toast(`🐉 Dragon torched ${open.length} todos!`);
    },
  },
  {
    id: "frostbite",
    name: "Frostbite the Yeti",
    icon: "❄️",
    power: "Cold Snap — freezes time and grants +3 streak.",
    use: () => {
      streak += 3;
      saveStreak();
      renderStreak(true);
      toast("❄️ Frostbite freezes time! +3 streak.");
    },
  },
  {
    id: "robot",
    name: "Captain Bolt",
    icon: "🤖",
    power: "Overclock — auto-completes up to 2 open todos.",
    use: () => {
      const open = todos.filter((t) => !t.done);
      if (open.length === 0) {
        toast("🤖 Queue empty — nothing to process.");
        return false;
      }
      const targets = open.slice(0, Math.min(2, open.length));
      for (const t of targets) toggle(t.id);
      toast(`🤖 Captain Bolt processed ${targets.length} task${targets.length > 1 ? "s" : ""}.`);
    },
  },
  {
    id: "vampire",
    name: "Vampire Lord",
    icon: "🦇",
    power: "Drain — siphons +2 streak from the night.",
    use: () => {
      streak += 2;
      saveStreak();
      renderStreak(true);
      toast("🦇 Vampire drains the night! +2 streak.");
    },
  },
  {
    id: "witch",
    name: "Coven Witch",
    icon: "🧙",
    power: "Hex — dark magic completes one random open todo.",
    use: () => {
      const open = todos.filter((t) => !t.done);
      if (open.length === 0) {
        toast("🧙 No victims to hex.");
        return false;
      }
      const target = open[Math.floor(Math.random() * open.length)];
      toggle(target.id);
      toast(`🧙 Witch hexed "${target.text}"`);
    },
  },
  {
    id: "knight",
    name: "Iron Knight",
    icon: "🛡️",
    power: "Resolve — steadfast +3 streak.",
    use: () => {
      streak += 3;
      saveStreak();
      renderStreak(true);
      toast("🛡️ The Knight stands resolute! +3 streak.");
    },
  },
];

const COMBAT_STATS = {
  sparky:    { hp: 32, atk: 7,  spName: "Bolt",          spDmg: 18, spEffect: null },
  ninja:     { hp: 26, atk: 9,  spName: "Stealth Strike", spDmg: 14, spEffect: "dodge" },
  phoenix:   { hp: 40, atk: 6,  spName: "Cleanse",       spDmg: 0,  spEffect: "heal", spHeal: 18 },
  owl:       { hp: 30, atk: 7,  spName: "Wisdom",        spDmg: 0,  spEffect: "boost", spBoost: 5 },
  dragon:    { hp: 48, atk: 11, spName: "Wildfire",      spDmg: 24, spEffect: null },
  frostbite: { hp: 38, atk: 8,  spName: "Cold Snap",     spDmg: 0,  spEffect: "heal", spHeal: 22 },
  robot:     { hp: 28, atk: 11, spName: "Overclock",     spDmg: 20, spEffect: null },
  vampire:   { hp: 30, atk: 9,  spName: "Drain",         spDmg: 0,  spEffect: "heal", spHeal: 14 },
  witch:     { hp: 26, atk: 8,  spName: "Hex",           spDmg: 22, spEffect: null },
  knight:    { hp: 52, atk: 7,  spName: "Resolve",       spDmg: 0,  spEffect: "boost", spBoost: 4 },
};

const ENEMIES = [
  { id: "slime",    icon: "🟢", name: "Wild Slime",    hp: 24, atk: 5 },
  { id: "goblin",   icon: "👹", name: "Sneaky Goblin", hp: 32, atk: 7 },
  { id: "skeleton", icon: "💀", name: "Rattling Bones", hp: 42, atk: 8 },
  { id: "ghost",    icon: "👻", name: "Pale Spectre",  hp: 30, atk: 10 },
  { id: "demon",    icon: "😈", name: "Imp Lord",      hp: 52, atk: 12 },
];

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const list = document.getElementById("todo-list");
const countEl = document.getElementById("count");
const clearBtn = document.getElementById("clear-completed");
const streakEl = document.getElementById("streak");
const streakCountEl = document.getElementById("streak-count");
const charactersEl = document.getElementById("characters");
const detailEl = document.getElementById("character-detail");
const progressEl = document.getElementById("progress");
const progressFillEl = document.getElementById("progress-fill");
const progressLabelEl = document.getElementById("progress-label");
const toastEl = document.getElementById("toast");
const fightBtn = document.getElementById("fight-btn");
const battleOverlay = document.getElementById("battle-overlay");
const battleContent = document.getElementById("battle-content");
const battleClose = document.getElementById("battle-close");

let todos = load();
let streak = loadStreak();
let totalCompleted = loadCompleted();
let customChars = loadCustoms();
let charges = loadCharges();
let playtime = loadPlaytime();
let lastPlaytimeSave = 0;
let selectedCharacterId = null;
let toastTimer = null;

renderStreak(false);
renderCharacters();

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function loadStreak() {
  const n = parseInt(localStorage.getItem(STREAK_KEY) ?? "0", 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function saveStreak() {
  localStorage.setItem(STREAK_KEY, String(streak));
}

function renderStreak(animate) {
  if (streak <= 0) {
    streakEl.hidden = true;
    return;
  }
  streakEl.hidden = false;
  streakCountEl.textContent = String(streak);
  if (animate) {
    streakEl.classList.remove("pop");
    void streakEl.offsetWidth;
    streakEl.classList.add("pop");
  }
}

function allDone() {
  return todos.length > 0 && todos.every((t) => t.done);
}

function loadCompleted() {
  const n = parseInt(localStorage.getItem(COMPLETED_KEY) ?? "0", 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function saveCompleted() {
  localStorage.setItem(COMPLETED_KEY, String(totalCompleted));
}

function loadCharges() {
  const all = allCharacters();
  try {
    const raw = JSON.parse(localStorage.getItem(CHARGES_KEY)) ?? {};
    const out = {};
    for (const c of all) out[c.id] = Math.max(0, parseInt(raw[c.id] ?? 0, 10) || 0);
    return out;
  } catch {
    return Object.fromEntries(all.map((c) => [c.id, 0]));
  }
}

function loadCustoms() {
  try {
    const raw = JSON.parse(localStorage.getItem(CUSTOMS_KEY));
    const arr = Array.isArray(raw) ? raw : [];
    for (const c of arr) c.use = makeCustomUse(c);
    return arr;
  } catch {
    return [];
  }
}

function saveCustoms() {
  localStorage.setItem(CUSTOMS_KEY, JSON.stringify(customChars));
}

function allCharacters() {
  return [...CHARACTERS, ...customChars];
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}-${d.getDate().toString().padStart(2, "0")}`;
}

function loadPlaytime() {
  try {
    const raw = JSON.parse(localStorage.getItem(PLAYTIME_KEY));
    if (raw && raw.date === todayKey()) return Math.max(0, raw.elapsed || 0);
  } catch {}
  return 0;
}

function savePlaytime() {
  localStorage.setItem(PLAYTIME_KEY, JSON.stringify({ date: todayKey(), elapsed: playtime }));
}

function remainingPlaytime() {
  return Math.max(0, DAILY_LIMIT_SEC - playtime);
}

function formatTime(sec) {
  const total = Math.max(0, Math.ceil(sec));
  const m = Math.floor(total / 60);
  const s = (total % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function findChar(id) {
  return allCharacters().find((c) => c.id === id);
}

function getStats(id) {
  if (COMBAT_STATS[id]) return COMBAT_STATS[id];
  const c = customChars.find((x) => x.id === id);
  return c?.stats;
}

function saveCharges() {
  localStorage.setItem(CHARGES_KEY, JSON.stringify(charges));
}

function unlocksEarned() {
  return Math.floor(totalCompleted / TASKS_PER_UNLOCK);
}

function grantUnlockIfDue() {
  if (totalCompleted === 0 || totalCompleted % TASKS_PER_UNLOCK !== 0) return null;
  const unlockNumber = totalCompleted / TASKS_PER_UNLOCK;
  const char = CHARACTERS[(unlockNumber - 1) % CHARACTERS.length];
  charges[char.id] = (charges[char.id] ?? 0) + 1;
  saveCharges();
  return char;
}

function renderCharacters() {
  charactersEl.innerHTML = "";
  const anyEverEarned = unlocksEarned() > 0 || customChars.length > 0;
  charactersEl.hidden = !anyEverEarned;
  fightBtn.hidden = !anyEverEarned;

  for (const char of allCharacters()) {
    const owned = charges[char.id] > 0;
    const isCustom = !!char.isCustom;
    const everOwned = owned || hasEverHad(char.id) || isCustom;
    if (!everOwned) continue;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "character" + (owned ? "" : " spent") + (selectedCharacterId === char.id ? " selected" : "");
    btn.textContent = char.icon;
    btn.title = char.name;
    btn.addEventListener("click", () => selectCharacter(char.id));

    if (charges[char.id] > 0) {
      const badge = document.createElement("span");
      badge.className = "charges";
      badge.textContent = String(charges[char.id]);
      btn.appendChild(badge);
    }

    charactersEl.appendChild(btn);
  }

  renderDetail();
}

function hasEverHad(charId) {
  const idx = CHARACTERS.findIndex((c) => c.id === charId);
  const unlocks = unlocksEarned();
  return unlocks >= CHARACTERS.length || idx < unlocks;
}

function selectCharacter(id) {
  selectedCharacterId = selectedCharacterId === id ? null : id;
  renderCharacters();
}

function renderDetail() {
  if (!selectedCharacterId) {
    detailEl.hidden = true;
    return;
  }
  const char = findChar(selectedCharacterId);
  if (!char) {
    detailEl.hidden = true;
    return;
  }
  detailEl.hidden = false;
  detailEl.innerHTML = "";

  const icon = document.createElement("span");
  icon.className = "icon";
  icon.textContent = char.icon;

  const info = document.createElement("div");
  info.className = "info";
  const name = document.createElement("p");
  name.className = "name";
  name.textContent = char.name;
  const power = document.createElement("p");
  power.className = "power";
  power.textContent = char.power;
  info.append(name, power);

  const useBtn = document.createElement("button");
  useBtn.type = "button";
  useBtn.className = "use";
  const available = charges[char.id] > 0;
  useBtn.textContent = available ? `Use (${charges[char.id]})` : "No charges";
  useBtn.disabled = !available;
  useBtn.addEventListener("click", () => usePower(char.id));

  detailEl.append(icon, info, useBtn);
}

function usePower(id) {
  if ((charges[id] ?? 0) <= 0) return;
  const char = findChar(id);
  if (!char) return;
  charges[id] -= 1;
  saveCharges();
  const result = char.use();
  if (result === false) {
    charges[id] += 1;
    saveCharges();
  }
  renderCharacters();
}

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2200);
}

function renderProgress() {
  if (todos.length === 0) {
    progressEl.hidden = true;
    return;
  }
  progressEl.hidden = false;
  const done = todos.filter((t) => t.done).length;
  const pct = (done / todos.length) * 100;
  progressFillEl.style.width = pct + "%";
  progressLabelEl.textContent = `${done} / ${todos.length}`;
}

function render() {
  list.innerHTML = "";

  if (todos.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "Nothing yet — add your first todo above.";
    list.appendChild(empty);
  } else {
    for (const todo of todos) {
      const li = document.createElement("li");
      li.className = "todo-item" + (todo.done ? " done" : "");

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = todo.done;
      checkbox.addEventListener("change", () => toggle(todo.id));

      const text = document.createElement("span");
      text.className = "text";
      text.textContent = todo.text;

      const del = document.createElement("button");
      del.className = "delete";
      del.type = "button";
      del.setAttribute("aria-label", "Delete");
      del.textContent = "×";
      del.addEventListener("click", () => remove(todo.id));

      li.append(checkbox, text, del);
      list.appendChild(li);
    }
  }

  const remaining = todos.filter((t) => !t.done).length;
  countEl.textContent = `${remaining} item${remaining === 1 ? "" : "s"} left`;

  renderProgress();
}

function add(text) {
  todos.push({ id: crypto.randomUUID(), text, done: false });
  save();
  render();
}

function toggle(id) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;
  const wasAllDone = allDone();
  const wasDone = todo.done;
  todo.done = !todo.done;
  save();
  if (!wasDone && todo.done) {
    totalCompleted += 1;
    saveCompleted();
    const unlocked = grantUnlockIfDue();
    renderCharacters();
    if (unlocked) toast(`Unlocked ${unlocked.icon} ${unlocked.name}!`);
  }
  if (!wasAllDone && allDone()) {
    streak += 1;
    saveStreak();
    renderStreak(true);
  }
  render();
}

function remove(id) {
  todos = todos.filter((t) => t.id !== id);
  save();
  render();
}

function clearCompleted() {
  todos = todos.filter((t) => !t.done);
  save();
  render();
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  add(text);
  input.value = "";
  input.focus();
});

clearBtn.addEventListener("click", clearCompleted);

let battle = null;

fightBtn.addEventListener("click", openBattle);
battleClose.addEventListener("click", closeBattle);
window.addEventListener("beforeunload", savePlaytime);

function openBattle() {
  battle = null;
  battleOverlay.hidden = false;
  try {
    if (remainingPlaytime() <= 0) {
      renderLockedScreen();
    } else {
      renderFighterPicker();
    }
  } catch (err) {
    battleContent.innerHTML = `<h2 class="battle-title">Error</h2><p style="text-align:center">${err.message}</p>`;
  }
}

function renderLockedScreen() {
  detachInput();
  const next = new Date();
  next.setDate(next.getDate() + 1);
  next.setHours(0, 0, 0, 0);
  const msUntil = next - new Date();
  const hrs = Math.floor(msUntil / 3600000);
  const mins = Math.floor((msUntil % 3600000) / 60000);
  battleContent.innerHTML = `
    <h2 class="battle-title">Arena Closed 🔒</h2>
    <p style="text-align:center; margin: 16px 0;">
      You've used your <strong>5 minutes</strong> of arena time today.<br/>
      Get back to your todos — come back tomorrow.
    </p>
    <p style="text-align:center; font-size: 13px; color: #a1a1a6;">
      Resets in ${hrs}h ${mins}m
    </p>
    <div class="battle-actions">
      <button type="button" class="single" id="bt-locked-close">Close</button>
    </div>
  `;
  document.getElementById("bt-locked-close").addEventListener("click", closeBattle);
}

function closeBattle() {
  detachInput();
  battleOverlay.hidden = true;
  battle = null;
}

function renderFighterPicker() {
  detachInput();
  const owned = allCharacters().filter(
    (c) => c.isCustom || (charges[c.id] ?? 0) > 0 || hasEverHad(c.id),
  );

  const buttons = owned
    .map(
      (c) =>
        `<button type="button" data-char-id="${c.id}">
          <span class="face">${c.icon}</span>${escapeHtml(c.name.split(" ")[0])}
        </button>`,
    )
    .join("");

  battleContent.innerHTML = `
    <h2 class="battle-title">Choose your fighter</h2>
    ${owned.length === 0
      ? `<p style="text-align:center">Unlock or create a character to begin.</p>`
      : `<div class="fighter-picker">${buttons}</div>`}
    <div class="battle-actions"><button type="button" class="single" id="bt-create">+ Create Your Own Fighter</button></div>
  `;

  for (const btn of battleContent.querySelectorAll("[data-char-id]")) {
    const id = btn.getAttribute("data-char-id");
    const char = findChar(id);
    btn.addEventListener("click", () => startBattle(char));
  }
  document.getElementById("bt-create").addEventListener("click", renderCreator);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[m]));
}

const ARENA_W = 460;
const ARENA_H = 280;
const ACTOR_W = 48;
const ACTOR_H = 60;
const MOVE_SPEED = 3.2;
const ENEMY_SPEED = 2.2;
const PROJECTILE_SPEED = 6;
const PROJECTILE_SIZE = 12;
const ATTACK_COOLDOWN = 380;
const SPECIAL_COOLDOWN = 1600;
const ENEMY_ATTACK_MIN = 750;
const ENEMY_ATTACK_VAR = 600;

function startBattle(char) {
  const stats = getStats(char.id);
  const enemyDef = ENEMIES[Math.floor(Math.random() * ENEMIES.length)];
  battle = {
    char,
    player: {
      hp: stats.hp, maxHp: stats.hp,
      y: ARENA_H / 2 - ACTOR_H / 2,
      lastAtk: 0, lastSp: 0,
    },
    enemy: {
      def: enemyDef,
      hp: enemyDef.hp, maxHp: enemyDef.hp,
      y: ARENA_H / 2 - ACTOR_H / 2,
      lastAtk: 0,
    },
    projectiles: [],
    keys: {},
    over: false,
    won: false,
    rafId: null,
    keyDown: null,
    keyUp: null,
  };
  buildBattleScene();
  updateHp("player");
  updateHp("enemy");
  attachInput();
  startGameLoop();
}

function actorClasses(charLike) {
  if (charLike?.isCustom) {
    return `actor custom acc-${charLike.accessory || "none"}`;
  }
  return `actor ${charLike?.id || charLike}`;
}

function actorStyle(charLike) {
  if (!charLike?.isCustom) return "";
  const c = charLike.colors;
  return ` style="--primary:${c.primary};--secondary:${c.secondary};--leg-dark:${c.legDark};--accent:${c.accent};--eye:${charLike.eyeColor}"`;
}

function buildArenaActor(side, charLike) {
  return `
    <div class="${actorClasses(charLike)}"${actorStyle(charLike)} id="bt-${side}-actor">
      <div class="hat"></div>
      <div class="head">
        <div class="eye left"></div>
        <div class="eye right"></div>
        <div class="mouth"></div>
      </div>
      <div class="body"></div>
      <div class="leg left"></div>
      <div class="leg right"></div>
    </div>
  `;
}

function buildBattleScene() {
  const stats = getStats(battle.char.id);
  battleContent.innerHTML = `
    <h2 class="battle-title">${escapeHtml(shortName())} vs ${escapeHtml(battle.enemy.def.name)}</h2>
    <div class="battle-hps">
      <div class="hp-wrap">
        <div class="hp-name">${escapeHtml(shortName())}</div>
        <div class="hp-bar"><div class="hp-fill" id="bt-player-fill"></div><span class="hp-label" id="bt-player-label"></span></div>
      </div>
      <div class="hp-wrap">
        <div class="hp-name">${escapeHtml(battle.enemy.def.name)}</div>
        <div class="hp-bar"><div class="hp-fill" id="bt-enemy-fill"></div><span class="hp-label" id="bt-enemy-label"></span></div>
      </div>
    </div>
    <div class="arena" id="bt-arena" style="width:${ARENA_W}px;height:${ARENA_H}px">
      <div class="actor-wrap player" id="bt-player-wrap">${buildArenaActor("player", battle.char)}</div>
      <div class="actor-wrap enemy" id="bt-enemy-wrap">${buildArenaActor("enemy", battle.enemy.def.id)}</div>
    </div>
    <p class="controls">↑/↓ or W/S move · <b>Space</b> attack · <b>X</b> ${escapeHtml(stats.spName)} · <span id="bt-timer" class="timer">${formatTime(remainingPlaytime())}</span> left today</p>
    <div class="battle-actions" id="bt-actions"></div>
  `;
}

function updateHp(side) {
  const data = side === "player" ? battle.player : battle.enemy;
  const fill = document.getElementById(`bt-${side}-fill`);
  const label = document.getElementById(`bt-${side}-label`);
  if (!fill || !label) return;
  const pct = Math.max(0, (data.hp / data.maxHp) * 100);
  fill.style.width = pct + "%";
  fill.classList.toggle("low", pct < 33);
  label.textContent = `${Math.max(0, data.hp)} / ${data.maxHp}`;
}

function shortName() {
  return battle.char.name.split(" ")[0];
}

function animateHit(el) {
  el.classList.add("hit");
  setTimeout(() => el.classList.remove("hit"), 260);
}

function showFloat(targetEl, text, kind) {
  const el = document.createElement("div");
  el.className = "damage-pop " + (kind || "");
  el.textContent = text;
  targetEl.appendChild(el);
  setTimeout(() => el.remove(), 850);
}

function spawnSparks(targetEl, count = 8) {
  const arena = document.getElementById("bt-arena");
  if (!arena) return;
  const aRect = arena.getBoundingClientRect();
  const tRect = targetEl.getBoundingClientRect();
  const cx = tRect.left + tRect.width / 2 - aRect.left;
  const cy = tRect.top + tRect.height / 2 - aRect.top;
  for (let i = 0; i < count; i++) {
    const s = document.createElement("div");
    s.className = "spark";
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const dist = 18 + Math.random() * 14;
    s.style.left = cx - 2.5 + "px";
    s.style.top = cy - 2.5 + "px";
    s.style.setProperty("--dx", Math.cos(angle) * dist + "px");
    s.style.setProperty("--dy", Math.sin(angle) * dist + "px");
    arena.appendChild(s);
    setTimeout(() => s.remove(), 450);
  }
}

function shakeArena() {
  const arena = document.getElementById("bt-arena");
  if (!arena) return;
  arena.classList.remove("shake");
  void arena.offsetWidth;
  arena.classList.add("shake");
  setTimeout(() => arena.classList.remove("shake"), 260);
}

function flashHp(side) {
  const fill = document.getElementById(`bt-${side}-fill`);
  if (!fill) return;
  const bar = fill.parentElement;
  bar.classList.remove("flash");
  void bar.offsetWidth;
  bar.classList.add("flash");
  setTimeout(() => bar.classList.remove("flash"), 380);
}

function attachInput() {
  battle.keyDown = (e) => {
    if (!battle || battle.over) return;
    const keys = ["w", "s", "ArrowUp", "ArrowDown", " ", "x", "X"];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    battle.keys[e.key.toLowerCase()] = true;
    if (e.key === " ") tryPlayerAttack();
    if (e.key === "x" || e.key === "X") tryPlayerSpecial();
  };
  battle.keyUp = (e) => {
    if (!battle) return;
    battle.keys[e.key.toLowerCase()] = false;
  };
  document.addEventListener("keydown", battle.keyDown);
  document.addEventListener("keyup", battle.keyUp);
}

function detachInput() {
  if (!battle) return;
  if (battle.keyDown) document.removeEventListener("keydown", battle.keyDown);
  if (battle.keyUp) document.removeEventListener("keyup", battle.keyUp);
  if (battle.rafId) cancelAnimationFrame(battle.rafId);
}

function startGameLoop() {
  let last = performance.now();
  const tick = (now) => {
    if (!battle || battle.over) return;
    const dt = Math.min(50, now - last);
    last = now;
    updateArena(now, dt);
    renderArena();
    battle.rafId = requestAnimationFrame(tick);
  };
  battle.rafId = requestAnimationFrame(tick);
}

function updateArena(now, dt) {
  playtime += dt / 1000;
  if (playtime - lastPlaytimeSave > 2) {
    savePlaytime();
    lastPlaytimeSave = playtime;
  }
  const timerEl = document.getElementById("bt-timer");
  if (timerEl) {
    timerEl.textContent = formatTime(remainingPlaytime());
    timerEl.classList.toggle("low", remainingPlaytime() < 30);
  }
  if (remainingPlaytime() <= 0) {
    savePlaytime();
    endBattle(false, "timeout");
    return;
  }
  const k = battle.keys;
  let dy = 0;
  if (k["w"] || k["arrowup"]) dy -= 1;
  if (k["s"] || k["arrowdown"]) dy += 1;
  battle.player.y += dy * MOVE_SPEED * (dt / 16.67);
  battle.player.y = clamp(battle.player.y, 0, ARENA_H - ACTOR_H);

  const playerCenter = battle.player.y + ACTOR_H / 2;
  const enemyCenter = battle.enemy.y + ACTOR_H / 2;
  const diff = playerCenter - enemyCenter;
  let enemyMoving = false;
  if (Math.abs(diff) > 3) {
    battle.enemy.y += Math.sign(diff) * ENEMY_SPEED * (dt / 16.67);
    battle.enemy.y = clamp(battle.enemy.y, 0, ARENA_H - ACTOR_H);
    enemyMoving = true;
  }

  const pWrap = document.getElementById("bt-player-wrap");
  const eWrap = document.getElementById("bt-enemy-wrap");
  if (pWrap) pWrap.classList.toggle("moving", dy !== 0);
  if (eWrap) eWrap.classList.toggle("moving", enemyMoving);

  if (now - battle.enemy.lastAtk > ENEMY_ATTACK_MIN + Math.random() * ENEMY_ATTACK_VAR) {
    spawnProjectile("enemy");
    battle.enemy.lastAtk = now;
  }

  for (let i = battle.projectiles.length - 1; i >= 0; i--) {
    const p = battle.projectiles[i];
    p.x += p.dir * PROJECTILE_SPEED * (dt / 16.67);
    if (p.x < -PROJECTILE_SIZE || p.x > ARENA_W + PROJECTILE_SIZE) {
      p.el.remove();
      battle.projectiles.splice(i, 1);
      continue;
    }
    const targetSide = p.owner === "player" ? "enemy" : "player";
    const tgt = p.owner === "player" ? battle.enemy : battle.player;
    const tx = targetSide === "player" ? 16 : ARENA_W - 16 - ACTOR_W;
    if (
      p.x + PROJECTILE_SIZE > tx &&
      p.x < tx + ACTOR_W &&
      p.y + PROJECTILE_SIZE > tgt.y &&
      p.y < tgt.y + ACTOR_H
    ) {
      tgt.hp -= p.dmg;
      const wrap = document.getElementById(`bt-${targetSide}-wrap`);
      animateHit(wrap);
      showFloat(wrap, String(p.dmg), "damage");
      spawnSparks(wrap, p.dmg > 12 ? 12 : 8);
      shakeArena();
      flashHp(targetSide);
      updateHp(targetSide);
      p.el.remove();
      battle.projectiles.splice(i, 1);
      if (tgt.hp <= 0) {
        endBattle(targetSide === "enemy");
        return;
      }
    }
  }
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function renderArena() {
  const pWrap = document.getElementById("bt-player-wrap");
  const eWrap = document.getElementById("bt-enemy-wrap");
  if (pWrap) pWrap.style.transform = `translateY(${battle.player.y}px) scale(${depthScale(battle.player.y)})`;
  if (eWrap) eWrap.style.transform = `translateY(${battle.enemy.y}px) scale(${depthScale(battle.enemy.y)})`;
  for (const p of battle.projectiles) {
    p.el.style.transform = `translate(${p.x}px, ${p.y}px)`;
  }
}

function depthScale(y) {
  const range = ARENA_H - ACTOR_H;
  const t = range > 0 ? y / range : 0.5;
  return (0.82 + t * 0.36).toFixed(3);
}

function tryPlayerAttack() {
  const now = performance.now();
  if (now - battle.player.lastAtk < ATTACK_COOLDOWN) return;
  battle.player.lastAtk = now;
  spawnProjectile("player");
}

function tryPlayerSpecial() {
  const now = performance.now();
  if (now - battle.player.lastSp < SPECIAL_COOLDOWN) return;
  const stats = getStats(battle.char.id);
  battle.player.lastSp = now;
  if (stats.spEffect === "heal") {
    const heal = stats.spHeal;
    battle.player.hp = Math.min(battle.player.maxHp, battle.player.hp + heal);
    const wrap = document.getElementById("bt-player-wrap");
    showFloat(wrap, "+" + heal, "heal");
    updateHp("player");
  } else if (stats.spEffect === "boost") {
    spawnProjectile("player", { special: true, dmg: stats.spDmg || 8 });
  } else {
    spawnProjectile("player", { special: true, dmg: stats.spDmg });
  }
}

function spawnProjectile(owner, opts = {}) {
  const src = owner === "player" ? battle.player : battle.enemy;
  const stats = owner === "player" ? getStats(battle.char.id) : null;
  let dmg;
  if (owner === "player") {
    dmg = opts.dmg ?? Math.max(1, stats.atk + Math.floor(Math.random() * 3));
  } else {
    dmg = Math.max(1, battle.enemy.def.atk + Math.floor(Math.random() * 3) - 1);
  }
  const x = owner === "player" ? 16 + ACTOR_W : ARENA_W - 16 - ACTOR_W - PROJECTILE_SIZE;
  const y = src.y + ACTOR_H / 2 - PROJECTILE_SIZE / 2;
  const dir = owner === "player" ? 1 : -1;
  const el = document.createElement("div");
  el.className = `projectile ${owner}${opts.special ? " special" : ""}`;
  document.getElementById("bt-arena").appendChild(el);
  battle.projectiles.push({ x, y, dir, owner, dmg, el });
}

function renderCreator() {
  detachInput();
  battle = null;
  const archetypeOptions = Object.entries(ARCHETYPES)
    .map(([k, v]) => `<option value="${k}">${escapeHtml(v.label)}</option>`)
    .join("");
  const accessoryOptions = ACCESSORIES.map(
    (a) => `<option value="${a}">${a === "none" ? "None" : a[0].toUpperCase() + a.slice(1)}</option>`,
  ).join("");
  const specialOptions = Object.entries(SPECIAL_TYPES)
    .map(([k, v]) => `<option value="${k}">${escapeHtml(v)}</option>`)
    .join("");

  battleContent.innerHTML = `
    <h2 class="battle-title">Create Your Fighter</h2>
    <div class="creator">
      <div class="creator-preview">
        <div class="actor-wrap player" style="position:static;transform:none">
          <div class="actor custom acc-wizard" id="cn-preview"
            style="--primary:#7c4dff;--secondary:#1a0033;--leg-dark:#000;--accent:#311b92;--eye:#1a1a1a">
            <div class="hat"></div>
            <div class="head">
              <div class="eye left"></div><div class="eye right"></div><div class="mouth"></div>
            </div>
            <div class="body"></div>
            <div class="leg left"></div><div class="leg right"></div>
          </div>
        </div>
      </div>
      <form class="creator-form" id="cn-form">
        <label>Name <input type="text" id="cn-name" maxlength="20" required placeholder="My Champion" /></label>
        <label>Icon (emoji) <input type="text" id="cn-icon" maxlength="2" value="🦸" /></label>
        <label>Body color <input type="color" id="cn-color" value="#7c4dff" /></label>
        <label>Accent color <input type="color" id="cn-accent" value="#311b92" /></label>
        <label>Eye color <input type="color" id="cn-eye" value="#1a1a1a" /></label>
        <label>Accessory
          <select id="cn-accessory">${accessoryOptions}</select>
        </label>
        <label>Archetype
          <select id="cn-archetype">${archetypeOptions}</select>
        </label>
        <label>Special
          <input type="text" id="cn-spname" maxlength="18" value="Smash" />
          <select id="cn-sptype">${specialOptions}</select>
        </label>
        <div class="creator-actions">
          <button type="button" id="cn-cancel" class="cancel">Cancel</button>
          <button type="submit" class="create">Create Fighter</button>
        </div>
      </form>
    </div>
  `;

  document.getElementById("cn-form").querySelectorAll("select#cn-accessory").forEach((s) => (s.value = "wizard"));
  document.getElementById("cn-archetype").value = "balanced";

  const refresh = () => updateCreatorPreview();
  for (const id of ["cn-color", "cn-accent", "cn-eye", "cn-accessory"]) {
    document.getElementById(id).addEventListener("input", refresh);
    document.getElementById(id).addEventListener("change", refresh);
  }
  document.getElementById("cn-cancel").addEventListener("click", renderFighterPicker);
  document.getElementById("cn-form").addEventListener("submit", handleCreatorSubmit);

  updateCreatorPreview();
}

function updateCreatorPreview() {
  const preview = document.getElementById("cn-preview");
  if (!preview) return;
  const primary = document.getElementById("cn-color").value;
  const accent = document.getElementById("cn-accent").value;
  const eye = document.getElementById("cn-eye").value;
  const accessory = document.getElementById("cn-accessory").value;
  preview.className = `actor custom acc-${accessory}`;
  preview.style.setProperty("--primary", primary);
  preview.style.setProperty("--secondary", shadeColor(primary, -55));
  preview.style.setProperty("--leg-dark", shadeColor(primary, -75));
  preview.style.setProperty("--accent", accent);
  preview.style.setProperty("--eye", eye);
}

function shadeColor(hex, amt) {
  const c = hex.replace("#", "");
  const num = parseInt(c, 16);
  let r = (num >> 16) + amt;
  let g = ((num >> 8) & 0xff) + amt;
  let b = (num & 0xff) + amt;
  r = Math.max(0, Math.min(255, r));
  g = Math.max(0, Math.min(255, g));
  b = Math.max(0, Math.min(255, b));
  return "#" + ((r << 16) | (g << 8) | b).toString(16).padStart(6, "0");
}

function handleCreatorSubmit(e) {
  e.preventDefault();
  const name = document.getElementById("cn-name").value.trim();
  if (!name) return;
  const icon = document.getElementById("cn-icon").value.trim() || "🦸";
  const primary = document.getElementById("cn-color").value;
  const accent = document.getElementById("cn-accent").value;
  const eye = document.getElementById("cn-eye").value;
  const accessory = document.getElementById("cn-accessory").value;
  const archetype = document.getElementById("cn-archetype").value;
  const spName = document.getElementById("cn-spname").value.trim() || "Strike";
  const spType = document.getElementById("cn-sptype").value;

  const arch = ARCHETYPES[archetype];
  const stats = { hp: arch.hp, atk: arch.atk, spName, spDmg: arch.spDmg, spEffect: null };
  if (spType === "heal") { stats.spDmg = 0; stats.spEffect = "heal"; stats.spHeal = 18; }
  if (spType === "boost") { stats.spDmg = 0; stats.spEffect = "boost"; stats.spBoost = 5; }
  if (spType === "dodge") { stats.spEffect = "dodge"; }

  const id = "custom-" + crypto.randomUUID().slice(0, 8);
  const char = {
    id,
    name,
    icon,
    power: `${spName} — grants +1 streak.`,
    isCustom: true,
    accessory,
    eyeColor: eye,
    colors: { primary, secondary: shadeColor(primary, -55), legDark: shadeColor(primary, -75), accent },
    stats,
    use: null,
  };
  char.use = makeCustomUse(char);
  customChars.push(char);
  saveCustoms();
  charges[id] = (charges[id] ?? 0) + 1;
  saveCharges();
  renderCharacters();
  toast(`Created ${icon} ${name}!`);
  renderFighterPicker();
}

function makeCustomUse(char) {
  return () => {
    streak += 1;
    saveStreak();
    renderStreak(true);
    toast(`${char.icon} ${char.name} grants +1 streak!`);
  };
}

function endBattle(won, reason) {
  if (battle.over) return;
  battle.over = true;
  battle.won = won;
  detachInput();
  savePlaytime();
  const isTimeout = reason === "timeout";
  const actionsEl = document.getElementById("bt-actions");
  if (actionsEl) {
    const headline = isTimeout
      ? `<div class="battle-result lose">⏰ Time's up!</div>
         <p style="text-align:center;font-size:13px;color:#a1a1a6;margin:-4px 0 8px">
           Daily 5 min limit reached — come back tomorrow.
         </p>`
      : `<div class="battle-result ${won ? "win" : "lose"}">${won ? "Victory!" : "Defeated"}</div>`;
    const buttonLabel = isTimeout ? "Close" : "Back to roster";
    actionsEl.innerHTML = `
      ${headline}
      <button type="button" class="single" id="bt-back">${buttonLabel}</button>
    `;
    document.getElementById("bt-back").addEventListener("click", isTimeout ? closeBattle : renderFighterPicker);
  }
  if (won && !isTimeout) {
    charges[battle.char.id] = (charges[battle.char.id] ?? 0) + 1;
    saveCharges();
    renderCharacters();
  }
  if (!isTimeout) {
    const loserSide = won ? "enemy" : "player";
    const loserWrap = document.getElementById(`bt-${loserSide}-wrap`);
    if (loserWrap) loserWrap.classList.add("faint");
  }
}

render();
