import Phaser from 'phaser';
import '@fontsource/vazirmatn/arabic-400.css';
import '@fontsource/vazirmatn/arabic-600.css';
import '@fontsource/vazirmatn/arabic-800.css';
import { KitchenScene, viewSize } from './game/KitchenScene';
import { feedingAssets } from './game/feeding-assets';
import { lines, pick } from './game/dialogue';
import { bathe, catchUp, foods, teasePet, giveMedicine, isSick, temperature, loadPet, offerFood, playBall, putToSleep, savePet, strokePet, wakeUp, type Food } from './game/feeding';
import { cleanName, defaultName, loadProfile, nameLimit, nameSuggestions, saveProfile, type Profile } from './game/profile';
import { badges as badgeList, checkBadges, count, type Badge, type Stat } from './game/achievements';
import { buy, catalog, dayKey, earnCoins, inUse, use, type CoinAction } from './game/shop';
import { canPlay, coinsPerHit, finishGame, guess, nextRound, rounds, startGame, type GuessGame, type Paw } from './game/guess';
import { dailyView, recordDaily, streakCap, streakStep, type DailyAction } from './game/daily';
import { canPlayGame, finishGame as finishMiniGame, games, type GameName } from './game/minigames';
import { maxSeconds as voiceSeconds, playAsKitten, startRecording, type Recording } from './game/voice';
import { catMove, completing, emptyBoard, outcome, tttReward, type Board } from './game/ttt';
import { chestRewards, chestToday, openChest } from './game/chest';
import { goldCentre, markNeedlePlayed, needlePlayedToday, needleRules, scoreStop } from './game/needle';
import { grow, growthPoints, growthProgress, growthStages, stageOf, type GrowthAction } from './game/growth';
import { collectGift, giftRules, giftText, loadGift, nextGift, recordGiftCare, type GiftKind } from './game/gift';
import { canLapNap, lapNapCaption, lapNapDuration, recordLapNap, refillLapNapEnergy } from './game/lap-nap';
import { addXp, countPet, daysTogether, levelReward, loadLevel, xpFor, xpToNext } from './game/level';
import { addPhoto, albumLimit, deletePhoto, firstGrowthPhoto, framePhoto, listPhotos, savePhoto, type Photo } from './game/album';
import { growthAlbumText, growthCard, loadPendingGrowthPhotos, storePendingGrowthPhotos } from './game/growth-album';
import { chime, chomp, click, coin, meow, miss as missSound, pauseSound, purr, setSound, shutter, soundOn, splash, unlockSound } from './game/sound';
import './style.css';

const gameRoom = document.querySelector<HTMLElement>('.game-room')!;
const foodOptions = document.querySelector<HTMLElement>('#food-options')!;
const feedback = document.querySelector<HTMLElement>('#room-feedback')!;
const fullness = document.querySelector<HTMLProgressElement>('#fullness')!;
const fullnessValue = document.querySelector<HTMLElement>('#fullness-value')!;
const bond = document.querySelector<HTMLElement>('#bond')!;
const energy = document.querySelector<HTMLProgressElement>('#energy')!;
const energyValue = document.querySelector<HTMLElement>('#energy-value')!;
const roomTabs = [...document.querySelectorAll<HTMLButtonElement>('.room-tab')];
const sleepTray = document.querySelector<HTMLElement>('.sleep-tray')!;
const foodTray = document.querySelector<HTMLElement>('.food-tray')!;
const playShelf = document.querySelector<HTMLElement>('#play-shelf')!;
const foodToggle = document.querySelector<HTMLButtonElement>('#food-toggle')!;
const playToggle = document.querySelector<HTMLButtonElement>('#play-toggle')!;
const kitchenDock = document.querySelector<HTMLElement>('.dock-kitchen')!;
const needRings = [...document.querySelectorAll<HTMLButtonElement>('.need-ring')];
const tasksDot = document.querySelector<HTMLElement>('#tasks-dot')!;
const levelNumber = document.querySelector<HTMLElement>('#level-number')!;
const xpFill = document.querySelector<HTMLElement>('#xp-fill')!;
/** Which shelf is open above the dock in the kitchen: food or play. */
let shelf: 'food' | 'play' | 'wardrobe' | null = null;
/** What the wardrobe is trying on Darchein, kept through refreshes until the wardrobe closes. */
let tryOnLook: { head?: string; neck?: string } | null = null;
const sleepButton = document.querySelector<HTMLButtonElement>('#sleep-button')!;
const bathTray = document.querySelector<HTMLElement>('.bath-tray')!;
const bathButton = document.querySelector<HTMLButtonElement>('#bath-button')!;
const clean = document.querySelector<HTMLProgressElement>('#clean')!;
const health = document.querySelector<HTMLProgressElement>('#health')!;
const healthValue = document.querySelector<HTMLElement>('#health-value')!;
const petLine = document.querySelector<HTMLElement>('#pet-line')!;
const teaseButton = document.querySelector<HTMLButtonElement>('#tease-button')!;
const thermometerButton = document.querySelector<HTMLButtonElement>('#thermometer-button')!;
const medicineButton = document.querySelector<HTMLButtonElement>('#medicine-button')!;
const cleanValue = document.querySelector<HTMLElement>('#clean-value')!;
const sleepLabel = document.querySelector<HTMLElement>('#sleep-label')!;
const petButton = document.querySelector<HTMLButtonElement>('#pet-button')!;
const ballButton = document.querySelector<HTMLButtonElement>('#ball-button')!;
const coinCount = document.querySelector<HTMLElement>('#coins')!;
const coinGain = document.querySelector<HTMLElement>('#coin-gain')!;
const wandButton = document.querySelector<HTMLButtonElement>('#wand-button')!;
const guessButton = document.querySelector<HTMLButtonElement>('#guess-button')!;
const laserButton = document.querySelector<HTMLButtonElement>('#laser-button')!;
const tttButton = document.querySelector<HTMLButtonElement>('#ttt-button')!;
const fishButton = document.querySelector<HTMLButtonElement>('#fish-button')!;
const talkButton = document.querySelector<HTMLButtonElement>('#talk-button')!;
const guessTray = document.querySelector<HTMLElement>('.guess-tray')!;
const guessScore = document.querySelector<HTMLElement>('#guess-score')!;
const guessPaws = [...document.querySelectorAll<HTMLButtonElement>('.guess-paw')];
const guessQuit = document.querySelector<HTMLButtonElement>('#guess-quit')!;
const shopButton = document.querySelector<HTMLButtonElement>('#shop-button')!;
const shop = document.querySelector<HTMLDialogElement>('#shop')!;
const shopList = document.querySelector<HTMLElement>('#shop-list')!;
const shopCoins = document.querySelector<HTMLElement>('#shop-coins')!;
const shopStatus = document.querySelector<HTMLElement>('#shop-status')!;
const badgesButton = document.querySelector<HTMLButtonElement>('#badges-button')!;
const badgesDialog = document.querySelector<HTMLDialogElement>('#badges')!;
const badgeListEl = document.querySelector<HTMLElement>('#badge-list')!;
const badgeToast = document.querySelector<HTMLElement>('#badge-toast')!;
const badgeArt = Object.values(import.meta.glob<string>('../assets/badges/badges.webp', { eager: true, query: '?url', import: 'default' }))[0] ?? '';
const badgeArt2 = Object.values(import.meta.glob<string>('../assets/badges/badges-2.webp', { eager: true, query: '?url', import: 'default' }))[0] ?? '';
const badgeArt3 = Object.values(import.meta.glob<string>('../assets/badges/badges-3.webp', { eager: true, query: '?url', import: 'default' }))[0] ?? '';
const thumbnails = import.meta.glob<string>('../assets/shop/*.webp', { eager: true, query: '?url', import: 'default' });
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const numberFormat = new Intl.NumberFormat('fa-IR');
const foodButtons: HTMLButtonElement[] = [];

let state = loadPet();
let profile: Profile | null = loadProfile();
let petName = profile?.name ?? defaultName;

/** Every message is written with the default name and shown with the chosen one. */
function say(text: string) {
  feedback.textContent = text.replaceAll(defaultName, petName);
}

/** The kitten's own words, as a subtitle under the scene. */
let lineTimer = 0;
let lastSpoken = Date.now();
/** Which way the kitten meows a line: cross for tease lines, sad when unwell, asking for idle wants. */
const angryLines = new Set<string>([...Object.values(lines.tease).flat(), ...lines.pet.sulking]);
const sadLines = new Set<string>([...lines.health.feverish, ...lines.health.weak, ...lines.idle.sick, ...lines.pet.sick, ...lines.ball.exhausted]);
const askLines = new Set<string>([...lines.idle.hungry, ...lines.idle.tired, ...lines.idle.dirty, ...lines.idle.bored, ...lines.talk.unheard]);
function speak(text: string) {
  if (!text) return;
  meow(angryLines.has(text) ? 'angry' : sadLines.has(text) ? 'sad' : askLines.has(text) ? 'ask' : 'happy');
  window.clearTimeout(lineTimer);
  const name = document.createElement('b');
  name.textContent = `${petName}: `;
  petLine.replaceChildren(name, text.replaceAll(defaultName, petName));
  petLine.hidden = false;
  petLine.style.animation = 'none';
  void petLine.offsetWidth;
  petLine.style.animation = '';
  lastSpoken = Date.now();
  lineTimer = window.setTimeout(() => { petLine.hidden = true; }, 3800);
}

function showName() {
  for (const element of document.querySelectorAll('.pet-name')) element.textContent = petName;
  document.title = `خونهٔ ${petName}`;
  sleepLabel.textContent = state.asleep ? 'بیدار کردن' : 'خوابوندن';
}
let ready = false;
let busy = false;
type Room = 'kitchen' | 'bedroom' | 'bathroom';
// A kitten that fell asleep last visit is still in its bed.
let room: Room = state.asleep ? 'bedroom' : 'kitchen';

for (const food of Object.values(foods)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'food-card';
  button.disabled = true;

  const art = document.createElement('span');
  art.className = 'food-art';
  art.setAttribute('aria-hidden', 'true');
  art.style.backgroundImage = `url(${feedingAssets.treats})`;
  art.style.backgroundPositionX = `${food.frame * 50}%`;

  const label = document.createElement('span');
  label.textContent = food.label;
  button.append(art, label);
  button.addEventListener('click', () => void giveFood(food, button));
  foodButtons.push(button);
  foodOptions.append(button);
}

function renderPet() {
  fullness.value = state.fullness;
  fullnessValue.textContent = `${numberFormat.format(state.fullness)}٪`;
  bond.textContent = numberFormat.format(state.bond);
  energy.value = state.energy;
  energyValue.textContent = `${numberFormat.format(state.energy)}٪`;
  clean.value = state.clean;
  cleanValue.textContent = `${numberFormat.format(state.clean)}٪`;
  health.value = state.health;
  healthValue.textContent = `${numberFormat.format(state.health)}٪`;
  if (isSick(state)) gameRoom.dataset.sick = 'true'; else delete gameRoom.dataset.sick;
  coinCount.textContent = numberFormat.format(state.coins);
  wandButton.hidden = !state.owned.includes('wand');
  bathTray.hidden = room !== 'bathroom';
  // the scene exists only once it has loaded
  if (ready) {
    kitchen.applyLook(state);
    if (tryOnLook && shelf === 'wardrobe') kitchen.dressKitten(tryOnLook);
    kitchen.setDirt(state.clean);
    kitchen.setSick(isSick(state) && !state.asleep);
  }
  showName();
  gameRoom.dataset.room = room;
  sleepTray.hidden = room !== 'bedroom';
  kitchenDock.hidden = room !== 'kitchen';
  if (room !== 'kitchen' && shelf !== 'wardrobe') shelf = null;
  foodTray.hidden = shelf !== 'food';
  playShelf.hidden = shelf !== 'play';
  document.querySelector<HTMLElement>('#wardrobe')!.hidden = shelf !== 'wardrobe';
  document.querySelector<HTMLElement>('#wardrobe-button')?.setAttribute('aria-expanded', String(shelf === 'wardrobe'));
  foodToggle.setAttribute('aria-expanded', String(shelf === 'food'));
  playToggle.setAttribute('aria-expanded', String(shelf === 'play'));
  const needs: Record<string, number> = { food: state.fullness, energy: state.energy, clean: state.clean, health: state.health };
  for (const ring of needRings) {
    const value = needs[ring.dataset.need ?? ''] ?? 0;
    ring.style.setProperty('--v', String(value));
    ring.toggleAttribute('data-low', value < 30);
  }
  tasksDot.hidden = dailyView().allDone;
  renderLevel();
  for (const tab of roomTabs) {
    tab.setAttribute('aria-pressed', String(tab.dataset.room === room));
    // While the kitten sleeps the home stays in the bedroom.
    tab.disabled = !ready || (state.asleep && tab.dataset.room !== 'bedroom');
  }
}

/** One interaction at a time: every control waits until the current one has played out. */
async function play(button: HTMLButtonElement, start: string, end: string, animation: () => Promise<void>, endLine = '', startLine = '') {
  busy = true;
  shelf = null;
  renderPet();
  gameRoom.dataset.busy = 'true';
  button.classList.add('control-selected');
  for (const control of controls()) control.setAttribute('aria-disabled', 'true');
  say(start);
  if (startLine) speak(startLine);

  try {
    await animation();
  } finally {
    busy = false;
    delete gameRoom.dataset.busy;
    button.classList.remove('control-selected');
    for (const control of controls()) control.removeAttribute('aria-disabled');
    renderPet();
    say(end);
    if (endLine) speak(endLine);
  }
}

function controls() {
  return [foodToggle, playToggle, petButton, ballButton, wandButton, guessButton, laserButton, fishButton, tttButton, talkButton, teaseButton, sleepButton, bathButton, thermometerButton, medicineButton, shopButton, badgesButton, ...roomTabs, ...foodButtons];
}

async function giveFood(food: Food, button: HTMLButtonElement) {
  if (!ready || busy) return;
  const before = catchUp(state);
  const result = offerFood(state, food);

  if (result.kind === 'full') {
    renderPet();
    say(result.message);
    speak(pick(lines.food.full));
    return;
  }
  const special = food === foods.salmon ? lines.food.salmon : food === foods.chicken ? lines.food.chicken : [];
  const foodLine = result.kind === 'refused' ? pick(lines.food.mint)
    : pick(before.fullness < 30 ? lines.food.hungry : before.fullness >= 80 ? lines.food.nearlyFull : [...lines.food.normal, ...special]);

  state = result.kind === 'eaten' ? progress(reward(result.state, 'feed'), 'fed') : result.state;
  savePet(state);
  await play(button, `دارچین داره ${food.label} رو بو می‌کشه…`, result.message,
    () => kitchen.feed(food, result.kind === 'eaten', reduceMotion.matches), foodLine);
  if (result.kind === 'eaten') {
    window.setTimeout(() => chomp(4), reduceMotion.matches ? 300 : 1500);
    daily('feed');
  }
}

petButton.addEventListener('click', () => {
  if (!ready || busy) return;
  const result = strokePet(state);
  state = result.sulking ? result.state : progress(reward(result.state, 'pet'));
  savePet(state);
  const line = result.sulking ? pick(lines.pet.sulking) : isSick(state) ? pick(lines.pet.sick)
    : pick(state.bond < 10 ? lines.pet.lowBond : state.bond < 30 ? lines.pet.midBond : lines.pet.highBond);
  if (!result.sulking) {
    window.setTimeout(() => purr(2.4), reduceMotion.matches ? 200 : 1700);
    daily('pet');
    countPet();
  }
  void play(petButton, 'دارچین داره میاد پیشت…', result.message, () => kitchen.pet(reduceMotion.matches), line);
});

teaseButton.addEventListener('click', () => {
  if (!ready || busy || room !== 'kitchen') return;
  const result = teasePet(state);
  state = result.state;
  savePet(state);
  const actions = { tail: 'دمش رو می‌کشی…', blow: 'تو صورتش فوت می‌کنی…', poke: 'سیخونکش می‌زنی…' };
  const line = pick(result.again ? lines.tease.again : lines.tease[result.kind]);
  void play(teaseButton, actions[result.kind], result.message, () => kitchen.tease(result.kind, reduceMotion.matches), line);
});

/** Counts an action toward badges and unlocks any badge that is now earned. */
function progress(next: typeof state, stat?: Stat) {
  const counted = stat ? count(next, stat) : next;
  const result = checkBadges(counted);
  if (result.unlocked.length > 0) {
    showBadgeToasts(result.unlocked);
    showCoinGain(result.unlocked.length * 10);
    result.state = gainXp(result.state, xpFor.badge * result.unlocked.length);
    // a keepsake photo for every new badge, taken once the moment is on screen
    const title = result.unlocked[0]?.title ?? '';
    window.setTimeout(() => void takePhoto(`نشان «${title}»`, true), 1200);
  }
  return result.state;
}

function badgeIcon(badge: Badge) {
  const art = document.createElement('span');
  art.className = 'badge-art';
  art.setAttribute('aria-hidden', 'true');
  // icons 0-11 are on the first sheet (4x3), 12-19 on the second (4x2), 20 onward on the third (one row of 4)
  const sheet = badge.icon >= 20 ? 3 : badge.icon >= 12 ? 2 : 1;
  const icon = badge.icon - (sheet === 3 ? 20 : sheet === 2 ? 12 : 0);
  art.style.backgroundImage = `url(${sheet === 3 ? badgeArt3 : sheet === 2 ? badgeArt2 : badgeArt})`;
  art.style.backgroundSize = sheet === 3 ? '400% 100%' : sheet === 2 ? '400% 200%' : '';
  art.style.backgroundPosition = `${(icon % 4) * (100 / 3)}% ${sheet === 3 ? 0 : Math.floor(icon / 4) * (sheet === 2 ? 100 : 50)}%`;
  return art;
}

const toastQueue: Badge[] = [];
function showBadgeToasts(earned: Badge[]) {
  toastQueue.push(...earned);
  if (badgeToast.hidden) nextToast();
}
function nextToast() {
  const badge = toastQueue.shift();
  if (!badge) {
    badgeToast.hidden = true;
    return;
  }
  badgeToast.replaceChildren(badgeIcon(badge), `نشان تازه: ${badge.title} · ۱۰ سکه`);
  badgeToast.hidden = false;
  chime();
  badgeToast.style.animation = 'none';
  void badgeToast.offsetWidth;
  badgeToast.style.animation = '';
  window.setTimeout(nextToast, 3300);
}

function renderBadges() {
  const earned = new Set(state.badges ?? []);
  document.querySelector<HTMLElement>('#badges-count')!.textContent = `${numberFormat.format(earned.size)} از ${numberFormat.format(badgeList.length)}`;
  badgeListEl.replaceChildren(...badgeList.map((badge) => {
    const card = document.createElement('article');
    card.className = 'badge-card';
    if (earned.has(badge.id)) card.dataset.earned = 'true';
    const { value, goal } = badge.progress(state);
    const title = document.createElement('strong');
    title.textContent = badge.title;
    const text = document.createElement('small');
    text.textContent = badge.description.replaceAll(defaultName, petName);
    const meter = document.createElement('span');
    meter.className = 'badge-meter';
    meter.setAttribute('role', 'img');
    meter.setAttribute('aria-label', `${numberFormat.format(Math.min(value, goal))} از ${numberFormat.format(goal)}`);
    const fill = document.createElement('span');
    fill.style.inlineSize = `${Math.min(100, (value / goal) * 100)}%`;
    meter.append(fill);
    card.append(badgeIcon(badge), title, text, meter);
    return card;
  }));
}

badgesButton.addEventListener('click', () => {
  if (!ready || busy) return;
  renderBadges();
  badgesDialog.showModal();
});
document.querySelector<HTMLButtonElement>('#badges-close')!.addEventListener('click', () => badgesDialog.close());
badgesDialog.addEventListener('click', (event) => { if (event.target === badgesDialog) badgesDialog.close(); });

/** Coins for a care action, shown rising next to the coin counter. */
function reward(next: typeof state, action: CoinAction) {
  const result = earnCoins(next, action);
  if (result.earned <= 0) return result.state;
  showCoinGain(result.earned);
  return gainXp(result.state, xpFor.care);
}

/** XP toward Darchein's next level; a new level pays coins and gets a note at the top. */
function gainXp(next: typeof state, amount: number) {
  const { gained } = addXp(amount);
  if (gained.length === 0) {
    renderLevel();
    return next;
  }
  const paid = { ...next, coins: next.coins + gained.length * levelReward };
  for (const level of gained) showNote(`🎉 ${petName} رسید به سطح ${numberFormat.format(level)}! ${numberFormat.format(levelReward)} سکه جایزه`);
  window.setTimeout(() => showCoinGain(gained.length * levelReward), 400);
  chime();
  renderLevel(true);
  return paid;
}

function renderLevel(bump = false) {
  const level = loadLevel();
  levelNumber.textContent = numberFormat.format(level.level);
  xpFill.style.inlineSize = `${Math.round((level.xp / xpToNext(level.level)) * 100)}%`;
  if (bump) {
    levelNumber.classList.remove('bump');
    void levelNumber.offsetWidth;
    levelNumber.classList.add('bump');
  }
}

function showCoinGain(amount: number) {
  coin();
  flyCoins(Math.min(5, 2 + Math.floor(amount / 5)));
  coinGain.textContent = `+${numberFormat.format(amount)}`;
  coinGain.classList.remove('show');
  void coinGain.offsetWidth;
  coinGain.classList.add('show');
}

/** The ball goes where the player taps the floor, or to a random spot from the button. */
function throwBall(target?: number, wand = false) {
  if (!ready || busy || room !== 'kitchen') return;
  const result = playBall(state);
  state = result.kind === 'played' ? progress(reward(result.state, wand ? 'wand' : 'ball'), wand ? 'wand' : 'ball') : result.state;
  if (result.kind === 'played' && !wand) daily('ball');
  if (result.kind === 'played' && wand) { growUp('wand'); fulfillWish('play'); recordGiftCare(); }
  savePet(state);
  if (result.kind === 'tired') {
    void play(ballButton, 'دارچین خمیازه می‌کشه…', result.message, () => kitchen.yawn(reduceMotion.matches), pick(lines.ball.exhausted));
    return;
  }
  if (result.kind === 'sick') {
    say(result.message);
    speak(pick(lines.idle.sick));
    return;
  }
  const playLine = wand ? pick(lines.wand)
    : pick(state.energy >= 60 ? lines.ball.energetic : state.energy >= 30 ? lines.ball.normal : lines.ball.tiring);
  if (wand) {
    void play(wandButton, 'چوب پَر رو تکون می‌دی…', result.message.replace('پرید، توپ رو گرفت و برات برگردوند!', 'پرید و پَرها رو گرفت!'), () => kitchen.playWand(reduceMotion.matches), playLine);
    return;
  }
  void play(ballButton, 'توپ داره قل می‌خوره…', result.message, () => kitchen.playBall(target, reduceMotion.matches), playLine);
}

wandButton.addEventListener('click', () => throwBall(undefined, true));

/** «گل یا پوچ»: five rounds, two coins for each right guess, one bond point for finishing. */
let guessGame: GuessGame | null = null;
let guessWaiting = false;

function lockControls(locked: boolean) {
  for (const control of controls()) {
    if (locked) control.setAttribute('aria-disabled', 'true'); else control.removeAttribute('aria-disabled');
  }
}

function renderGuess() {
  if (!guessGame) return;
  guessScore.textContent = `دور ${numberFormat.format(guessGame.round)} از ${numberFormat.format(rounds)} · درست: ${numberFormat.format(guessGame.hits)}`;
  for (const button of guessPaws) button.disabled = !guessWaiting;
  guessQuit.disabled = !guessWaiting;
}

async function hideRound() {
  guessWaiting = false;
  renderGuess();
  say('دارچین داره گل رو پشتش قایم می‌کنه…');
  await kitchen.hideFlower(reduceMotion.matches);
  guessWaiting = true;
  renderGuess();
  say('گل تو کدوم دستشه؟');
}

guessButton.addEventListener('click', async () => {
  if (!ready || busy || room !== 'kitchen') return;
  const check = canPlay(state);
  state = check.state;
  if (!check.ok) {
    renderPet();
    say(check.message);
    if (isSick(state)) speak(pick(lines.idle.sick));
    return;
  }
  busy = true;
  gameRoom.dataset.busy = 'true';
  gameRoom.dataset.guess = 'true';
  lockControls(true);
  guessGame = startGame();
  guessWaiting = false;
  guessTray.hidden = false;
  renderGuess();
  say('دارچین داره میاد وسط آشپزخونه…');
  await kitchen.startGuess(reduceMotion.matches);
  speak(pick(lines.guess.start));
  await hideRound();
});

async function pickPaw(paw: Paw) {
  if (!guessGame || !guessWaiting) return;
  guessWaiting = false;
  const flower = guessGame.flower;
  const result = guess(guessGame, state, paw);
  guessGame = result.game;
  state = result.state;
  savePet(state);
  if (result.hit) {
    showCoinGain(coinsPerHit);
    daily('guessHit');
    state = gainXp(state, xpFor.guessHit);
    savePet(state);
  } else missSound();
  renderGuess();
  renderPet();
  speak(pick(result.hit ? lines.guess.hit : lines.guess.miss));
  say(result.hit ? `آفرین! گل تو همین دستش بود. ${numberFormat.format(coinsPerHit)} سکه گرفتی.` : 'پوچ بود! گل تو اون یکی دستش بود.');
  await kitchen.reveal(paw, flower, reduceMotion.matches);
  if (result.over) {
    await endGuess(true);
    return;
  }
  guessGame = nextRound(guessGame);
  await hideRound();
}

async function endGuess(finished: boolean) {
  const hits = guessGame?.hits ?? 0;
  guessWaiting = false;
  renderGuess();
  if (finished) {
    recordGiftCare();
    state = progress(finishGame(state));
    if (hits === rounds) state = progress(count(state, 'guessPerfect'));
    savePet(state);
  }
  await kitchen.endGuess(reduceMotion.matches);
  guessGame = null;
  guessTray.hidden = true;
  delete gameRoom.dataset.guess;
  busy = false;
  delete gameRoom.dataset.busy;
  lockControls(false);
  renderPet();
  say(finished
    ? `بازی تموم شد: ${numberFormat.format(hits)} از ${numberFormat.format(rounds)} درست حدس زدی و یه صمیمیت هم گرفتی.`
    : `بازی رو نصفه ول کردی. ${numberFormat.format(hits)} بار درست حدس زدی.`);
  if (finished) speak(pick(lines.guess.end));
}

for (const button of guessPaws) button.addEventListener('click', () => void pickPaw(button.dataset.paw as Paw));
guessQuit.addEventListener('click', () => { if (guessGame && guessWaiting) void endGuess(false); });

/** Cards are rebuilt after every purchase so prices, buttons and coins stay in step. */
function renderShop() {
  shopCoins.textContent = numberFormat.format(state.coins);
  shopList.replaceChildren();
  const sections = [['wear', 'پوشیدنی'], ['toy', 'اسباب‌بازی'], ['decor', 'دکور']] as const;
  for (const [kind, title] of sections) {
    const heading = document.createElement('h3');
    heading.textContent = title;
    const grid = document.createElement('div');
    grid.className = 'shop-grid';
    for (const entry of catalog.filter((c) => c.kind === kind)) {
      const card = document.createElement('article');
      card.className = 'shop-card';
      const owned = state.owned.includes(entry.id);
      if (owned && inUse(state, entry.id)) card.dataset.inUse = 'true';
      let art: HTMLElement;
      if (entry.swatch) {
        art = document.createElement('span');
        art.className = 'swatch';
        art.style.background = entry.swatch;
        art.setAttribute('aria-hidden', 'true');
      } else {
        const image = document.createElement('img');
        image.src = thumbnails[`../assets/shop/${entry.id}.webp`] ?? '';
        image.alt = '';
        art = image;
      }
      const name = document.createElement('strong');
      name.textContent = entry.label;
      const note = document.createElement('small');
      note.textContent = entry.note.replaceAll(defaultName, petName);
      const action = document.createElement('button');
      action.type = 'button';
      if (!owned) {
        action.textContent = `خرید · ${numberFormat.format(entry.price)} سکه`;
        action.disabled = state.coins < entry.price;
        if (action.disabled) action.textContent = `${numberFormat.format(entry.price)} سکه · کمه`;
      } else {
        action.classList.add('owned');
        const on = inUse(state, entry.id);
        action.textContent = entry.kind === 'wear' ? (on ? 'درآوردن' : 'پوشوندن')
          : entry.kind === 'decor' ? (on ? 'برداشتن' : 'گذاشتن تو خونه')
          : entry.id === 'wand' ? 'خریده شده' : (on ? 'برگشت به قبلی' : 'استفاده');
        action.disabled = entry.id === 'wand';
      }
      action.addEventListener('click', () => {
        const wasWorn = entry.slot ? state.worn[entry.slot] === entry.id : false;
        const result = owned ? use(state, entry.id) : buy(state, entry.id);
        state = progress(result.state);
        // a newly worn item gets a comment once the shop closes
        if (entry.slot && !wasWorn && state.worn[entry.slot] === entry.id) {
          pendingLine = pick(entry.id === 'hat' ? [...lines.wear.any, ...lines.wear.hat] : lines.wear.any);
        }
        savePet(state);
        renderPet();
        renderShop();
        shopStatus.textContent = result.message.replaceAll(defaultName, petName);
      });
      card.append(art, name, note, action);
      grid.append(card);
    }
    shopList.append(heading, grid);
  }
}

shopButton.addEventListener('click', () => {
  if (!ready || busy) return;
  state = catchUp(state);
  shopStatus.textContent = '';
  renderShop();
  shop.showModal();
});
let pendingLine = '';
shop.addEventListener('close', () => {
  if (pendingLine) speak(pendingLine);
  pendingLine = '';
});
document.querySelector<HTMLButtonElement>('#shop-close')!.addEventListener('click', () => shop.close());
shop.addEventListener('click', (event) => { if (event.target === shop) shop.close(); });

for (const tab of roomTabs) {
  tab.addEventListener('click', () => {
    const next = tab.dataset.room as Room;
    if (!ready || busy || next === room) return;
    room = next;
    const names = { kitchen: 'آشپزخونه', bedroom: 'اتاق خواب', bathroom: 'حموم' };
    const hints = {
      kitchen: 'دارچین رو نوازش کن، باهاش توپ‌بازی کن یا یه خوراکی بهش بده.',
      bedroom: 'تخت دارچین اینجاست. وقتی خسته شد بخوابونش.',
      bathroom: 'لگن آب آماده‌ست. وقتی دارچین خاکی شد حمومش کن.',
    };
    void play(tab, `داریم می‌ریم ${names[next]}…`, hints[next], () => kitchen.goToRoom(next, reduceMotion.matches));
  });
}

sleepButton.addEventListener('click', () => {
  if (!ready || busy || room !== 'bedroom') return;
  if (state.asleep) {
    const result = wakeUp(state);
    recordGiftCare();
    state = progress(reward(result.state, 'wake'));
    savePet(state);
    void play(sleepButton, 'چراغ‌ها روشن می‌شن…', result.message, () => kitchen.wake(reduceMotion.matches),
      pick(state.energy >= 90 ? lines.sleep.wakeRested : lines.sleep.wakeTired));
  } else {
    const sleepLine = pick(catchUp(state).energy < 30 ? lines.sleep.exhausted : lines.sleep.napping);
    const result = putToSleep(state);
    state = progress(result.state, 'slept');
    savePet(state);
    daily('sleep');
    void play(sleepButton, 'دارچین داره می‌ره تو تختش…', result.message, () => kitchen.sleep(reduceMotion.matches), sleepLine);
  }
});

function careAllowed() {
  if (!ready || busy || room !== 'bedroom') return false;
  if (state.asleep) {
    say('دارچین خوابه. اول بیدارش کن.');
    return false;
  }
  return true;
}

thermometerButton.addEventListener('click', () => {
  if (!careAllowed()) return;
  state = catchUp(state);
  const reading = temperature(state);
  const healthLine = pick(state.health < 40 ? lines.health.feverish : state.health < 70 ? lines.health.weak : lines.health.healthy);
  void play(thermometerButton, 'دماسنج رو کنار گوش دارچین می‌ذاری…', reading.message,
    () => kitchen.takeTemperature(reading.degrees, reduceMotion.matches), healthLine);
});

medicineButton.addEventListener('click', () => {
  if (!careAllowed()) return;
  const result = giveMedicine(state);
  state = result.kind === 'given' ? progress(result.state, 'medicine') : result.state;
  savePet(state);
  if (result.kind !== 'given') {
    renderPet();
    say(result.message);
    if (result.kind === 'not-needed') speak(pick(lines.health.noMedicine));
    return;
  }
  recordGiftCare();
  void play(medicineButton, 'چند قطره دارو برای دارچین…', result.message, () => kitchen.giveMedicine(reduceMotion.matches), pick(lines.health.medicine));
});

bathButton.addEventListener('click', () => {
  if (!ready || busy || room !== 'bathroom') return;
  const before = catchUp(state);
  const bathLine = pick(before.clean < 30 ? lines.bath.filthy : before.clean >= 70 ? lines.bath.alreadyClean : lines.bath.normal);
  const result = bathe(state);
  state = progress(reward(result.state, 'bath'), 'bathed');
  daily('bath');
  savePet(state);
  window.setTimeout(() => splash(), reduceMotion.matches ? 100 : 1800);
  window.setTimeout(() => splash(), reduceMotion.matches ? 300 : 4200);
  void play(bathButton, 'دارچین داره می‌ره تو لگن…', result.message, () => kitchen.bath(reduceMotion.matches), pick(lines.bath.towel), bathLine);
});

const welcome = document.querySelector<HTMLDialogElement>('#welcome')!;
const welcomeForm = document.querySelector<HTMLFormElement>('#welcome-form')!;
const welcomeTitle = document.querySelector<HTMLElement>('#welcome-title')!;
const welcomeText = document.querySelector<HTMLElement>('#welcome-text')!;
const welcomeStart = document.querySelector<HTMLButtonElement>('#welcome-start')!;
const nameInput = document.querySelector<HTMLInputElement>('#pet-name-input')!;
const nameError = document.querySelector<HTMLElement>('#name-error')!;
const suggestionGroup = document.querySelector<HTMLElement>('#name-suggestions')!;

for (const suggestion of nameSuggestions) {
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.textContent = suggestion;
  chip.addEventListener('click', () => {
    nameInput.value = suggestion;
    markSuggestion();
    nameError.textContent = '';
  });
  suggestionGroup.append(chip);
}

function markSuggestion() {
  for (const chip of suggestionGroup.querySelectorAll('button')) chip.setAttribute('aria-pressed', String(chip.textContent === cleanName(nameInput.value)));
}

/** First visit: a welcome and a name. Later: the same form renames the pet. */
function askForName() {
  const firstVisit = profile === null;
  welcomeTitle.textContent = firstVisit ? 'یه بچه‌گربهٔ کوچولو اومده پیشت!' : 'اسم تازه';
  welcomeText.hidden = !firstVisit;
  welcomeStart.textContent = firstVisit ? 'بریم!' : 'ذخیره';
  nameInput.value = firstVisit ? '' : petName;
  nameInput.maxLength = nameLimit + 4;
  nameError.textContent = '';
  markSuggestion();
  welcome.showModal();
}

nameInput.addEventListener('input', () => { markSuggestion(); nameError.textContent = ''; });

welcomeForm.addEventListener('submit', (event) => {
  const name = cleanName(nameInput.value);
  if (!name) {
    event.preventDefault();
    nameError.textContent = nameInput.value.trim() ? `اسم حداکثر ${new Intl.NumberFormat('fa-IR').format(nameLimit)} حرف باشه.` : 'یه اسم بنویس یا یکی از پیشنهادها رو انتخاب کن.';
    nameInput.focus();
    return;
  }
  const firstVisit = profile === null;
  profile = { name, createdAt: profile?.createdAt ?? Date.now() };
  saveProfile(profile);
  petName = name;
  showName();
  if (!busy) say(firstVisit ? `سلام ${name}! خوش اومدی به خونهٔ جدیدت.` : `از این به بعد اسمش ${name}ه.`);
});

// The first visit cannot be dismissed without a name.
welcome.addEventListener('cancel', (event) => { if (profile === null) event.preventDefault(); });
document.querySelector<HTMLButtonElement>('#rename-button')!.addEventListener('click', askForName);

showName();
if (profile === null) askForName();

// Energy keeps changing while the page is open, so the meter is refreshed every few seconds.
window.setInterval(() => {
  if (busy) return;
  state = catchUp(state);
  renderPet();
  idleTalk();
}, 3000);

/** Now and then, while nothing is happening, the kitten mentions whatever it needs most. */
function idleTalk() {
  if (!ready || state.asleep || document.querySelector('dialog[open]') || Date.now() - lastSpoken < 30_000) return;
  const needs = [
    isSick(state) && lines.idle.sick,
    state.fullness < 25 && lines.idle.hungry,
    state.energy < 20 && lines.idle.tired,
    state.clean < 30 && lines.idle.dirty,
  ].filter((need): need is NonNullable<typeof need> & readonly string[] => Boolean(need));
  if (needs[0]) speak(pick(needs[0]));
  else if (Date.now() - lastSpoken > 90_000) speak(pick(lines.idle.bored));
}

ballButton.addEventListener('click', () => throwBall());

renderPet();
savePet(state);
window.addEventListener('focus', () => {
  if (busy) return;
  state = catchUp(state);
  renderPet();
});

const loadingScreen = document.querySelector<HTMLElement>('#loading')!;
const loadingFill = document.querySelector<HTMLElement>('#loading-fill')!;
const kitchen = new KitchenScene({
  onLoadProgress(value) {
    loadingFill.style.inlineSize = `${Math.round(value * 100)}%`;
  },
  onReady() {
    ready = true;
    loadingFill.style.inlineSize = '100%';
    window.setTimeout(() => loadingScreen.classList.add('done'), reduceMotion.matches ? 0 : 350);
    window.setTimeout(() => loadingScreen.remove(), 1200);
    for (const control of controls()) control.disabled = false;
    kitchen.setStill(reduceMotion.matches);
    kitchen.restore(room, state.asleep);
    renderPet();
    say(state.asleep
      ? 'دارچین هنوز خوابه. هر وقت خواستی بیدارش کن.'
      : 'دارچین رو نوازش کن، باهاش توپ‌بازی کن یا یه خوراکی بهش بده.');
    // real evening: lamp-lit rooms from 19:00 to 6:00, checked every minute
    const isEvening = () => { const h = new Date().getHours(); return h >= 19 || h < 6; };
    kitchen.setEvening(isEvening(), 0);
    kitchen.setGrowth(growthStages[stageOf(growthPoints())]!.size);
    window.setInterval(() => kitchen.setEvening(isEvening()), 60_000);
    // the daily bonus now comes from the chest; a save that already took today's flat bonus skips it
    if (availableChest()) window.setTimeout(showChest, reduceMotion.matches ? 0 : 900);
  },
  onFloorTap(x) {
    throwBall(x);
  },
  onPawTap(paw) {
    void pickPaw(paw);
  },
  canTouch() {
    return ready && !busy && !gameRoom.dataset.game && !gameRoom.dataset.guess && !state.asleep;
  },
  onTouchStart() {
    kittenTouched = true;
    lastActivity = Date.now();
  },
  onLapNapTouch() {
    kittenTouched = true;
    lapNap?.wake.abort();
  },
  onStroke(distance) {
    fingerPet(distance);
  },
  onBoop() {
    meow('ask');
    speak(pick(lines.touch.boop));
    tutorialDid('boop');
  },
  onTickle() {
    meow('happy');
    speak(pick(lines.touch.tickle));
  },
  onScrubbed() {
    tutorialDid('scrub');
    if (!busy && room === 'bathroom') bathButton.click();
  },
  onLoadError() {
    loadingScreen.remove();
    say('تصویرهای آشپزخونه باز نشدن. صفحه رو دوباره باز کن.');
  },
});

reduceMotion.addEventListener('change', () => kitchen.setStill(reduceMotion.matches));

const game = new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'room-view',
  ...viewSize,
  backgroundColor: '#e8dcc2',
  scene: [kitchen],
  // the view fills the width; on a short screen the wall at the top is what gets cut
  scale: { mode: Phaser.Scale.WIDTH_CONTROLS_HEIGHT, autoCenter: Phaser.Scale.NO_CENTER },
  audio: { noAudio: true },
});

// The room can change size without a window resize, e.g. when the phone's toolbar moves.
new ResizeObserver(() => game.scale.refresh()).observe(gameRoom);

// Lets a browser test step the animation frame by frame.
if (import.meta.env.DEV) Object.assign(window, { game });
if (import.meta.hot) import.meta.hot.dispose(() => game.destroy(true));

// Sound: iPhone only plays audio after a tap, buttons give a soft click, and the speaker button turns it all off.
const soundButton = document.querySelector<HTMLButtonElement>('#sound-button')!;
function showSoundButton() {
  soundButton.classList.toggle('muted', !soundOn());
  soundButton.setAttribute('aria-pressed', String(soundOn()));
}
showSoundButton();
document.addEventListener('pointerdown', () => unlockSound(), { capture: true });
document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target.closest('button') : null;
  if (target && target !== soundButton && !target.disabled && !target.hasAttribute('aria-disabled')) click();
}, { capture: true });
soundButton.addEventListener('click', () => {
  unlockSound();
  setSound(!soundOn());
  showSoundButton();
});
document.addEventListener('visibilitychange', () => pauseSound(document.hidden));

// Photo album: the camera button frames the scene and keeps it on this device.
const cameraButton = document.querySelector<HTMLButtonElement>('#camera-button')!;
const cameraFlash = document.querySelector<HTMLElement>('#camera-flash')!;
const albumButton = document.querySelector<HTMLButtonElement>('#album-button')!;
const albumDialog = document.querySelector<HTMLDialogElement>('#album')!;
const albumGrid = document.querySelector<HTMLElement>('#album-grid')!;
const albumCount = document.querySelector<HTMLElement>('#album-count')!;
const albumEmpty = document.querySelector<HTMLElement>('#album-empty')!;
const growthCompare = document.querySelector<HTMLButtonElement>('#growth-compare')!;
const growthAlbumStatus = document.querySelector<HTMLElement>('#growth-album-status')!;
growthCompare.textContent = growthAlbumText.title;
const photoView = document.querySelector<HTMLDialogElement>('#photo-view')!;
const photoImage = document.querySelector<HTMLImageElement>('#photo-image')!;
const photoCaption = document.querySelector<HTMLElement>('#photo-caption')!;
const photoShare = document.querySelector<HTMLButtonElement>('#photo-share')!;
const photoDelete = document.querySelector<HTMLButtonElement>('#photo-delete')!;
let photoUrls: string[] = [];
let shownPhoto: Photo | null = null;
let hasFirstGrowthPhoto = false;
let savingGrowthPhoto = false;
let growthAlbumFull = false;
const pendingGrowthPhotos = loadPendingGrowthPhotos();

async function saveGrowthPhotos() {
  if (!ready || busy || shelf || savingGrowthPhoto || growthAlbumFull || state.asleep || document.hidden
    || document.querySelector('dialog[open]') || tutorialOpen()) return;
  if (hasFirstGrowthPhoto && pendingGrowthPhotos.size === 0) return;
  const scene = document.querySelector<HTMLCanvasElement>('#room-view canvas');
  if (!scene) return;
  savingGrowthPhoto = true;
  try {
    if (!hasFirstGrowthPhoto) {
      const first = await firstGrowthPhoto(await framePhoto(scene, petName, growthAlbumText.first), growthAlbumText.first);
      hasFirstGrowthPhoto = Boolean(first);
      if (!first) { growthAlbumFull = true; return; }
    }
    if (busy || shelf || state.asleep || document.hidden || document.querySelector('dialog[open]') || tutorialOpen()) return;
    for (const stage of pendingGrowthPhotos) {
      const caption = growthStages[stage]!.name;
      const photo = await savePhoto(await framePhoto(scene, petName, caption), caption, { stage });
      if (!photo) { growthAlbumFull = true; break; }
      pendingGrowthPhotos.delete(stage);
      storePendingGrowthPhotos(pendingGrowthPhotos);
      if (busy || document.hidden || document.querySelector('dialog[open]')) break;
    }
  } catch {
    // The local album can become available again after it is reopened.
    growthAlbumFull = true;
  } finally {
    savingGrowthPhoto = false;
  }
}
window.setInterval(() => void saveGrowthPhotos(), 1000);

async function takePhoto(caption = '', automatic = false, photoLine?: string) {
  const scene = document.querySelector<HTMLCanvasElement>('#room-view canvas');
  if (!ready || !scene) return;
  if (!automatic && !caption && gameRoom.dataset.lapNap === 'resting') caption = lapNapCaption;
  try {
    const image = await framePhoto(scene, petName, caption.replaceAll(defaultName, petName));
    const saved = await addPhoto(image, caption.replaceAll(defaultName, petName));
    if (!saved) {
      if (!automatic) say(`آلبوم پره (${numberFormat.format(albumLimit)} عکس). چندتا رو پاک کن تا جا باز بشه.`);
      return;
    }
    shutter();
    cameraFlash.classList.remove('show');
    void cameraFlash.offsetWidth;
    cameraFlash.classList.add('show');
    if (!automatic && !busy) say('عکس توی آلبوم ذخیره شد.');
    if (!automatic) speak(photoLine ?? pick(lines.photo));
    daily('photo');
  } catch {
    if (!automatic) say('عکس ذخیره نشد. دوباره امتحان کن.');
  }
}
cameraButton.addEventListener('click', () => {
  const gift = giftPhoto;
  if (gift) {
    void takePhoto(giftText.caption[gift], false, pick(giftText.photo[gift]));
  } else {
    void takePhoto();
  }
});


async function renderAlbum(openId?: number) {
  for (const url of photoUrls) URL.revokeObjectURL(url);
  photoUrls = [];
  const photos = await listPhotos().catch(() => [] as Photo[]);
  let newPhoto: { photo: Photo; url: string } | undefined;
  albumGrid.replaceChildren(...photos.map((photo) => {
    const url = URL.createObjectURL(photo.image);
    photoUrls.push(url);
    if (photo.id === openId) newPhoto = { photo, url };
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', photo.caption || 'عکس');
    const img = document.createElement('img');
    img.src = url;
    img.alt = '';
    button.append(img);
    button.addEventListener('click', () => openPhoto(photo, url));
    return button;
  }));
  albumCount.textContent = `${numberFormat.format(photos.length)} عکس`;
  albumEmpty.hidden = photos.length > 0;
  growthCompare.disabled = photos.length >= albumLimit;
  if (newPhoto && albumDialog.open) openPhoto(newPhoto.photo, newPhoto.url);
}

function openPhoto(photo: Photo, url: string) {
  shownPhoto = photo;
  photoImage.src = url;
  photoCaption.textContent = photo.caption;
  photoDelete.textContent = 'پاک کردن';
  delete photoDelete.dataset.confirm;
  photoView.showModal();
}

albumButton.addEventListener('click', () => {
  growthAlbumFull = false;
  growthAlbumStatus.hidden = true;
  void renderAlbum();
  albumDialog.showModal();
});
growthCompare.addEventListener('click', async () => {
  const scene = document.querySelector<HTMLCanvasElement>('#room-view canvas');
  if (!scene || !ready || growthCompare.disabled) return;
  growthCompare.disabled = true;
  growthAlbumStatus.hidden = true;
  const time = Date.now();
  const name = petName;
  const stage = growthStages[stageOf(growthPoints())]!.name;
  try {
    const snapshot = await framePhoto(scene, name, '');
    const first = await firstGrowthPhoto(snapshot, growthAlbumText.first);
    const image = first && await growthCard(first, { image: snapshot, time }, name, daysTogether(time), stage);
    const saved = image && await savePhoto(image, growthAlbumText.title, { kind: 'comparison' }, time);
    if (!saved) throw new Error('Album full');
    await renderAlbum(saved.id);
  } catch {
    growthAlbumStatus.textContent = 'عکس ذخیره نشد. دوباره امتحان کن.';
    growthAlbumStatus.hidden = false;
    await renderAlbum();
  }
});
document.querySelector<HTMLButtonElement>('#album-close')!.addEventListener('click', () => albumDialog.close());
albumDialog.addEventListener('click', (event) => { if (event.target === albumDialog) albumDialog.close(); });
document.querySelector<HTMLButtonElement>('#photo-close')!.addEventListener('click', () => photoView.close());
photoView.addEventListener('click', (event) => { if (event.target === photoView) photoView.close(); });

photoShare.addEventListener('click', async () => {
  if (!shownPhoto) return;
  const type = shownPhoto.image.type || 'image/jpeg';
  const extension = type === 'image/png' ? 'png' : 'jpg';
  const file = new File([shownPhoto.image], `darchein-${shownPhoto.id}.${extension}`, { type });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: petName });
      return;
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return;
  }
  // no share sheet: download it (on iPhone this opens the photo, where a long press saves it)
  const link = document.createElement('a');
  link.href = photoImage.src;
  link.download = file.name;
  link.click();
});

// Deleting needs a second tap, so a photo is never lost by accident.
photoDelete.addEventListener('click', async () => {
  if (!shownPhoto) return;
  if (!photoDelete.dataset.confirm) {
    photoDelete.dataset.confirm = 'yes';
    photoDelete.textContent = 'مطمئنی؟ پاکش کن';
    return;
  }
  const deletedStage = shownPhoto.stage;
  await deletePhoto(shownPhoto.id).catch(() => undefined);
  growthAlbumFull = false;
  if (deletedStage === 0) hasFirstGrowthPhoto = false;
  photoView.close();
  void renderAlbum();
});

// Daily tasks: counted as things happen, paid at once, with a small note at the top of the screen.
const taskToast = document.querySelector<HTMLElement>('#task-toast')!;
const tasksDialog = document.querySelector<HTMLDialogElement>('#tasks')!;
const taskList = document.querySelector<HTMLElement>('#task-list')!;
const streakRow = document.querySelector<HTMLElement>('#streak-row')!;
const streakCount = document.querySelector<HTMLElement>('#streak-count')!;
const noteQueue: string[] = [];
function showNote(text: string) {
  noteQueue.push(text);
  if (taskToast.hidden) nextNote();
}
function nextNote() {
  const text = noteQueue.shift();
  if (!text) {
    taskToast.hidden = true;
    return;
  }
  taskToast.textContent = text;
  taskToast.hidden = false;
  taskToast.style.animation = 'none';
  void taskToast.offsetWidth;
  taskToast.style.animation = '';
  window.setTimeout(nextNote, 2600);
}

function daily(action: DailyAction, by = 1) {
  afterCare(action);
  const result = recordDaily(action, by);
  if (result.coins <= 0) return;
  state = gainXp({ ...state, coins: state.coins + result.coins }, result.finished.length * xpFor.task);
  for (let i = 0; i < result.finished.length; i++) growUp('task');
  savePet(state);
  showCoinGain(result.coins);
  chime();
  for (const task of result.finished) showNote(`✅ ${task.label} · ${numberFormat.format(10)} سکه`);
  if (result.streak) showNote(`🔥 زنجیرهٔ ${numberFormat.format(result.streak.days)} روزه! ${numberFormat.format(result.streak.bonus)} سکه جایزه`);
  renderPet();
}

function renderTasks() {
  const view = dailyView();
  taskList.replaceChildren(...view.tasks.map(({ task, value, done }) => {
    const li = document.createElement('li');
    if (done) li.dataset.done = 'true';
    const check = document.createElement('span');
    check.className = 'task-check';
    check.textContent = done ? '✅' : '⬜';
    const label = document.createElement('span');
    label.className = 'task-label';
    label.textContent = task.label;
    const amount = document.createElement('span');
    amount.className = 'task-count';
    amount.textContent = `${numberFormat.format(value)} از ${numberFormat.format(task.goal)}`;
    li.append(check, label, amount);
    return li;
  }));
  streakCount.textContent = `🔥 ${numberFormat.format(view.streak)} روز`;
  // the week of the streak: days already earned are gold, each with the bonus it pays
  const inWeek = view.streak === 0 ? 0 : ((view.streak - 1) % streakCap) + 1;
  streakRow.replaceChildren(...Array.from({ length: streakCap }, (_, i) => {
    const day = document.createElement('span');
    day.className = 'streak-day';
    if (i < inWeek) day.dataset.done = 'true';
    const n = document.createElement('b');
    n.textContent = numberFormat.format(i + 1);
    day.append(n, `${numberFormat.format((i + 1) * streakStep)}`);
    return day;
  }));
}

document.querySelector<HTMLButtonElement>('#tasks-button')!.addEventListener('click', () => {
  renderTasks();
  tasksChestButton.hidden = !availableChest();
  tasksDialog.showModal();
});
document.querySelector<HTMLButtonElement>('#tasks-close')!.addEventListener('click', () => tasksDialog.close());
tasksDialog.addEventListener('click', (event) => { if (event.target === tasksDialog) tasksDialog.close(); });

// Finger games: the laser dot and falling fish. Both lock the other controls and show a small panel with the score and time.
const miniTray = document.querySelector<HTMLElement>('.mini-tray')!;
const miniTitle = document.querySelector<HTMLElement>('#mini-title')!;
const miniScore = document.querySelector<HTMLElement>('#mini-score')!;
const miniHint = document.querySelector<HTMLElement>('#mini-hint')!;
const miniTime = document.querySelector<HTMLElement>('#mini-time')!;
const miniQuit = document.querySelector<HTMLButtonElement>('#mini-quit')!;
const gameText = {
  laser: { title: 'لیزربازی', hint: 'انگشتت رو روی زمین بکش؛ نقطهٔ قرمز دنبال انگشتت میاد و دارچین شکارش می‌کنه.', score: (n: number) => `${numberFormat.format(n)} شکار`, start: 'نقطهٔ قرمز رو ببین!' },
  fish: { title: 'ماهی‌گیری', hint: 'انگشتت رو چپ و راست بکش تا دارچین زیر ماهی‌ها بدوه. ماهی طلایی ۳ امتیاز داره.', score: (n: number) => `${numberFormat.format(n)} امتیاز`, start: 'ماهی‌ها دارن میان!' },
} as const;

async function playFingerGame(game: GameName, button: HTMLButtonElement) {
  if (!ready || busy || room !== 'kitchen') return;
  const check = canPlayGame(state);
  state = check.state;
  if (!check.ok) {
    renderPet();
    say(check.message);
    return;
  }
  const text = gameText[game];
  busy = true;
  gameRoom.dataset.busy = 'true';
  gameRoom.dataset.game = game;
  for (const control of controls()) control.setAttribute('aria-disabled', 'true');
  miniTitle.textContent = text.title;
  miniHint.textContent = text.hint;
  miniScore.textContent = text.score(0);
  miniTray.hidden = false;
  say(text.start);
  speak(pick(game === 'laser' ? lines.laser.start : lines.fish.start));
  let saidGold = false;
  const timer = window.setInterval(() => { miniTime.textContent = `${numberFormat.format(kitchen.secondsLeft())} ثانیه`; }, 200);
  miniTime.textContent = `${numberFormat.format(games[game].seconds)} ثانیه`;
  let score = 0;
  try {
    score = game === 'laser'
      ? await kitchen.playLaser(games.laser.seconds, reduceMotion.matches, (n) => {
        miniScore.textContent = text.score(n);
        chime();
        if (n === 1) speak(pick(lines.laser.catch));
      })
      : await kitchen.playFish(games.fish.seconds, reduceMotion.matches, (n, gold) => {
        miniScore.textContent = text.score(n);
        chomp(1);
        if (gold) {
          chime();
          if (!saidGold) speak(pick(lines.fish.gold));
          saidGold = true;
        }
      });
  } finally {
    window.clearInterval(timer);
    const result = finishMiniGame(state, game, score);
    state = gainXp(progress(result.state), result.coins * xpFor.gameCoin);
    savePet(state);
    if (result.coins > 0) showCoinGain(result.coins);
    if (game === 'laser') daily('laser'); else if (score > 0) daily('fish', score);
    recordGiftCare();
    if (score > 0) state = progress(count(state, game === 'laser' ? 'laserCatches' : 'fishPoints', score));
    miniTray.hidden = true;
    delete gameRoom.dataset.game;
    busy = false;
    delete gameRoom.dataset.busy;
    for (const control of controls()) control.removeAttribute('aria-disabled');
    renderPet();
    say(`${text.title} تموم شد: ${text.score(score)}، ${numberFormat.format(result.coins)} سکه${result.bond ? ' و یه صمیمیت' : ''}.`);
    speak(pick(game === 'laser' ? lines.laser.end : lines.fish.end));
  }
  void button;
}
laserButton.addEventListener('click', () => void playFingerGame('laser', laserButton));
fishButton.addEventListener('click', () => void playFingerGame('fish', fishButton));
miniQuit.addEventListener('click', () => kitchen.stopGame());

// Talk to her: the first tap listens (up to four seconds, or until a second tap), then she repeats it in a kitten voice.
let recording: Recording | null = null;
let finishListening: (() => void) | null = null;
talkButton.addEventListener('click', async () => {
  if (finishListening) {
    finishListening();
    return;
  }
  if (!ready || busy || room !== 'kitchen') return;
  busy = true;
  gameRoom.dataset.busy = 'true';
  for (const control of controls()) if (control !== talkButton) control.setAttribute('aria-disabled', 'true');
  talkButton.classList.add('control-selected');
  try {
    kitchen.listen(true);
    say('دارچین داره گوش می‌ده… حرف بزن! (دوباره بزن تا تموم شه)');
    try {
      recording = await startRecording(() => undefined);
    } catch {
      say('میکروفون در دسترس نیست. اجازهٔ میکروفون رو به مرورگر بده و دوباره امتحان کن.');
      return;
    }
    const rec = recording;
    const words = await new Promise<AudioBuffer | null>((resolve) => {
      const finish = () => {
        window.clearTimeout(timer);
        void rec.stop().then(resolve);
      };
      const timer = window.setTimeout(finish, voiceSeconds * 1000 + 100);
      finishListening = finish;
    });
    finishListening = null;
    kitchen.listen(false);
    if (!words) {
      say('چیزی نشنیدم! یه کم بلندتر حرف بزن.');
      speak(pick(lines.talk.unheard));
      return;
    }
    say('دارچین داره تکرارش می‌کنه…');
    await playAsKitten(words, (level) => kitchen.mouthLevel(level));
    kitchen.mouthLevel(0);
    daily('talk');
    say('دارچین حرفت رو تکرار کرد!');
    speak(pick(lines.talk.repeated));
  } finally {
    finishListening = null;
    recording = null;
    kitchen.listen(false);
    talkButton.classList.remove('control-selected');
    busy = false;
    delete gameRoom.dataset.busy;
    for (const control of controls()) control.removeAttribute('aria-disabled');
    renderPet();
  }
});

// The new layout: shelves above the dock, need rings that lead to their care, the tab bar,
// the profile card, flying coins and swiping between rooms.
foodToggle.addEventListener('click', () => {
  if (!ready || busy) return;
  shelf = shelf === 'food' ? null : 'food';
  renderPet();
});
playToggle.addEventListener('click', () => {
  if (!ready || busy) return;
  shelf = shelf === 'play' ? null : 'play';
  renderPet();
});
// picking something on a shelf closes it once the action has started
for (const container of [foodTray, playShelf]) {
  container.addEventListener('click', (event) => {
    if (!(event.target instanceof Element) || !event.target.closest('button')) return;
    window.setTimeout(() => { shelf = null; renderPet(); }, 0);
  });
}

function goRoom(target: Room) {
  if (room === target) return true;
  const tab = roomTabs.find((t) => t.dataset.room === target);
  if (!tab || tab.disabled || busy) return false;
  tab.click();
  return true;
}
for (const ring of needRings) {
  ring.addEventListener('click', () => {
    if (!ready || busy) return;
    const need = ring.dataset.need;
    if (need === 'food') {
      if (goRoom('kitchen')) window.setTimeout(() => { if (!busy) { shelf = 'food'; renderPet(); } else { const wait = window.setInterval(() => { if (!busy) { window.clearInterval(wait); shelf = 'food'; renderPet(); } }, 200); } }, 0);
    } else if (need === 'clean') goRoom('bathroom');
    else goRoom('bedroom');
  });
}

document.querySelector<HTMLButtonElement>('#home-button')!.addEventListener('click', () => {
  for (const dialog of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) if (dialog.id !== 'welcome') dialog.close();
  shelf = null;
  renderPet();
});

// Profile card
const profileDialog = document.querySelector<HTMLDialogElement>('#profile')!;
function moodText() {
  const pet = catchUp(state);
  if (pet.asleep) return 'خوابه، هیس!';
  if (isSick(pet)) return 'بی‌حال و مریض';
  if (pet.teasedAt && Date.now() - pet.teasedAt < 60_000) return 'یه کم قهره';
  if (pet.fullness < 30) return 'گرسنه';
  if (pet.energy < 30) return 'خسته و خواب‌آلود';
  if (pet.clean < 30) return 'خاکی';
  return pet.bond >= 30 ? 'سرحال و عاشقت' : 'سرحال و بازیگوش';
}
function renderProfile() {
  const level = loadLevel();
  const need = xpToNext(level.level);
  document.querySelector('#profile-level')!.textContent = numberFormat.format(level.level);
  document.querySelector('#xp-level-text')!.textContent = `سطح ${numberFormat.format(level.level)}`;
  document.querySelector('#xp-text')!.textContent = `${numberFormat.format(level.xp)} از ${numberFormat.format(need)} XP`;
  document.querySelector<HTMLElement>('#profile-xp-fill')!.style.inlineSize = `${Math.round((level.xp / need) * 100)}%`;
  document.querySelector('#stat-days')!.textContent = numberFormat.format(daysTogether());
  document.querySelector('#stat-pets')!.textContent = numberFormat.format(level.petted);
  document.querySelector('#stat-badges')!.textContent = numberFormat.format(state.badges?.length ?? 0);
  document.querySelector('#profile-mood')!.textContent = moodText();
  const stage = growthStages[stageOf(growthPoints())]!;
  document.querySelector('#profile-stage')!.textContent = stage.name;
  document.querySelector<HTMLElement>('#profile-growth-fill')!.style.inlineSize = `${Math.round(growthProgress() * 100)}%`;
  const hearts = Math.max(0, Math.min(5, Math.floor(state.bond / 10)));
  document.querySelector('#profile-hearts')!.textContent = '♥'.repeat(hearts) + '♡'.repeat(5 - hearts);
}
document.querySelector<HTMLButtonElement>('#profile-button')!.addEventListener('click', () => {
  renderProfile();
  profileDialog.showModal();
});
document.querySelector<HTMLButtonElement>('#profile-close')!.addEventListener('click', () => profileDialog.close());
profileDialog.addEventListener('click', (event) => { if (event.target === profileDialog) profileDialog.close(); });
document.querySelector<HTMLButtonElement>('#rename-button')!.addEventListener('click', () => profileDialog.close(), { capture: true });

// Coins fly from the middle of the room to the coin counter.
const coinFlight = document.querySelector<HTMLElement>('#coin-flight')!;
function flyCoins(count: number) {
  if (reduceMotion.matches) return;
  const room = gameRoom.getBoundingClientRect();
  const target = coinCount.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const c = document.createElement('span');
    c.className = 'coin flying-coin';
    const startX = room.width * (0.38 + Math.random() * 0.24);
    const startY = room.height * (0.55 + Math.random() * 0.15);
    const endX = target.left - room.left + target.width * 0.2;
    const endY = target.top - room.top + target.height * 0.3;
    c.style.left = `${startX}px`;
    c.style.top = `${startY}px`;
    coinFlight.append(c);
    const midX = (startX + endX) / 2 + (Math.random() - 0.5) * 80;
    const midY = Math.min(startY, endY) - 60;
    c.animate([
      { transform: 'translate(0, 0) scale(0.4)', opacity: 0 },
      { transform: `translate(${midX - startX}px, ${midY - startY}px) scale(1.1)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${endX - startX}px, ${endY - startY}px) scale(0.7)`, opacity: 1 },
    ], { duration: 650 + i * 90, delay: i * 70, easing: 'cubic-bezier(.3,.7,.4,1)' }).onfinish = () => {
      c.remove();
      coinCount.parentElement?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 220 });
    };
  }
}

// Swipe across the room to go to the next or previous room.
const roomOrder: Room[] = ['kitchen', 'bedroom', 'bathroom'];
let swipeStart: { x: number; y: number; t: number } | null = null;
gameRoom.addEventListener('pointerdown', (event) => {
  swipeStart = { x: event.clientX, y: event.clientY, t: performance.now() };
});
gameRoom.addEventListener('pointerup', (event) => {
  const start = swipeStart;
  swipeStart = null;
  if (!start || !ready || busy || gameRoom.dataset.game || gameRoom.dataset.guess || kittenTouched) return;
  const dx = event.clientX - start.x;
  const dy = event.clientY - start.y;
  if (Math.abs(dx) < 60 || Math.abs(dy) > 50 || performance.now() - start.t > 700) return;
  const step = dx < 0 ? 1 : -1;
  const next = roomOrder[(roomOrder.indexOf(room) + step + roomOrder.length) % roomOrder.length]!;
  goRoom(next);
});

// Tic-tac-toe (دوز): the player plays hearts, Darchein plays paw prints; the first move alternates between games.
const tttTray = document.querySelector<HTMLElement>('.ttt-tray')!;
const tttBoardEl = document.querySelector<HTMLElement>('#ttt-board')!;
const tttStatus = document.querySelector<HTMLElement>('#ttt-status')!;
const tttScore = document.querySelector<HTMLElement>('#ttt-score')!;
const tttAgain = document.querySelector<HTMLButtonElement>('#ttt-again')!;
const tttQuit = document.querySelector<HTMLButtonElement>('#ttt-quit')!;
const markArt = { cat: tttButton.querySelector('img')!.src, you: document.querySelector<HTMLImageElement>('.need-ring[data-need="health"] img')!.src };
let tttBoard: Board = emptyBoard();
let tttTurn: 'you' | 'cat' = 'you';
let tttStarter: 'you' | 'cat' = 'you';
let tttTally = { you: 0, cat: 0 };
let tttOver = false;
let tttThinkTimer = 0;

function renderTtt(win: number[] = []) {
  tttBoardEl.replaceChildren(...tttBoard.map((mark, i) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'ttt-cell';
    cell.disabled = Boolean(mark) || tttOver || tttTurn !== 'you';
    cell.setAttribute('aria-label', mark === 'you' ? 'قلب تو' : mark === 'cat' ? 'پنجهٔ دارچین' : `خانهٔ ${numberFormat.format(i + 1)}`);
    if (win.includes(i)) cell.dataset.win = 'true';
    if (mark) {
      const img = document.createElement('img');
      img.src = markArt[mark];
      img.alt = '';
      cell.append(img);
    }
    cell.addEventListener('click', () => playerMove(i));
    return cell;
  }));
  tttScore.textContent = `تو ${numberFormat.format(tttTally.you)} · ${petName} ${numberFormat.format(tttTally.cat)}`;
}

function startTttRound() {
  tttBoard = emptyBoard();
  tttOver = false;
  tttTurn = tttStarter;
  tttAgain.hidden = true;
  renderTtt();
  if (tttTurn === 'cat') catTurn();
  else tttStatus.textContent = 'نوبت توئه! یه خونه رو انتخاب کن.';
}

function playerMove(i: number) {
  if (tttOver || tttTurn !== 'you' || tttBoard[i]) return;
  tttBoard[i] = 'you';
  click();
  if (finishIfOver()) return;
  tttTurn = 'cat';
  renderTtt();
  catTurn();
}

function catTurn() {
  tttStatus.textContent = `${petName} داره فکر می‌کنه…`;
  renderTtt();
  kitchen.tttThink(true);
  tttThinkTimer = window.setTimeout(() => {
    kitchen.tttThink(false);
    const threat = completing(tttBoard, 'you');
    const move = catMove(tttBoard);
    tttBoard[move] = 'cat';
    if (threat === move && !outcome(tttBoard)) speak(pick(lines.ttt.block));
    meow('ask');
    if (finishIfOver()) return;
    tttTurn = 'you';
    tttStatus.textContent = 'نوبت توئه!';
    renderTtt();
  }, reduceMotion.matches ? 300 : 700 + Math.random() * 500);
}

function finishIfOver() {
  const result = outcome(tttBoard);
  if (!result) return false;
  recordGiftCare();
  tttOver = true;
  if (result.winner !== 'draw') tttTally[result.winner] += 1;
  if (result.winner === 'you') state = progress(count(state, 'tttWins'));
  fulfillWish('play');
  const reward = tttReward(result.winner, dayKey());
  state = { ...state, coins: state.coins + reward.coins, bond: state.bond + reward.bond };
  savePet(state);
  if (reward.coins > 0) showCoinGain(reward.coins);
  if (result.winner === 'you') chime(); else if (result.winner === 'cat') missSound();
  tttStatus.textContent = result.winner === 'you'
    ? `بردی! ${reward.coins ? `${numberFormat.format(reward.coins)} سکه گرفتی.` : 'امروز دیگه سکه نداره، ولی خوش گذشت!'}`
    : result.winner === 'cat' ? `${petName} برد!` : `مساوی شد. ${numberFormat.format(reward.coins)} سکه.`;
  renderTtt(result.line);
  renderPet();
  void kitchen.tttReact(result.winner);
  speak(pick(result.winner === 'cat' ? lines.ttt.catWins : result.winner === 'you' ? lines.ttt.youWin : lines.ttt.draw));
  tttStarter = tttStarter === 'you' ? 'cat' : 'you';
  tttAgain.hidden = false;
  return true;
}

tttButton.addEventListener('click', () => {
  if (!ready || busy || room !== 'kitchen') return;
  busy = true;
  gameRoom.dataset.busy = 'true';
  gameRoom.dataset.game = 'ttt';
  for (const control of controls()) control.setAttribute('aria-disabled', 'true');
  tttTally = { you: 0, cat: 0 };
  tttStarter = 'you';
  tttTray.hidden = false;
  say(`دوز با ${petName}! هر کی سه تا پشت هم بچینه برده.`);
  speak(pick(lines.ttt.start));
  startTttRound();
});
tttAgain.addEventListener('click', () => startTttRound());
tttQuit.addEventListener('click', () => {
  window.clearTimeout(tttThinkTimer);
  tttTray.hidden = true;
  tttOver = true;
  delete gameRoom.dataset.game;
  busy = false;
  delete gameRoom.dataset.busy;
  for (const control of controls()) control.removeAttribute('aria-disabled');
  kitchen.tttThink(false);
  renderPet();
  say(`دوز تموم شد: تو ${numberFormat.format(tttTally.you)}، ${petName} ${numberFormat.format(tttTally.cat)}.`);
});

// Daily reward chest
const chestDialog = document.querySelector<HTMLDialogElement>('#chest')!;
const tasksChestButton = document.querySelector<HTMLButtonElement>('#tasks-chest-button')!;
const chestBox = document.querySelector<HTMLButtonElement>('#chest-box')!;
const chestText = document.querySelector<HTMLElement>('#chest-text')!;
const chestWeek = document.querySelector<HTMLElement>('#chest-week')!;
const chestDone = document.querySelector<HTMLButtonElement>('#chest-done')!;
function renderChestWeek(run: number, opened: boolean) {
  chestWeek.replaceChildren(...chestRewards.map((coins, i) => {
    const day = document.createElement('span');
    if (i < run - 1 || (opened && i === run - 1)) day.dataset.done = 'true';
    if (i === run - 1) day.dataset.today = 'true';
    const n = document.createElement('b');
    n.textContent = `روز ${numberFormat.format(i + 1)}`;
    day.append(n, numberFormat.format(coins));
    return day;
  }));
}
function availableChest() {
  // A save that already took today's flat bonus skips the chest.
  return state.bonusDay === dayKey() ? null : chestToday();
}

function showChest() {
  const today = availableChest();
  if (!today || chestDialog.open) return;
  chestBox.disabled = false;
  document.querySelector<HTMLElement>('#chest-closed')!.hidden = false;
  document.querySelector<HTMLElement>('#chest-open')!.hidden = true;
  chestText.textContent = 'بزن تا باز بشه!';
  chestDone.hidden = true;
  renderChestWeek(today.run, false);
  chestDialog.showModal();
}
tasksChestButton.addEventListener('click', showChest);
chestBox.addEventListener('click', () => {
  const got = openChest();
  if (!got) return;
  chestBox.disabled = true;
  document.querySelector<HTMLElement>('#chest-closed')!.hidden = true;
  document.querySelector<HTMLElement>('#chest-open')!.hidden = false;
  state = progress({ ...state, coins: state.coins + got.coins, bonusDay: dayKey() }, 'days');
  tasksChestButton.hidden = true;
  if (got.run === 7) state = progress(count(state, 'chestWeeks'));
  savePet(state);
  renderPet();
  showCoinGain(got.coins);
  chime();
  chestText.textContent = got.run > 1
    ? `${numberFormat.format(got.coins)} سکه! ${numberFormat.format(got.run)} روزه پشت سر هم اومدی.`
    : `${numberFormat.format(got.coins)} سکه! فردا هم بیا، جایزه‌اش بیشتره.`;
  renderChestWeek(got.run, true);
  chestDone.hidden = false;
});
chestDone.addEventListener('click', () => chestDialog.close());

// Golden needle, once a day from the tasks page.
const needleButton = document.querySelector<HTMLButtonElement>('#needle-button')!;
const needleResult = document.querySelector<HTMLElement>('#needle-result')!;
const needleHand = document.querySelector<SVGGElement>('#needle-hand')!;
let needleAngle = 0;
let needleSpin = 0;
let needleCentre = 0;
function arc(r: number, from: number, to: number) {
  const point = (deg: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return `${(r * Math.cos(rad)).toFixed(2)} ${(r * Math.sin(rad)).toFixed(2)}`;
  };
  return `M ${point(from)} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${point(to)}`;
}
function drawNeedleZones() {
  const g = needleRules.goldWidth / 2;
  document.querySelector('#needle-gold')!.setAttribute('d', arc(78, needleCentre - g, needleCentre + g));
  document.querySelector('#needle-silver')!.setAttribute('d', arc(78, needleCentre - g - needleRules.silverWidth, needleCentre + g + needleRules.silverWidth));
}
function renderNeedle() {
  if (needleSpin) return;
  const played = needlePlayedToday();
  needleButton.disabled = played;
  needleButton.textContent = played ? 'فردا دوباره بیا' : 'بچرخون!';
  if (played && !needleResult.textContent) needleResult.textContent = 'امروز عقربه رو گرفتی.';
  needleCentre ||= goldCentre();
  drawNeedleZones();
  needleHand.setAttribute('transform', `rotate(${needleAngle})`);
}
needleButton.addEventListener('click', () => {
  if (needlePlayedToday()) return;
  if (!needleSpin) {
    needleCentre = goldCentre();
    drawNeedleZones();
    needleResult.textContent = '';
    needleButton.textContent = 'وایسا!';
    let last = performance.now();
    const speed = reduceMotion.matches ? needleRules.degreesPerSecond / 2 : needleRules.degreesPerSecond;
    const turn = (now: number) => {
      needleAngle = (needleAngle + ((now - last) / 1000) * speed) % 360;
      last = now;
      needleHand.setAttribute('transform', `rotate(${needleAngle})`);
      needleSpin = requestAnimationFrame(turn);
    };
    needleSpin = requestAnimationFrame(turn);
    return;
  }
  cancelAnimationFrame(needleSpin);
  needleSpin = 0;
  const result = scoreStop(needleAngle, needleCentre);
  markNeedlePlayed();
  state = { ...state, coins: state.coins + result.coins };
  savePet(state);
  showCoinGain(result.coins);
  if (result.zone === 'gold') chime(); else if (result.zone === 'miss') missSound();
  needleResult.textContent = result.zone === 'gold' ? `طلایی! ${numberFormat.format(result.coins)} سکه` : result.zone === 'silver' ? `نقره‌ای! ${numberFormat.format(result.coins)} سکه` : `نزدیک بود! ${numberFormat.format(result.coins)} سکه`;
  renderPet();
  renderNeedle();
});
document.querySelector<HTMLButtonElement>('#tasks-button')!.addEventListener('click', () => renderNeedle());

// Wardrobe: pick a hat or neckwear to try it on Darchein straight away; wear what you own or buy it here.
const wardrobe = document.querySelector<HTMLElement>('#wardrobe')!;
const wardrobeButton = document.querySelector<HTMLButtonElement>('#wardrobe-button')!;
const wardrobeItems = document.querySelector<HTMLElement>('#wardrobe-items')!;
const wardrobeAction = document.querySelector<HTMLButtonElement>('#wardrobe-action')!;
const wardrobeStatus = document.querySelector<HTMLElement>('#wardrobe-status')!;
const baseSwatch: Record<string, string> = { hat: '#d9a23a', collar: '#c9473f', bow: '#5f8a4f' };
let wardrobeSlot: 'head' | 'neck' = 'head';
let tryingOn: string | null = null;

function closeWardrobe() {
  if (shelf !== 'wardrobe') return;
  shelf = null;
  tryingOn = null;
  tryOnLook = null;
  wardrobe.hidden = true;
  wardrobeButton.setAttribute('aria-expanded', 'false');
  if (ready) kitchen.applyLook(state);
  renderPet();
}

function renderWardrobe() {
  const items = catalog.filter((entry) => entry.kind === 'wear' && entry.slot === wardrobeSlot);
  for (const tab of document.querySelectorAll<HTMLButtonElement>('.wardrobe-tab')) tab.setAttribute('aria-selected', String(tab.dataset.slot === wardrobeSlot));
  wardrobeItems.replaceChildren(...items.map((entry) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'wardrobe-card';
    card.setAttribute('aria-pressed', String(tryingOn === entry.id));
    const worn = state.worn[entry.slot!] === entry.id;
    if (worn) card.dataset.worn = 'true';
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.background = entry.swatch ?? baseSwatch[entry.id] ?? '#ccc';
    const label = document.createElement('span');
    label.textContent = entry.label;
    const note = document.createElement('small');
    note.textContent = worn ? 'تنشه' : state.owned.includes(entry.id) ? 'داری' : `${numberFormat.format(entry.price)} سکه`;
    card.append(swatch, label, note);
    card.addEventListener('click', () => {
      tryingOn = tryingOn === entry.id ? null : entry.id;
      tryOnLook = tryingOn ? { ...state.worn, [wardrobeSlot]: tryingOn } : null;
      kitchen.dressKitten(tryOnLook ?? state.worn);
      wardrobeStatus.textContent = tryingOn ? `${entry.label} رو روی ${petName} امتحان می‌کنی.` : '';
      renderWardrobe();
    });
    return card;
  }));
  const chosen = tryingOn ? catalog.find((entry) => entry.id === tryingOn) : undefined;
  const wornNow = state.worn[wardrobeSlot];
  if (!chosen) {
    wardrobeAction.textContent = wornNow ? 'درآوردن' : 'یکی رو انتخاب کن';
    wardrobeAction.disabled = !wornNow;
  } else if (state.worn[wardrobeSlot] === chosen.id) {
    wardrobeAction.textContent = 'درآوردن';
    wardrobeAction.disabled = false;
  } else if (state.owned.includes(chosen.id)) {
    wardrobeAction.textContent = 'بپوش';
    wardrobeAction.disabled = false;
  } else {
    wardrobeAction.textContent = `بخر و بپوش (${numberFormat.format(chosen.price)} سکه)`;
    wardrobeAction.disabled = state.coins < chosen.price;
  }
}

wardrobeButton.addEventListener('click', () => {
  if (!ready || busy) return;
  if (shelf === 'wardrobe') {
    closeWardrobe();
    return;
  }
  shelf = 'wardrobe';
  tryingOn = null;
  wardrobeStatus.textContent = '';
  wardrobe.hidden = false;
  wardrobeButton.setAttribute('aria-expanded', 'true');
  renderPet();
  renderWardrobe();
});
for (const tab of document.querySelectorAll<HTMLButtonElement>('.wardrobe-tab')) {
  tab.addEventListener('click', () => {
    wardrobeSlot = tab.dataset.slot === 'neck' ? 'neck' : 'head';
    tryingOn = null;
    tryOnLook = null;
    kitchen.applyLook(state);
    renderWardrobe();
  });
}
wardrobeAction.addEventListener('click', () => {
  const chosen = tryingOn ? catalog.find((entry) => entry.id === tryingOn) : undefined;
  if (!chosen) {
    const worn = state.worn[wardrobeSlot];
    if (worn) state = use(state, worn).state;
  } else if (state.worn[wardrobeSlot] === chosen.id) {
    state = use(state, chosen.id).state;
  } else if (state.owned.includes(chosen.id)) {
    state = progress(use(state, chosen.id).state);
  } else {
    const result = buy(state, chosen.id);
    wardrobeStatus.textContent = result.message.replaceAll(defaultName, petName);
    if (!result.ok) return;
    state = progress(result.state);
    speak(pick(chosen.slot === 'head' ? [...lines.wear.any, ...lines.wear.hat] : lines.wear.any));
  }
  savePet(state);
  tryingOn = null;
  tryOnLook = null;
  kitchen.applyLook(state);
  renderPet();
  renderWardrobe();
});
document.querySelector<HTMLButtonElement>('#wardrobe-close')!.addEventListener('click', closeWardrobe);

// ---------------------------------------------------------------------------------------------------
// Touch: stroking her with a finger pets her like the button does, a tap on the nose boops her,
// a tap on the belly tickles her, and in the bathroom rubbing her works up a lather and starts a bath.
let kittenTouched = false;
let lastActivity = Date.now();
document.addEventListener('pointerdown', () => { kittenTouched = false; lastActivity = Date.now(); }, { capture: true });

function fingerPet(distance: number) {
  purr(Math.min(3, 1 + distance / 400));
  if (distance < 220 || busy) return;
  const result = strokePet(state);
  state = result.sulking ? result.state : progress(reward(result.state, 'pet'));
  savePet(state);
  renderPet();
  say(result.message);
  const line = result.sulking ? pick(lines.pet.sulking) : isSick(state) ? pick(lines.pet.sick)
    : pick(state.bond < 10 ? lines.pet.lowBond : state.bond < 30 ? lines.pet.midBond : lines.pet.highBond);
  speak(line);
  if (!result.sulking) {
    daily('pet');
    countPet();
  }
  tutorialDid('stroke');
}

// Drag a treat from the food shelf onto her; a plain tap still works as before.
// Move/up are followed on the window so a button that re-renders mid-drag cannot strand the dragged treat.
let foodDrag: { button: HTMLButtonElement; food: Food; x: number; y: number; ghost: HTMLElement | null; id: number } | null = null;
function endFoodDrag(event: PointerEvent | null) {
  const drag = foodDrag;
  foodDrag = null;
  for (const ghost of document.querySelectorAll('.drag-food')) ghost.remove();
  document.body.classList.remove('dragging-food');
  if (!drag?.ghost) return;
  drag.button.dataset.dragged = 'true';
  window.setTimeout(() => delete drag.button.dataset.dragged, 0);
  const target = kitchen.kittenScreenRect();
  if (!event || !target || busy) return;
  const inside = event.clientX > target.left - 24 && event.clientX < target.right + 24 && event.clientY > target.top - 24 && event.clientY < target.bottom + 24;
  if (!inside) {
    say(`لقمه رو ببر نزدیک ${petName}.`);
    return;
  }
  tutorialDid('drag');
  void giveFood(drag.food, drag.button);
}
foodButtons.forEach((button, i) => {
  const food = Object.values(foods)[i]!;
  button.addEventListener('pointerdown', (event) => {
    endFoodDrag(null);
    if (!ready || busy || button.disabled) return;
    foodDrag = { button, food, x: event.clientX, y: event.clientY, ghost: null, id: event.pointerId };
  });
  // after a drag the click that follows is not a tap
  button.addEventListener('click', (event) => { if (button.dataset.dragged) event.stopImmediatePropagation(); }, { capture: true });
});
window.addEventListener('pointermove', (event) => {
  const drag = foodDrag;
  if (!drag || event.pointerId !== drag.id) return;
  if (!drag.ghost && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 10) {
    const art = drag.button.querySelector('.food-art')!.cloneNode(true) as HTMLElement;
    art.classList.add('drag-food');
    document.body.append(art);
    drag.ghost = art;
    document.body.classList.add('dragging-food');
  }
  if (drag.ghost) {
    drag.ghost.style.left = `${event.clientX}px`;
    drag.ghost.style.top = `${event.clientY}px`;
  }
}, { capture: true });
window.addEventListener('pointerup', (event) => { if (foodDrag && event.pointerId === foodDrag.id) endFoodDrag(event); }, { capture: true });
window.addEventListener('pointercancel', () => endFoodDrag(null), { capture: true });
window.addEventListener('blur', () => endFoodDrag(null));

// ---------------------------------------------------------------------------------------------------
// Growing up: care adds growth points, feeding most; each new stage makes her a little bigger.
const careGrowth: Partial<Record<DailyAction, GrowthAction>> = { feed: 'feed', pet: 'pet', ball: 'ball', bath: 'bath', sleep: 'sleep', laser: 'game', fish: 'game', guessHit: 'game' };
const careWish: Partial<Record<DailyAction, WishKind>> = { feed: 'food', pet: 'pet', ball: 'play', laser: 'play', fish: 'play', guessHit: 'play', bath: 'bath', sleep: 'sleep' };
function afterCare(action: DailyAction) {
  lastActivity = Date.now();
  if (action === 'feed' || action === 'pet' || action === 'ball' || action === 'bath' || action === 'sleep') recordGiftCare();
  if (action === 'feed') firstMeal();
  const g = careGrowth[action];
  if (g) growUp(g);
  const w = careWish[action];
  if (w) fulfillWish(w);
}
function growUp(action: GrowthAction) {
  const result = grow(action);
  if (!result.grew) return;
  const stage = growthStages[result.stage]!;
  kitchen.setGrowth(stage.size, !reduceMotion.matches);
  pendingGrowthPhotos.add(result.stage);
  storePendingGrowthPhotos(pendingGrowthPhotos);
  state = progress(count(state, 'grown'));
  savePet(state);
  chime();
  showNote(`🌱 ${petName} بزرگ شد: ${stage.name}!`);
  window.setTimeout(() => speak(pick(lines.grow)), 900);
}

// ---------------------------------------------------------------------------------------------------
// Wishes: now and then a thought bubble shows what she wants; granting it pays a little extra.
type WishKind = 'food' | 'pet' | 'play' | 'bath' | 'sleep';
const wishIcon: Record<WishKind, string> = { food: 'bowl', pet: 'paw', play: 'yarn', bath: 'bath', sleep: 'moon' };
let wish: { kind: WishKind; until: number } | null = null;
let nextWishAt = Date.now() + 45_000;
function chooseWish(): WishKind {
  const pet = catchUp(state);
  if (pet.fullness < 45) return 'food';
  if (pet.clean < 45) return 'bath';
  if (pet.energy < 30) return 'sleep';
  return (['pet', 'play', 'food', 'play'] as WishKind[])[Math.floor(Math.random() * 4)]!;
}
function fulfillWish(kind: WishKind) {
  if (!wish || wish.kind !== kind) return;
  wish = null;
  kitchen.hideWish(true);
  state = progress(count({ ...state, coins: state.coins + 5, bond: state.bond + 1 }, 'wishes'));
  savePet(state);
  showCoinGain(5);
  renderPet();
  window.setTimeout(() => speak(pick(lines.wish.thanks)), 1200);
  growUp('wish');
}
window.setInterval(() => {
  if (!ready || state.asleep) return;
  const now = Date.now();
  if (wish && now > wish.until) {
    wish = null;
    kitchen.hideWish(false);
    nextWishAt = now + 60_000;
  }
  if (wish || busy || now < nextWishAt || document.hidden || tutorialOpen() || quietForTests()) return;
  const kind = chooseWish();
  wish = { kind, until: now + 150_000 };
  nextWishAt = now + 90_000 + Math.random() * 60_000;
  kitchen.showWish(wishIcon[kind]);
  speak(pick(lines.wish[kind]));
}, 2000);

// ---------------------------------------------------------------------------------------------------
// Gifts: count completed care and games, then offer the present at an idle break in the kitchen.
let giftPhoto: GiftKind | null = null;

function tryGift(): boolean {
  if (room !== 'kitchen') return false;
  const day = dayKey();
  const kind = nextGift(loadGift(), state.bond, day);
  if (!kind) return false;
  void showGift(kind, day);
  return true;
}

async function showGift(kind: GiftKind, day: string) {
  busy = true;
  gameRoom.dataset.busy = 'true';
  lockControls(true);
  try {
    await kitchen.presentGift(kind, reduceMotion.matches, () => {
      if (!collectGift(kind, state.bond, day)) return;
      state = progress(count({ ...state, coins: state.coins + giftRules.coins, bond: state.bond + giftRules.extraBond }, 'gifts'));
      savePet(state);
      showCoinGain(giftRules.coins);
      renderPet();
      speak(pick(giftText.handover[kind]));
      giftPhoto = kind;
      cameraButton.classList.add('gift-photo');
      return () => {
        giftPhoto = null;
        cameraButton.classList.remove('gift-photo');
      };
    });
  } finally {
    busy = false;
    delete gameRoom.dataset.busy;
    lockControls(false);
    renderPet();
  }
}

// ---------------------------------------------------------------------------------------------------
// Little things she does on her own when nobody is doing anything: stretch, chase her tail, a butterfly or a dust bunny.
const idleKinds = ['stretch', 'butterfly', 'dust', 'tail', 'look', 'butterfly', 'dust'] as const;
let nextIdleAt = Date.now() + 15_000;
window.setInterval(() => {
  const now = Date.now();
  if (!ready || busy || state.asleep || shelf || gameRoom.dataset.game || document.hidden || now < nextIdleAt || quietForTests()) return;
  if (now - lastActivity < 8_000 || document.querySelector('dialog[open]') || tutorialOpen()) return;
  nextIdleAt = now + 14_000 + Math.random() * 12_000;
  // a tired kitten naps first; a gift comes only when she is not
  if (tryLapNap(now)) return;
  if (tryGift()) return;
  const kind = idleKinds[Math.floor(Math.random() * idleKinds.length)]!;
  busy = true;
  gameRoom.dataset.busy = 'true';
  for (const control of controls()) control.setAttribute('aria-disabled', 'true');
  if (kind === 'butterfly' || kind === 'dust' || kind === 'stretch') window.setTimeout(() => speak(pick(lines.events[kind])), 600);
  void kitchen.idleEvent(kind, reduceMotion.matches).finally(() => {
    busy = false;
    delete gameRoom.dataset.busy;
    for (const control of controls()) control.removeAttribute('aria-disabled');
    renderPet();
  });
}, 1000);

// ---------------------------------------------------------------------------------------------------
// Lap nap: a separate rest state that never sends Darchein to bed on reload.
type LapNapRun = {
  wake: AbortController;
  startedAt?: number;
  nextControl?: HTMLButtonElement;
};
let lapNap: LapNapRun | null = null;

function tryLapNap(now: number, preview = false) {
  if (!ready || busy || state.asleep || (room !== 'kitchen' && room !== 'bedroom')) return false;
  if (shelf || document.querySelector('dialog[open]') || tutorialOpen()) return false;
  const pet = catchUp(state, now);
  if (!preview && !canLapNap(pet, room, lastActivity, now)) return false;

  state = pet;
  const run: LapNapRun = { wake: new AbortController() };
  lapNap = run;
  busy = true;
  gameRoom.dataset.busy = 'true';
  gameRoom.dataset.lapNap = 'approach';
  void playLapNap(run, preview).catch((error: unknown) => console.error('Lap nap could not finish', error));
  return true;
}

async function playLapNap(run: LapNapRun, preview: boolean) {
  try {
    const settled = await kitchen.beginLapNap(reduceMotion.matches, run.wake.signal);
    if (settled && !run.wake.signal.aborted) {
      const startedAt = run.startedAt = Date.now();
      if (!preview) recordLapNap(startedAt);
      gameRoom.dataset.lapNap = 'resting';
      await new Promise<void>((resolve) => {
        const tick = () => {
          const now = Date.now();
          updateLapNapEnergy(run, now);
          if (!run.wake.signal.aborted && state.energy < 100 && now - startedAt < lapNapDuration) return;
          window.clearInterval(timer);
          run.wake.signal.removeEventListener('abort', tick);
          resolve();
        };
        const timer = window.setInterval(tick, 1000);
        run.wake.signal.addEventListener('abort', tick, { once: true });
        tick();
      });
    }
  } finally {
    gameRoom.dataset.lapNap = 'waking';
    try {
      await kitchen.endLapNap(reduceMotion.matches);
    } finally {
      if (run.startedAt !== undefined) {
        state = { ...state, energyAt: Date.now() };
        savePet(state);
      }
      lapNap = null;
      busy = false;
      lastActivity = Date.now();
      delete gameRoom.dataset.lapNap;
      delete gameRoom.dataset.busy;
      renderPet();
      run.nextControl?.click();
    }
  }
}

function updateLapNapEnergy(run: LapNapRun, now: number) {
  if (run.startedAt === undefined) return;
  const previous = state.energy;
  state = refillLapNapEnergy(state, run.startedAt, now);
  if (state.energy !== previous) {
    savePet(state);
    renderPet();
  }
}

// Keep care buttons actionable. Play the first requested action when the kitten is back on the floor.
document.addEventListener('click', (event) => {
  if (!lapNap || !(event.target instanceof Element)) return;
  const button = event.target.closest('button');
  if (!button || (!controls().includes(button) && !needRings.includes(button) && button !== wardrobeButton)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  lapNap.nextControl ??= button;
  lapNap.wake.abort();
}, { capture: true });

window.addEventListener('pagehide', () => {
  if (lapNap && gameRoom.dataset.lapNap === 'resting') updateLapNapEnergy(lapNap, Date.now());
});

if (import.meta.env.DEV) Object.assign(window, { previewLapNap: () => tryLapNap(Date.now(), true) });

// ---------------------------------------------------------------------------------------------------
// First-run coach: one thing at a time, the thing itself lit up, the rest of the room dimmed.
// Action steps wait for the player to actually do it; the bath step waits for the first visit to the bathroom.
type CoachKey = 'stroke' | 'boop' | 'drag' | 'scrub';
interface CoachStep { top?: boolean; key?: CoachKey; target: () => Element | DOMRect | null; text: string; done?: string; before?: () => void; finger?: 'stroke' | 'tap' | 'drag' }
const coachStorage = { main: 'darchein:coach:v1', bath: 'darchein:coach-bath:v1' } as const;
const coachSteps: CoachStep[] = [
  { key: 'stroke', target: () => kitchen.kittenScreenRect(), text: `با انگشت آروم روی ${'{name}'} بکش و نازش کن.`, done: '✓ خرخر کرد!', finger: 'stroke' },
  { key: 'boop', target: () => kitchen.kittenScreenRect(), text: 'حالا یه ضربهٔ کوچولو بزن روی دماغش.', done: '✓ هاپچی!', finger: 'tap' },
  { key: 'drag', target: () => document.querySelector('#food-shelf'), text: 'یه لقمه رو بگیر و بکش ببر تا دهنش.', done: '✓ نوش جان!', finger: 'drag', top: true, before: () => { shelf = 'food'; renderPet(); } },
  { target: () => document.querySelector('.pet-meters'), text: 'این حلقه‌ها سیری، انرژی، تمیزی و سلامتیشن. هر کدوم کم شد، روش بزن تا بری سراغش.' },
  { target: () => document.querySelector('#wardrobe-button'), text: 'اینجا کمد لباسشه؛ کلاه و قلاده رو روش امتحان کن.' },
  { target: () => document.querySelector('#tasks-button'), text: 'هر روز از «امروز» صندوقچهٔ جایزه و کارهای روزانه رو بگیر.' },
];
const bathStep: CoachStep = { key: 'scrub', target: () => kitchen.kittenScreenRect(), text: 'تو حموم با انگشت روی تنش بکش تا کف کنه و بشوریش.', done: '✓ کف‌کف شد!', finger: 'stroke' };

const coach = document.createElement('div');
coach.className = 'coach';
coach.hidden = true;
coach.innerHTML = `<div class="coach-spot"></div><div class="coach-finger" aria-hidden="true">👆</div>
  <div class="coach-card" role="dialog" aria-live="polite"><p class="coach-intro" hidden>آقا امیر گفته اینارو بهت یاد بدم 😂</p><div class="coach-head"><span class="coach-count"></span><button type="button" class="coach-skip">رد کردن</button></div>
  <p class="coach-text"></p><button type="button" class="coach-next">فهمیدم</button></div>`;
document.body.append(coach);
const coachSpot = coach.querySelector<HTMLElement>('.coach-spot')!;
const coachFinger = coach.querySelector<HTMLElement>('.coach-finger')!;
const coachCard = coach.querySelector<HTMLElement>('.coach-card')!;
const coachText = coach.querySelector<HTMLElement>('.coach-text')!;
const coachNext = coach.querySelector<HTMLButtonElement>('.coach-next')!;
let coachQueue: CoachStep[] = [];
let coachIndex = 0;
let coachTotal = 0;
let coachStore: string = coachStorage.main;
let coachTimer = 0;

function tutorialOpen() { return !coach.hidden; }
function coachSeen(key: string) { try { return localStorage.getItem(key) === 'done'; } catch { return true; } }
function coachFinish() {
  try { localStorage.setItem(coachStore, 'done'); } catch { /* this visit only */ }
  coach.hidden = true;
  window.clearInterval(coachTimer);
  lastActivity = Date.now();
}
function coachPlace() {
  const step = coachQueue[coachIndex];
  if (!step) return;
  const found = step.target();
  const rect = found instanceof DOMRect ? found : found?.getBoundingClientRect();
  if (!rect) return;
  const pad = 10;
  Object.assign(coachSpot.style, { left: `${rect.left - pad}px`, top: `${rect.top - pad}px`, width: `${rect.width + pad * 2}px`, height: `${rect.height + pad * 2}px` });
  coachFinger.dataset.move = step.finger ?? '';
  coachFinger.hidden = !step.finger || coach.dataset.done === 'true';
  coachFinger.style.left = `${rect.left + rect.width / 2}px`;
  coachFinger.style.top = `${rect.top + rect.height * (step.finger === 'drag' ? 0.3 : 0.45)}px`;
  // the card sits on whichever side of the target has more room
  const below = !step.top && window.innerHeight - rect.bottom > rect.top;
  coachCard.style.top = step.top ? `calc(env(safe-area-inset-top) + 64px)` : below ? `${Math.min(rect.bottom + pad + 12, window.innerHeight - coachCard.offsetHeight - 12)}px` : '';
  coachCard.style.bottom = below || step.top ? '' : `${Math.max(12, window.innerHeight - rect.top + pad + 12)}px`;
}
function coachShow() {
  const step = coachQueue[coachIndex];
  if (!step) { coachFinish(); return; }
  step.before?.();
  delete coach.dataset.done;
  coachText.textContent = step.text.replace('{name}', petName);
  coach.querySelector<HTMLElement>('.coach-intro')!.hidden = !(coachIndex === 0 && coachStore === coachStorage.main);
  coach.querySelector('.coach-count')!.textContent = coachTotal > 1 ? `${new Intl.NumberFormat('fa-IR').format(coachIndex + 1)} از ${new Intl.NumberFormat('fa-IR').format(coachTotal)}` : '';
  coachNext.hidden = Boolean(step.key);
  coachNext.textContent = coachIndex === coachQueue.length - 1 ? 'بزن بریم!' : 'فهمیدم';
  coach.hidden = false;
  requestAnimationFrame(coachPlace);
}
function coachStart(steps: CoachStep[], store: string) {
  coachQueue = steps;
  coachIndex = 0;
  coachTotal = steps.length;
  coachStore = store;
  coachShow();
  window.clearInterval(coachTimer);
  coachTimer = window.setInterval(coachPlace, 250);
}
function coachAdvance() {
  coachIndex += 1;
  coachShow();
}
function tutorialDid(key: CoachKey) {
  const step = coachQueue[coachIndex];
  if (coach.hidden || step?.key !== key || coach.dataset.done) return;
  coach.dataset.done = 'true';
  coachText.textContent = step.done ?? '✓';
  coachFinger.hidden = true;
  window.setTimeout(coachAdvance, 1300);
}
coachNext.addEventListener('click', coachAdvance);
coach.querySelector('.coach-skip')!.addEventListener('click', coachFinish);

// Start once she is home, awake, and nothing else is on screen.
window.setInterval(() => {
  if (!ready || busy || !coach.hidden || state.asleep || document.querySelector('dialog[open]') || gameRoom.dataset.game) return;
  if (room === 'kitchen' && !coachSeen(coachStorage.main)) coachStart(coachSteps, coachStorage.main);
  else if (room === 'bathroom' && !coachSeen(coachStorage.bath)) coachStart([bathStep], coachStorage.bath);
}, 700);

// The very first meal: her thank-you, shown big (the owner's own line).
function firstMeal() {
  try {
    if (localStorage.getItem('darchein:first-meal:v1')) return;
    localStorage.setItem('darchein:first-meal:v1', 'done');
  } catch {
    return;
  }
  window.setTimeout(() => {
    const card = document.createElement('div');
    card.className = 'big-line';
    card.setAttribute('role', 'status');
    card.innerHTML = '<span class="big-line-who"></span><p>دمت گرم ناموسا، امیر بهم هیچی نمیده بخورم</p>';
    card.querySelector('.big-line-who')!.textContent = petName;
    document.body.append(card);
    meow('happy');
    const close = () => card.remove();
    card.addEventListener('click', close);
    window.setTimeout(close, 5200);
  }, 1400);
}

/** Dev builds only: `window.__quiet = true` stops wishes and idle antics so a test can pose her undisturbed. */
function quietForTests() {
  return import.meta.env.DEV && Boolean((window as unknown as { __quiet?: boolean }).__quiet);
}
