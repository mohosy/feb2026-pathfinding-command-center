const rows = 16;
const cols = 28;

const gridEl = document.getElementById("grid");
const visitedCountEl = document.getElementById("visitedCount");
const pathCountEl = document.getElementById("pathCount");
const statusEl = document.getElementById("status");
const speedEl = document.getElementById("speed");

let mode = "start";
let start = { r: 2, c: 3 };
let end = { r: 12, c: 23 };
let walls = new Set();
let cells = [];
let running = false;

function key(r, c) {
  return `${r},${c}`;
}

function createGrid() {
  gridEl.innerHTML = "";
  cells = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.r = r;
      cell.dataset.c = c;
      cell.addEventListener("mousedown", () => editCell(r, c));
      cells.push(cell);
      gridEl.appendChild(cell);
    }
  }
  paint();
}

function paint(visited = new Set(), path = new Set()) {
  cells.forEach((cell) => {
    const r = Number(cell.dataset.r);
    const c = Number(cell.dataset.c);
    cell.className = "cell";
    const k = key(r, c);

    if (walls.has(k)) cell.classList.add("wall");
    if (visited.has(k)) cell.classList.add("seen");
    if (path.has(k)) cell.classList.add("path");
    if (r === start.r && c === start.c) cell.className = "cell start";
    if (r === end.r && c === end.c) cell.className = "cell end";
  });
}

function editCell(r, c) {
  if (running) return;
  const k = key(r, c);
  if (mode === "start") {
    if (r === end.r && c === end.c) return;
    start = { r, c };
    walls.delete(k);
  } else if (mode === "end") {
    if (r === start.r && c === start.c) return;
    end = { r, c };
    walls.delete(k);
  } else if (mode === "wall") {
    if ((r === start.r && c === start.c) || (r === end.r && c === end.c)) return;
    walls.add(k);
  } else if (mode === "erase") {
    walls.delete(k);
  }
  paint();
}

function heuristic(a, b) {
  return Math.abs(a.r - b.r) + Math.abs(a.c - b.c);
}

function neighbors(node) {
  const deltas = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ];
  return deltas
    .map(([dr, dc]) => ({ r: node.r + dr, c: node.c + dc }))
    .filter((n) => n.r >= 0 && n.r < rows && n.c >= 0 && n.c < cols && !walls.has(key(n.r, n.c)));
}

function reconstruct(cameFrom, current) {
  const path = [];
  let k = key(current.r, current.c);
  while (cameFrom.has(k)) {
    path.push(k);
    k = cameFrom.get(k);
  }
  path.push(key(start.r, start.c));
  return path.reverse();
}

async function runAStar() {
  if (running) return;
  running = true;
  statusEl.textContent = "Running";

  const open = [{ ...start }];
  const openSet = new Set([key(start.r, start.c)]);
  const cameFrom = new Map();

  const gScore = new Map();
  const fScore = new Map();
  gScore.set(key(start.r, start.c), 0);
  fScore.set(key(start.r, start.c), heuristic(start, end));

  const visited = new Set();

  while (open.length) {
    open.sort((a, b) => (fScore.get(key(a.r, a.c)) ?? Infinity) - (fScore.get(key(b.r, b.c)) ?? Infinity));
    const current = open.shift();
    const currentKey = key(current.r, current.c);
    openSet.delete(currentKey);

    if (current.r === end.r && current.c === end.c) {
      const route = reconstruct(cameFrom, current);
      const pathSet = new Set(route);
      paint(visited, pathSet);
      visitedCountEl.textContent = visited.size;
      pathCountEl.textContent = route.length;
      statusEl.textContent = "Path Found";
      running = false;
      return;
    }

    visited.add(currentKey);
    paint(visited);
    visitedCountEl.textContent = visited.size;

    neighbors(current).forEach((next) => {
      const nk = key(next.r, next.c);
      const tentativeG = (gScore.get(currentKey) ?? Infinity) + 1;
      if (tentativeG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, currentKey);
        gScore.set(nk, tentativeG);
        fScore.set(nk, tentativeG + heuristic(next, end));
        if (!openSet.has(nk)) {
          open.push(next);
          openSet.add(nk);
        }
      }
    });

    await new Promise((resolve) => setTimeout(resolve, 310 - Number(speedEl.value)));
  }

  statusEl.textContent = "No Path";
  pathCountEl.textContent = 0;
  running = false;
}

function randomWalls() {
  if (running) return;
  walls.clear();
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if ((r === start.r && c === start.c) || (r === end.r && c === end.c)) continue;
      if (Math.random() < 0.24) walls.add(key(r, c));
    }
  }
  paint();
  statusEl.textContent = "Randomized";
  visitedCountEl.textContent = 0;
  pathCountEl.textContent = 0;
}

function clearPath() {
  if (running) return;
  paint();
  visitedCountEl.textContent = 0;
  pathCountEl.textContent = 0;
  statusEl.textContent = "Ready";
}

function reset() {
  if (running) return;
  start = { r: 2, c: 3 };
  end = { r: 12, c: 23 };
  walls.clear();
  clearPath();
}

document.querySelectorAll("[data-mode]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-mode]").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    mode = btn.dataset.mode;
  });
});

document.getElementById("run").addEventListener("click", runAStar);
document.getElementById("randomize").addEventListener("click", randomWalls);
document.getElementById("clearPath").addEventListener("click", clearPath);
document.getElementById("reset").addEventListener("click", reset);

createGrid();
