import Phaser from 'phaser';
import '@fontsource/vazirmatn/arabic-400.css';
import '@fontsource/vazirmatn/arabic-600.css';
import '@fontsource/vazirmatn/arabic-800.css';
import { KitchenScene, roomSize } from './game/KitchenScene';
import { feedingAssets } from './game/feeding-assets';
import { lines, pick } from './game/dialogue';
import { bathe, catchUp, foods, teasePet, giveMedicine, isSick, temperature, loadPet, offerFood, playBall, putToSleep, savePet, strokePet, wakeUp, type Food } from './game/feeding';
import { cleanName, defaultName, loadProfile, nameLimit, nameSuggestions, saveProfile, type Profile } from './game/profile';
import { badges as badgeList, checkBadges, count, type Badge, type Stat } from './game/achievements';
import { buy, catalog, claimDailyBonus, earnCoins, inUse, use, type CoinAction } from './game/shop';
import { canPlay, coinsPerHit, finishGame, guess, nextRound, rounds, startGame, type GuessGame, type Paw } from './game/guess';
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
function speak(text: string) {
  if (!text) return;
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
  sleepLabel.textContent = (state.asleep ? 'بیدار کردن دارچین' : 'خوابوندن دارچین').replaceAll(defaultName, petName);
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
    kitchen.setDirt(state.clean);
    kitchen.setSick(isSick(state) && !state.asleep);
  }
  showName();
  gameRoom.dataset.room = room;
  sleepTray.hidden = room !== 'bedroom';
  foodTray.hidden = room !== 'kitchen';
  for (const tab of roomTabs) {
    tab.setAttribute('aria-pressed', String(tab.dataset.room === room));
    // While the kitten sleeps the home stays in the bedroom.
    tab.disabled = !ready || (state.asleep && tab.dataset.room !== 'bedroom');
  }
}

/** One interaction at a time: every control waits until the current one has played out. */
async function play(button: HTMLButtonElement, start: string, end: string, animation: () => Promise<void>, endLine = '', startLine = '') {
  busy = true;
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
  return [petButton, ballButton, wandButton, guessButton, teaseButton, sleepButton, bathButton, thermometerButton, medicineButton, shopButton, badgesButton, ...roomTabs, ...foodButtons];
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
}

petButton.addEventListener('click', () => {
  if (!ready || busy) return;
  const result = strokePet(state);
  state = result.sulking ? result.state : progress(reward(result.state, 'pet'));
  savePet(state);
  const line = result.sulking ? pick(lines.pet.sulking) : isSick(state) ? pick(lines.pet.sick)
    : pick(state.bond < 10 ? lines.pet.lowBond : state.bond < 30 ? lines.pet.midBond : lines.pet.highBond);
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
  }
  return result.state;
}

function badgeIcon(badge: Badge) {
  const art = document.createElement('span');
  art.className = 'badge-art';
  art.setAttribute('aria-hidden', 'true');
  art.style.backgroundImage = `url(${badgeArt})`;
  art.style.backgroundPosition = `${(badge.icon % 4) * (100 / 3)}% ${Math.floor(badge.icon / 4) * 50}%`;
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
  if (result.earned > 0) showCoinGain(result.earned);
  return result.state;
}

function showCoinGain(amount: number) {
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
  if (result.hit) showCoinGain(coinsPerHit);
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
    state = progress(finishGame(state));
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
      const image = document.createElement('img');
      image.src = thumbnails[`../assets/shop/${entry.id}.webp`] ?? '';
      image.alt = '';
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
      card.append(image, name, note, action);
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
    state = progress(reward(result.state, 'wake'));
    savePet(state);
    void play(sleepButton, 'چراغ‌ها روشن می‌شن…', result.message, () => kitchen.wake(reduceMotion.matches),
      pick(state.energy >= 90 ? lines.sleep.wakeRested : lines.sleep.wakeTired));
  } else {
    const sleepLine = pick(catchUp(state).energy < 30 ? lines.sleep.exhausted : lines.sleep.napping);
    const result = putToSleep(state);
    state = progress(result.state, 'slept');
    savePet(state);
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
  void play(medicineButton, 'چند قطره دارو برای دارچین…', result.message, () => kitchen.giveMedicine(reduceMotion.matches), pick(lines.health.medicine));
});

bathButton.addEventListener('click', () => {
  if (!ready || busy || room !== 'bathroom') return;
  const before = catchUp(state);
  const bathLine = pick(before.clean < 30 ? lines.bath.filthy : before.clean >= 70 ? lines.bath.alreadyClean : lines.bath.normal);
  const result = bathe(state);
  state = progress(reward(result.state, 'bath'), 'bathed');
  savePet(state);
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

const kitchen = new KitchenScene({
  onReady() {
    ready = true;
    for (const control of controls()) control.disabled = false;
    kitchen.setStill(reduceMotion.matches);
    kitchen.restore(room, state.asleep);
    renderPet();
    say(state.asleep
      ? 'دارچین هنوز خوابه. هر وقت خواستی بیدارش کن.'
      : 'دارچین رو نوازش کن، باهاش توپ‌بازی کن یا یه خوراکی بهش بده.');
    const bonus = claimDailyBonus(state);
    if (bonus.earned > 0) {
      state = progress(bonus.state, 'days');
      savePet(state);
      renderPet();
      showCoinGain(bonus.earned);
      say(`جایزهٔ امروز: ${numberFormat.format(bonus.earned)} سکه! از فروشگاه برای دارچین چیزی بخر.`);
    }
  },
  onFloorTap(x) {
    throwBall(x);
  },
  onPawTap(paw) {
    void pickPaw(paw);
  },
  onLoadError() {
    say('تصویرهای آشپزخونه باز نشدن. صفحه رو دوباره باز کن.');
  },
});

reduceMotion.addEventListener('change', () => kitchen.setStill(reduceMotion.matches));

const game = new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'room-view',
  ...roomSize,
  backgroundColor: '#b6a48b',
  scene: [kitchen],
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  audio: { noAudio: true },
});

// The room can change size without a window resize, e.g. when the phone's toolbar moves.
new ResizeObserver(() => game.scale.refresh()).observe(gameRoom);

// Lets a browser test step the animation frame by frame.
if (import.meta.env.DEV) Object.assign(window, { game });
if (import.meta.hot) import.meta.hot.dispose(() => game.destroy(true));
