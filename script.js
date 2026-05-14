'use strict';

// ── Constants ──────────────────────────────────────────────
const WINNING_COMBOS = [
  [0,1,2],[3,4,5],[6,7,8], // rows
  [0,3,6],[1,4,7],[2,5,8], // cols
  [0,4,8],[2,4,6]          // diagonals
];

// ── State ──────────────────────────────────────────────────
let board        = Array(9).fill(null); // null | 'X' | 'O'
let gameActive   = true;
let playerTurn   = true; // true = human (X), false = cpu (O)
let scores       = { player: 0, cpu: 0, draw: 0 };

// ── DOM Refs ───────────────────────────────────────────────
const cells       = document.querySelectorAll('.cell');
const statusText  = document.getElementById('status-text');
const statusDot   = document.getElementById('status-dot');
const scorePlayer = document.getElementById('score-player');
const scoreCpu    = document.getElementById('score-cpu');
const scoreDraw   = document.getElementById('score-draw');
const scoreCardX  = document.getElementById('score-x');
const scoreCardO  = document.getElementById('score-o');
const restartBtn  = document.getElementById('restart-btn');

// ── Init ───────────────────────────────────────────────────
cells.forEach(cell => cell.addEventListener('click', onCellClick));
restartBtn.addEventListener('click', resetGame);
updateScorePanel();

// ── Handlers ──────────────────────────────────────────────
function onCellClick(e) {
  const idx = parseInt(e.currentTarget.dataset.index);
  if (!gameActive || !playerTurn || board[idx]) return;

  placeMarker(idx, 'X');
  const result = checkResult();
  if (result) { endGame(result); return; }

  playerTurn = false;
  setStatus('CPU THINKING...', 'cpu');
  lockBoard();

  // Slight delay so it feels like the CPU "thinks"
  setTimeout(() => {
    const cpuIdx = getBestMove();
    placeMarker(cpuIdx, 'O');
    const cpuResult = checkResult();
    if (cpuResult) { endGame(cpuResult); return; }

    playerTurn = true;
    unlockBoard();
    setStatus('YOUR TURN — MAKE A MOVE', 'player');
  }, 420);
}

// ── Board Helpers ──────────────────────────────────────────
function placeMarker(idx, mark) {
  board[idx] = mark;
  const cell = cells[idx];
  cell.textContent = mark;
  cell.classList.add(mark.toLowerCase(), 'taken');
}

function lockBoard() {
  cells.forEach(c => { if (!c.classList.contains('taken')) c.classList.add('locked'); });
}

function unlockBoard() {
  cells.forEach(c => c.classList.remove('locked'));
}

// ── AI Logic ──────────────────────────────────────────────
/**
 * Priority:
 * 1. Win  — find a move that makes O win immediately
 * 2. Block — find a move that stops X from winning
 * 3. Random — pick a random available cell
 */
function getBestMove() {
  // 1. Try to win
  const winMove = findWinningMove('O');
  if (winMove !== -1) return winMove;

  // 2. Block player
  const blockMove = findWinningMove('X');
  if (blockMove !== -1) return blockMove;

  // 3. Prefer center, then corners, then edges
  const preferred = [4, 0, 2, 6, 8, 1, 3, 5, 7];
  for (const idx of preferred) {
    if (!board[idx]) return idx;
  }

  // Fallback (shouldn't reach here)
  return getRandomMove();
}

function findWinningMove(mark) {
  for (const [a, b, c] of WINNING_COMBOS) {
    const combo = [board[a], board[b], board[c]];
    const markCount  = combo.filter(v => v === mark).length;
    const emptyCount = combo.filter(v => v === null).length;
    if (markCount === 2 && emptyCount === 1) {
      if (!board[a]) return a;
      if (!board[b]) return b;
      if (!board[c]) return c;
    }
  }
  return -1;
}

function getRandomMove() {
  const available = board.map((v, i) => v === null ? i : -1).filter(i => i !== -1);
  return available[Math.floor(Math.random() * available.length)];
}

// ── Win / Draw Detection ──────────────────────────────────
function checkResult() {
  for (const combo of WINNING_COMBOS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[b] === board[c]) {
      return { winner: board[a], combo };
    }
  }
  if (board.every(v => v !== null)) return { winner: null };
  return null;
}

// ── End Game ──────────────────────────────────────────────
function endGame(result) {
  gameActive = false;
  unlockBoard();
  cells.forEach(c => c.classList.add('locked'));

  if (result.winner) {
    result.combo.forEach(i => cells[i].classList.add('winner'));
    const isPlayer = result.winner === 'X';
    if (isPlayer) { scores.player++; } else { scores.cpu++; }
    updateScorePanel();
    setStatus(isPlayer ? '🏆 YOU WIN!' : '🤖 CPU WINS!', isPlayer ? 'player' : 'cpu');
    setTimeout(() => showOverlay(result.winner, false), 700);
  } else {
    scores.draw++;
    updateScorePanel();
    setStatus('⬜ IT\'S A DRAW!', 'draw');
    setTimeout(() => showOverlay(null, true), 700);
  }
}

// ── UI Helpers ────────────────────────────────────────────
function setStatus(msg, type) {
  statusText.textContent = msg;
  statusDot.className = 'status-indicator';
  if (type === 'cpu')    statusDot.classList.add('cpu');
  if (type === 'draw')   statusDot.classList.add('draw');
  if (type === 'player') { /* default cyan */ }
  if (type === 'win')    statusDot.classList.add('win');
}

function updateScorePanel() {
  scorePlayer.textContent = scores.player;
  scoreCpu.textContent    = scores.cpu;
  scoreDraw.textContent   = scores.draw;
}

function showOverlay(winner, isDraw) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay';

  let boxClass, emoji, title, sub;
  if (isDraw) {
    boxClass = 'draw';
    emoji    = '🤝';
    title    = 'DRAW!';
    sub      = 'Nobody wins this time...';
  } else if (winner === 'X') {
    boxClass = 'win-x';
    emoji    = '🏆';
    title    = 'YOU WIN!';
    sub      = 'Excellent strategy!';
  } else {
    boxClass = 'win-o';
    emoji    = '🤖';
    title    = 'CPU WINS!';
    sub      = 'The machine prevails.';
  }

  overlay.innerHTML = `
    <div class="overlay-box ${boxClass}">
      <div class="overlay-emoji">${emoji}</div>
      <div class="overlay-title">${title}</div>
      <div class="overlay-sub">${sub}</div>
      <button class="btn-restart" style="margin-top:8px" id="overlay-restart">
        <span class="btn-icon">↺</span> PLAY AGAIN
      </button>
    </div>
  `;

  document.body.appendChild(overlay);
  overlay.querySelector('#overlay-restart').addEventListener('click', () => {
    overlay.remove();
    resetGame();
  });
  overlay.addEventListener('click', e => {
    if (e.target === overlay) { overlay.remove(); resetGame(); }
  });
}

// ── Reset ─────────────────────────────────────────────────
function resetGame() {
  board       = Array(9).fill(null);
  gameActive  = true;
  playerTurn  = true;

  cells.forEach(cell => {
    cell.textContent = '';
    cell.className   = 'cell';
  });

  scoreCardX.classList.remove('active-x', 'active-o');
  scoreCardO.classList.remove('active-x', 'active-o');
  setStatus('YOUR TURN — MAKE A MOVE', 'player');
}
