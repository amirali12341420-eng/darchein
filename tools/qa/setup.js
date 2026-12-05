async page => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    for (const k of Object.keys(localStorage)) localStorage.removeItem(k);
    localStorage.setItem('darchein:profile:v1', JSON.stringify({ name: 'دارچین', createdAt: Date.now() - 3 * 86400000 }));
    for (const k of ['coach', 'coach-bath', 'first-meal']) localStorage.setItem(`darchein:${k}:v1`, 'done');
  });
  await page.reload();
  await page.waitForFunction(() => !document.querySelector('#loading'), null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  for (const d of await page.$$('dialog[open]')) await d.evaluate((x) => x.close());
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'qa-full.png' });
  return 'ready';
}
