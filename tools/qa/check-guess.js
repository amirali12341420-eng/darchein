// Plays one round of the guessing game and saves guess-check.png; returns whether the message bar shows the result.
async page => {
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'بازی').click());
  await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#guess-button').click());
  await page.waitForTimeout(5500);
  await page.evaluate(() => document.querySelector('button[data-paw]')?.click());
  await page.waitForTimeout(3500);
  await page.screenshot({ path: 'guess-check.png' });
  return await page.evaluate(() => {
    const bar = document.querySelector('#room-feedback');
    return [getComputedStyle(bar).display, bar.textContent];
  });
}
