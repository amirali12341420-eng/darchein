// Run on a clean development session after setup.js at 390×844.
async page => {
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const napPhase = phase => page.waitForFunction(
    value => document.querySelector('.game-room').dataset.lapNap === value, phase,
  );
  const settled = () => page.waitForFunction(() => !document.querySelector('.game-room').dataset.busy);
  const energyValue = () => page.locator('#energy').evaluate(progress => progress.value);

  await page.addInitScript(() => {
    const clock = Date.now.bind(Date);
    window.qaLapTimeOffset = 0;
    window.__quiet = true;
    Date.now = () => clock() + window.qaLapTimeOffset;
  });
  const seed = async (energy, bond) => {
    await page.evaluate(async ({ energy, bond }) => {
      const { loadPet, savePet } = await import('/src/game/feeding.ts');
      const now = new Date().getTime();
      savePet({ ...loadPet(now), energy, bond, energyAt: now, asleep: false });
    }, { energy, bond });
    await page.reload();
    await page.locator('#loading').waitFor({ state: 'detached' });
  };

  const ruleResults = await page.evaluate(async () => {
    const { canLapNap, refillLapNapEnergy, lapNapDuration } = await import('/src/game/lap-nap.ts');
    const { loadPet } = await import('/src/game/feeding.ts');
    const now = Date.now();
    const pet = { ...loadPet(now), energy: 29, bond: 20, energyAt: now, asleep: false };
    return {
      eligibleAtIdleBoundary: canLapNap(pet, 'kitchen', now - 10_000, now, null),
      blocksShortIdle: !canLapNap(pet, 'kitchen', now - 9_999, now, null),
      blocksEnergyBoundary: !canLapNap({ ...pet, energy: 30 }, 'kitchen', now - 10_000, now, null),
      blocksLowBond: !canLapNap({ ...pet, bond: 19 }, 'kitchen', now - 10_000, now, null),
      blocksSleep: !canLapNap({ ...pet, asleep: true }, 'bedroom', now - 10_000, now, null),
      blocksBath: !canLapNap(pet, 'bathroom', now - 10_000, now, null),
      blocksCooldown: !canLapNap(pet, 'kitchen', now - 10_000, now, now - 20 * 60_000 + 1),
      allowsCooldownBoundary: canLapNap(pet, 'bedroom', now - 10_000, now, now - 20 * 60_000),
      capsRefillWithoutBedSleep: (() => {
        const rested = refillLapNapEnergy(pet, now, now + 2 * lapNapDuration);
        return rested.energy === 59 && !rested.asleep;
      })(),
    };
  });
  assert(Object.values(ruleResults).every(Boolean), JSON.stringify(ruleResults));

  // Exercise the real idle loop from an old save without the nap key.
  await seed(22, 24);
  await page.evaluate(() => {
    game.scene.scenes[0].setEvening(false, 0);
    window.qaLapTimeOffset += 16_000;
    window.__quiet = false;
  });
  await napPhase('resting');
  await page.evaluate(() => { window.__quiet = true; });
  await page.screenshot({ path: 'lap-nap-resting-kitchen.png' });
  const savedWhileResting = await page.evaluate(() => ({
    asleep: JSON.parse(localStorage.getItem('darchein:pet:v1')).asleep,
    cooldownAt: JSON.parse(localStorage.getItem('darchein:lap-nap:v1')),
  }));
  assert(!savedWhileResting.asleep && savedWhileResting.cooldownAt > 0, 'Nap must save cooldown separately from bed sleep');

  await page.locator('#camera-button').click();
  await page.waitForFunction(async () => {
    const { listPhotos } = await import('/src/game/album.ts');
    return (await listPhotos()).some(photo => photo.caption === 'چرت روی پا' && photo.image.size > 0);
  });
  await page.evaluate(() => { window.qaLapTimeOffset += 7_000; });
  await page.waitForFunction(() => document.querySelector('#energy').value > 22);

  const touchPosition = await page.evaluate(() => {
    const scene = game.scene.scenes[0];
    const cat = scene.lapNapCatCentre();
    const canvas = game.canvas.getBoundingClientRect();
    return {
      x: canvas.left + cat.x / 720 * canvas.width,
      y: canvas.top + (cat.y + 260) / 1160 * canvas.height,
    };
  });
  const touch = await page.context().newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [touchPosition] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await settled();
  assert(await page.locator('.game-room').getAttribute('data-lap-nap') === null, 'Touch should end the nap');

  // Care and room input are replayed once the scene returns to its normal pose.
  await page.evaluate(() => { window.previewLapNap(); });
  await napPhase('resting');
  await page.locator('#food-toggle').click();
  await settled();
  assert(await page.locator('#food-toggle').getAttribute('aria-expanded') === 'true', 'Food shelf should open after waking');
  await page.locator('#food-toggle').click();
  await page.evaluate(() => { window.previewLapNap(); });
  await page.locator('[data-room="bedroom"]').click();
  await settled();
  await page.waitForFunction(() => document.querySelector('.game-room').dataset.room === 'bedroom');

  // The reduced-motion variant rests in a still pose and can finish normally.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    game.scene.scenes[0].setEvening(true, 0);
    window.previewLapNap();
  });
  await napPhase('resting');
  await page.waitForFunction(() => {
    const pose = game.scene.scenes[0].lapNapPose;
    return pose.scaleX === pose.scaleY;
  });
  await page.screenshot({ path: 'lap-nap-resting-bedroom-reduced.png' });
  const before = await energyValue();
  await page.evaluate(() => { window.qaLapTimeOffset += 181_000; });
  await settled();
  assert((await energyValue()) >= Math.min(100, before + 30), 'Nap should apply the bed refill rate through the time cap');

  await seed(99, 24);
  await page.evaluate(() => { window.previewLapNap(); });
  await napPhase('resting');
  await page.evaluate(() => { window.qaLapTimeOffset += 7000; });
  await settled();
  assert(await energyValue() === 100, 'Nap should end at full energy');

  await seed(22, 24);
  await page.evaluate(() => { window.previewLapNap(); });
  await napPhase('resting');
  await page.reload();
  await page.locator('#loading').waitFor({ state: 'detached' });
  assert(await page.locator('.game-room').getAttribute('data-room') === 'kitchen', 'Reload during a lap nap must leave the kitten awake in the kitchen');
  assert(await page.locator('.game-room').getAttribute('data-lap-nap') === null, 'Reload must not restore a lap pose');

  return { ...ruleResults, idleLoop: true, albumPhoto: true, touchWake: true, careReplay: true, roomReplay: true, reducedMotion: true, timeCap: true, energyCap: true, reload: true };
}
