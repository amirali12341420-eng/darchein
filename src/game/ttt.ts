/**
 * Tic-tac-toe (دوز) between the player and Darchein on a 3x3 board.
 * Darchein plays well but not perfectly: she sometimes misses a block, so the player can win.
 */
export type Mark = '' | 'cat' | 'you';
export type Board = Mark[];

const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

/** Rules proposed to the owner, waiting for approval. */
export const tttRules = { winCoins: 5, drawCoins: 2, paidWinsPerDay: 3, blockChance: 0.75 } as const;

export function emptyBoard(): Board {
  return Array.from({ length: 9 }, () => '' as Mark);
}

/** The winner and the winning line, 'draw' when the board is full, or null while the game goes on. */
export function outcome(board: Board): { winner: 'cat' | 'you' | 'draw'; line: number[] } | null {
  for (const line of lines) {
    const [a, b, c] = line as [number, number, number];
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return { winner: board[a] as 'cat' | 'you', line };
  }
  return board.every(Boolean) ? { winner: 'draw', line: [] } : null;
}

function completing(board: Board, mark: Mark): number | undefined {
  for (const line of lines) {
    const marks = line.map((i) => board[i]);
    if (marks.filter((m) => m === mark).length === 2 && marks.includes('')) return line[marks.indexOf('')];
  }
  return undefined;
}

/** Darchein's move: win if she can, usually block, else centre, corners, then sides. */
export function catMove(board: Board, random = Math.random): number {
  const win = completing(board, 'cat');
  if (win !== undefined) return win;
  const block = completing(board, 'you');
  if (block !== undefined && random() < tttRules.blockChance) return block;
  const free = board.map((m, i) => (m ? -1 : i)).filter((i) => i >= 0);
  if (board[4] === '') return 4;
  const corners = [0, 2, 6, 8].filter((i) => board[i] === '');
  const pool = corners.length && random() < 0.7 ? corners : free;
  return pool[Math.floor(random() * pool.length)] ?? free[0] ?? 0;
}

const storageKey = 'darchein:ttt:v1';

/** Coins for a result; wins pay only the first few times each day. */
export function tttReward(result: 'cat' | 'you' | 'draw', day: string): { coins: number; bond: number } {
  if (result === 'cat') return { coins: 0, bond: 0 };
  if (result === 'draw') return { coins: tttRules.drawCoins, bond: 0 };
  let saved = { day: '', wins: 0 };
  try {
    saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') ?? saved;
  } catch {
    // first game
  }
  const wins = saved.day === day ? saved.wins : 0;
  try {
    localStorage.setItem(storageKey, JSON.stringify({ day, wins: wins + 1 }));
  } catch {
    // this visit only
  }
  return wins < tttRules.paidWinsPerDay ? { coins: tttRules.winCoins, bond: 1 } : { coins: 0, bond: 0 };
}
