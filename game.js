// Universal math helpers so both old & new break_eternity.js versions work
const D = (val) => (typeof Decimal !== "undefined" ? new Decimal(val) : Number(val));
const dAdd = (a, b) => (a.add ? a.add(b) : a.plus ? a.plus(b) : a + b);
const dSub = (a, b) => (a.sub ? a.sub(b) : a.minus ? a.minus(b) : a - b);
const dMul = (a, b) => (a.mul ? a.mul(b) : a.times ? a.times(b) : a * b);
const dDiv = (a, b) => (a.div ? a.div(b) : a.divide ? a.divide(b) : a / b);
const dPow = (a, b) => (a.pow ? a.pow(b) : Math.pow(a, b));
const dLt = (a, b) => (a.lt ? a.lt(b) : a < b);
const dGte = (a, b) => (a.gte ? a.gte(b) : a >= b);
const dGt = (a, b) => (a.gt ? a.gt(b) : a > b);
const dFloor = (a) => (a.floor ? a.floor() : Math.floor(a));
const dSqrt = (a) => (a.sqrt ? a.sqrt() : Math.sqrt(a));

// Core Game State
let game = {
  squares: D(0),
  totalSquares: D(0),
  squareCores: D(0),
  upgrades: [
    { id: "cursor", name: "Mini Square", desc: "Adds +1 base Click Power.", baseCost: D(15), costMult: D(1.5), owned: D(0), type: "click", power: D(1) },
    { id: "auto1", name: "Square Bot", desc: "Generates +2 Squares per second.", baseCost: D(50), costMult: D(1.4), owned: D(0), type: "sps", power: D(2) },
    { id: "torch", name: "Torch Square", desc: "CodeTorch energy! +15 Squares per second.", baseCost: D(350), costMult: D(1.45), owned: D(0), type: "sps", power: D(15) },
    { id: "companion", name: "Companion Cube", desc: "Adds +25 base Click Power.", baseCost: D(1200), costMult: D(1.6), owned: D(0), type: "click", power: D(25) },
    { id: "factory", name: "Square Factory", desc: "Mass-produces +120 Squares per second.", baseCost: D(5000), costMult: D(1.5), owned: D(0), type: "sps", power: D(120) },
    { id: "celestial", name: "Celestial Grid", desc: "Harnesses cosmic geometry for +1,500 SPS.", baseCost: D(50000), costMult: D(1.55), owned: D(0), type: "sps", power: D(1500) }
  ]
};

function formatNum(num) {
  num = D(num);
  if (dLt(num, 1000)) return dFloor(num).toString();
  if (dLt(num, 1e6)) return dFloor(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return num.toExponential(2).replace("+", "");
}

function getPrestigeMult() {
  return dAdd(D(1), dMul(game.squareCores, 0.25));
}

function getClickPower() {
  let base = D(1);
  game.upgrades.forEach(u => {
    if (u.type === "click") base = dAdd(base, dMul(u.power, u.owned));
  });
  return dMul(base, getPrestigeMult());
}

function getSPS() {
  let sps = D(0);
  game.upgrades.forEach(u => {
    if (u.type === "sps") sps = dAdd(sps, dMul(u.power, u.owned));
  });
  return dMul(sps, getPrestigeMult());
}

function getUpgradeCost(u) {
  return dFloor(dMul(u.baseCost, dPow(u.costMult, u.owned)));
}

function getPrestigeGain() {
  if (dLt(game.squares, 1e9)) return D(0);
  return dFloor(dSqrt(dDiv(game.squares, 1e9)));
}

function clickSquare() {
  const gain = getClickPower();
  game.squares = dAdd(game.squares, gain);
  game.totalSquares = dAdd(game.totalSquares, gain);
  updateUI();
}

function buyUpgrade(index) {
  const u = game.upgrades[index];
  const cost = getUpgradeCost(u);
  if (dGte(game.squares, cost)) {
    game.squares = dSub(game.squares, cost);
    u.owned = dAdd(u.owned, 1);
    renderShop();
    updateUI();
  }
}

function doPrestige() {
  const gain = getPrestigeGain();
  if (dLt(gain, 1)) return;
  game.squareCores = dAdd(game.squareCores, gain);
  game.squares = D(0);
  game.upgrades.forEach(u => { u.owned = D(0); });
  renderShop();
  updateUI();
  saveGame();
}

function renderShop() {
  const list = document.getElementById("upgrades-list");
  list.innerHTML = "";
  game.upgrades.forEach((u, index) => {
    const cost = getUpgradeCost(u);
    const btn = document.createElement("button");
    btn.className = "upgrade-card";
    btn.id = `upg-btn-${index}`;
    btn.disabled = dLt(game.squares, cost);
    btn.onclick = () => buyUpgrade(index);
    btn.innerHTML = `
      <div class="upgrade-info">
        <h4>${u.name}</h4>
        <p>${u.desc}</p>
      </div>
      <div class="upgrade-meta">
        <span class="upgrade-cost">${formatNum(cost)}</span>
        <span class="upgrade-owned">Owned: ${u.owned.toString()}</span>
      </div>
    `;
    list.appendChild(btn);
  });
}

function updateUI() {
  document.getElementById("squares-count").textContent = formatNum(game.squares);
  document.getElementById("sps-count").textContent = formatNum(getSPS());
  document.getElementById("click-power").textContent = formatNum(getClickPower());

  const pGain = getPrestigeGain();
  const pBtn = document.getElementById("prestige-btn");
  document.getElementById("prestige-points").textContent = formatNum(game.squareCores);
  document.getElementById("prestige-mult").textContent = getPrestigeMult().toFixed(2);

  if (dGt(pGain, 0)) {
    pBtn.disabled = false;
    pBtn.innerHTML = `Dimension Shift! (+<span id="prestige-gain">${formatNum(pGain)}</span> Square Cores)`;
  } else {
    pBtn.disabled = true;
    pBtn.innerHTML = `Need 1.00e9 Squares (+<span id="prestige-gain">0</span> Square Cores)`;
  }

  game.upgrades.forEach((u, index) => {
    const btn = document.getElementById(`upg-btn-${index}`);
    if (btn) btn.disabled = dLt(game.squares, getUpgradeCost(u));
  });
}

function saveGame() {
  const saveData = {
    squares: game.squares.toString(),
    totalSquares: game.totalSquares.toString(),
    squareCores: game.squareCores.toString(),
    owned: game.upgrades.map(u => u.owned.toString())
  };
  localStorage.setItem("squareClickerSave", JSON.stringify(saveData));
}

function loadGame() {
  const raw = localStorage.getItem("squareClickerSave");
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    game.squares = D(data.squares || 0);
    game.totalSquares = D(data.totalSquares || 0);
    game.squareCores = D(data.squareCores || 0);
    if (Array.isArray(data.owned)) {
      data.owned.forEach((val, i) => {
        if (game.upgrades[i]) game.upgrades[i].owned = D(val || 0);
      });
    }
  } catch (e) {
    console.error("Failed to load save:", e);
  }
}

document.getElementById("main-square").addEventListener("click", clickSquare);
document.getElementById("prestige-btn").addEventListener("click", doPrestige);
document.getElementById("save-btn").addEventListener("click", () => { saveGame(); alert("Game saved!"); });
document.getElementById("export-btn").addEventListener("click", () => {
  saveGame();
  prompt("Copy your save string:", btoa(localStorage.getItem("squareClickerSave")));
});
document.getElementById("import-btn").addEventListener("click", () => {
  const code = prompt("Paste your save string:");
  if (!code) return;
  try {
    const decoded = atob(code);
    JSON.parse(decoded);
    localStorage.setItem("squareClickerSave", decoded);
    loadGame();
    renderShop();
    updateUI();
    alert("Save imported!");
  } catch (e) {
    alert("Invalid save code!");
  }
});
document.getElementById("reset-btn").addEventListener("click", () => {
  if (confirm("Are you sure you want to completely wipe your save?")) {
    localStorage.removeItem("squareClickerSave");
    location.reload();
  }
});

let lastTime = Date.now();
setInterval(() => {
  const now = Date.now();
  const dt = (now - lastTime) / 1000;
  lastTime = now;
  const sps = getSPS();
  if (dGt(sps, 0)) {
    const gain = dMul(sps, dt);
    game.squares = dAdd(game.squares, gain);
    game.totalSquares = dAdd(game.totalSquares, gain);
  }
  updateUI();
}, 50);

setInterval(saveGame, 10000);

loadGame();
renderShop();
updateUI();
