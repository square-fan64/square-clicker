// Core Game State using break_eternity.js Decimal
let game = {
  squares: new Decimal(0),
  totalSquares: new Decimal(0),
  squareCores: new Decimal(0),
  upgrades: [
    {
      id: "cursor",
      name: "Mini Square",
      desc: "Adds +1 base Click Power.",
      baseCost: new Decimal(15),
      costMult: new Decimal(1.5),
      owned: new Decimal(0),
      type: "click",
      power: new Decimal(1)
    },
    {
      id: "auto1",
      name: "Square Bot",
      desc: "Generates +2 Squares per second.",
      baseCost: new Decimal(50),
      costMult: new Decimal(1.4),
      owned: new Decimal(0),
      type: "sps",
      power: new Decimal(2)
    },
    {
      id: "torch",
      name: "Torch Square",
      desc: "CodeTorch energy! +15 Squares per second.",
      baseCost: new Decimal(350),
      costMult: new Decimal(1.45),
      owned: new Decimal(0),
      type: "sps",
      power: new Decimal(15)
    },
    {
      id: "companion",
      name: "Companion Cube",
      desc: "Adds +25 base Click Power.",
      baseCost: new Decimal(1200),
      costMult: new Decimal(1.6),
      owned: new Decimal(0),
      type: "click",
      power: new Decimal(25)
    },
    {
      id: "factory",
      name: "Square Factory",
      desc: "Mass-produces +120 Squares per second.",
      baseCost: new Decimal(5000),
      costMult: new Decimal(1.5),
      owned: new Decimal(0),
      type: "sps",
      power: new Decimal(120)
    },
    {
      id: "celestial",
      name: "Celestial Grid",
      desc: "Harnesses cosmic geometry for +1,500 SPS.",
      baseCost: new Decimal(50000),
      costMult: new Decimal(1.55),
      owned: new Decimal(0),
      type: "sps",
      power: new Decimal(1500)
    }
  ]
};

// Format big numbers cleanly
function formatNum(num) {
  num = new Decimal(num);
  if (num.lt(1000)) return num.floor().toString();
  if (num.lt(1e6)) return num.floor().toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return num.toExponential(2).replace("+", "");
}

// Multipliers & Calculations
function getPrestigeMult() {
  // Each Square Core gives +25% boost
  return new Decimal(1).add(game.squareCores.mul(0.25));
}

function getClickPower() {
  let base = new Decimal(1);
  game.upgrades.forEach(u => {
    if (u.type === "click") {
      base = base.add(u.power.mul(u.owned));
    }
  });
  return base.mul(getPrestigeMult());
}

function getSPS() {
  let sps = new Decimal(0);
  game.upgrades.forEach(u => {
    if (u.type === "sps") {
      sps = sps.add(u.power.mul(u.owned));
    }
  });
  return sps.mul(getPrestigeMult());
}

function getUpgradeCost(u) {
  return u.baseCost.mul(u.costMult.pow(u.owned)).floor();
}

function getPrestigeGain() {
  if (game.squares.lt(1e9)) return new Decimal(0);
  return game.squares.div(1e9).sqrt().floor();
}

// Actions
function clickSquare() {
  const gain = getClickPower();
  game.squares = game.squares.add(gain);
  game.totalSquares = game.totalSquares.add(gain);
  updateUI();
}

function buyUpgrade(index) {
  const u = game.upgrades[index];
  const cost = getUpgradeCost(u);
  if (game.squares.gte(cost)) {
    game.squares = game.squares.sub(cost);
    u.owned = u.owned.add(1);
    renderShop();
    updateUI();
  }
}

function doPrestige() {
  const gain = getPrestigeGain();
  if (gain.lte(0)) return;
  game.squareCores = game.squareCores.add(gain);
  game.squares = new Decimal(0);
  game.upgrades.forEach(u => {
    u.owned = new Decimal(0);
  });
  renderShop();
  updateUI();
  saveGame();
}

// UI Rendering
function renderShop() {
  const list = document.getElementById("upgrades-list");
  list.innerHTML = "";

  game.upgrades.forEach((u, index) => {
    const cost = getUpgradeCost(u);
    const btn = document.createElement("button");
    btn.className = "upgrade-card";
    btn.id = `upg-btn-${index}`;
    btn.disabled = game.squares.lt(cost);
    btn.onclick = () => buyUpgrade(index);

    btn.innerHTML = `
      <div class="upgrade-info">
        <h4>${u.name}</h4>
        <p>${u.desc}</p>
      </div>
      <div class="upgrade-meta">
        <span class="upgrade-cost" id="upg-cost-${index}">${formatNum(cost)}</span>
        <span class="upgrade-owned" id="upg-owned-${index}">Owned: ${u.owned.toString()}</span>
      </div>
    `;
    list.appendChild(btn);
  });
}

function updateUI() {
  document.getElementById("squares-count").textContent = formatNum(game.squares);
  document.getElementById("sps-count").textContent = formatNum(getSPS());
  document.getElementById("click-power").textContent = formatNum(getClickPower());

  // Prestige UI
  const pGain = getPrestigeGain();
  const pBtn = document.getElementById("prestige-btn");
  document.getElementById("prestige-points").textContent = formatNum(game.squareCores);
  document.getElementById("prestige-mult").textContent = getPrestigeMult().toFixed(2);

  if (pGain.gt(0)) {
    pBtn.disabled = false;
    pBtn.innerHTML = `Dimension Shift! (+<span id="prestige-gain">${formatNum(pGain)}</span> Square Cores)`;
  } else {
    pBtn.disabled = true;
    pBtn.innerHTML = `Need 1.00e9 Squares (+<span id="prestige-gain">0</span> Square Cores)`;
  }

  // Update upgrade affordability without rebuilding DOM
  game.upgrades.forEach((u, index) => {
    const cost = getUpgradeCost(u);
    const btn = document.getElementById(`upg-btn-${index}`);
    if (btn) {
      btn.disabled = game.squares.lt(cost);
    }
  });
}

// Save / Load System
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
    game.squares = new Decimal(data.squares || 0);
    game.totalSquares = new Decimal(data.totalSquares || 0);
    game.squareCores = new Decimal(data.squareCores || 0);
    if (data.owned && Array.isArray(data.owned)) {
      data.owned.forEach((val, i) => {
        if (game.upgrades[i]) {
          game.upgrades[i].owned = new Decimal(val || 0);
        }
      });
    }
  } catch (e) {
    console.error("Failed to load save:", e);
  }
}

// Event Listeners
document.getElementById("main-square").addEventListener("click", clickSquare);
document.getElementById("prestige-btn").addEventListener("click", doPrestige);

document.getElementById("save-btn").addEventListener("click", () => {
  saveGame();
  alert("Game saved!");
});

document.getElementById("export-btn").addEventListener("click", () => {
  saveGame();
  const code = btoa(localStorage.getItem("squareClickerSave"));
  prompt("Copy your save string:", code);
});

document.getElementById("import-btn").addEventListener("click", () => {
  const code = prompt("Paste your save string:");
  if (!code) return;
  try {
    const decoded = atob(code);
    JSON.parse(decoded); // validate JSON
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

// Game Loop (20 ticks per second)
let lastTime = Date.now();
setInterval(() => {
  const now = Date.now();
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  const sps = getSPS();
  if (sps.gt(0)) {
    const gain = sps.mul(dt);
    game.squares = game.squares.add(gain);
    game.totalSquares = game.totalSquares.add(gain);
  }
  updateUI();
}, 50);

// Auto-save every 10 seconds
setInterval(saveGame, 10000);

// Init
loadGame();
renderShop();
updateUI();
