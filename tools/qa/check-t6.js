// Checks GPT's T6 fixes: the unopened chest can be reopened from Today, and leaving tic-tac-toe mid-move
// leaves no cat move behind in the next game. Returns what it saw; also fails on page errors.
async page => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.evaluate(() => {
    for (const k of Object.keys(localStorage)) if (k.startsWith('darchein:')) localStorage.removeItem(k);
    localStorage.setItem('darchein:profile:v1', JSON.stringify({ name: 'دارچین', createdAt: Date.now() - 86400000 }));
    for (const k of ['coach', 'coach-bath', 'first-meal']) localStorage.setItem(`darchein:${k}:v1`, 'done');
  });
  await page.reload();
  await page.waitForFunction(() => !document.querySelector('#loading'), null, { timeout: 30000 });
  await page.waitForTimeout(800);
  // a returning player: today's chest not taken yet
  await page.evaluate(() => {
    const pet = JSON.parse(localStorage.getItem('darchein:pet:v1'));
    pet.bonusDay = '';
    localStorage.setItem('darchein:pet:v1', JSON.stringify(pet));
    localStorage.removeItem('darchein:chest:v1');
  });
  await page.reload();
  await page.waitForFunction(() => !document.querySelector('#loading'), null, { timeout: 30000 });
  await page.waitForTimeout(1600);
  const out = {};
  out.chestOpenedAtStart = await page.evaluate(() => document.querySelector('#chest').open);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelector('#tasks-button').click());
  await page.waitForTimeout(300);
  out.todayChestButtonShown = await page.evaluate(() => !document.querySelector('#tasks-chest-button').hidden);
  await page.evaluate(() => document.querySelector('#tasks-chest-button').click());
  await page.waitForTimeout(300);
  out.chestReopened = await page.evaluate(() => document.querySelector('#chest').open);
  await page.evaluate(() => document.querySelector('#chest-box').click());
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  // tic-tac-toe: move, then quit while the cat is thinking, then start again
  await page.evaluate(() => { window.__quiet = true; [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'بازی').click(); });
  await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelector('#ttt-button').click());
  await page.waitForTimeout(1500);
  await page.evaluate(() => { const free = [...document.querySelectorAll('.ttt-cell')].find((c) => !c.querySelector('img')); free?.click(); });
  await page.waitForTimeout(100);
  await page.evaluate(() => [...document.querySelectorAll('.ttt-tray button')].find((b) => b.textContent.includes('بسه'))?.click());
  await page.waitForTimeout(300);
  await page.evaluate(() => { [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'بازی').click(); });
  await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelector('#ttt-button').click());
  await page.waitForTimeout(2000);
  out.marksInFreshGame = await page.evaluate(() => document.querySelectorAll('.ttt-cell img').length);
  out.errors = errors;
  return out;
}
