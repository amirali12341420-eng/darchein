import Phaser from 'phaser';
import { feedingAssets, roomNights, roomTops, uiIcons, wearSheets } from './feeding-assets';
import { createFeedingWrist } from './feeding-wrist';
import type { Food } from './feeding';
import { KittenRig } from './kitten-rig';
import { OwnerRig, restingArm, type ArmPose } from './owner-rig';
import play from './kitten-play.json';
import guessArt from './kitten-guess.json';
import type { Paw } from './guess';
import { recolor } from './recolor';
import { item as shopItem } from './shop';
import rigFrames from './kitten-rig.json';
import bedroom from './bedroom.json';
import bath from './bath.json';
import health from './health.json';
import shopArt from './shop.json';
import type { PetState, Tease } from './feeding';
import type { GiftKind } from './gift';
import giftFlower from '../../assets/objects/gifts/flower.webp';
import lapNapSit from '../../assets/characters/owner/lap-nap-sit.webp';
import lapNapAsleep from '../../assets/characters/owner/lap-nap-asleep.webp';
import lapWearHat from '../../assets/characters/owner/lap-nap-wear-hat.webp';
import lapWearCollar from '../../assets/characters/owner/lap-nap-wear-collar.webp';
import lapWearBow from '../../assets/characters/owner/lap-nap-wear-bow.webp';

export const roomSize = { width: 720, height: 900 };
/** How much wall shows above the room on a tall phone screen; the game view is the room plus this strip. */
export const roomTop = 260;
export const viewSize = { width: roomSize.width, height: roomSize.height + roomTop };

const motionFrameSize = 256;
let kittenMotionScale = 1.06;
const feedingFrames = { upright: 4, lowering: 5, sniff: 6, nibble: 7 };
const walkKey = 'kitten-walk';
const walkFrameCount = 8;
const halfSitFrame = 8;
const playKey = 'kitten-play';
const playFrames = { crouch: 0, wiggle: 1, leap: 2, pin: 3, bat: 4, stretch: 5 };
const playFrameHalfWidth = play.cell.width / 2;
/** Distance from the sprite's centre to the tip of the front paw in the grounded play frames, facing right. */
const basePlayToe = (300 - play.cell.width / 2) * 1.06;
let playToe = basePlayToe;
const guessKey = 'kitten-guess';
/** Where the kitten sits for «گل یا پوچ», between her home and the owner so both paws are easy to reach. */
const guessSpot = { x: 250, y: 800 };
/** Floor areas the finger games use, kept clear of the owner on the right. */
const laserArea = { right: 340, top: 770, bottom: 830 };
const fishArea = { left: 60, right: 330 };
/** How much the blue night tint shows in the evening while the lights are on (full night is `nightStrength`). */
const eveningShade = 0.16;
const ballRadius = 15;
const floorY = 790;
const ballRest = { x: 382, y: floorY - ballRadius };
/** How far the swiping paw in the bat frame reaches ahead of the sprite's centre. */
const baseBatReach = play.frames.bat.reach.x * 1.06;
let batReach = baseBatReach;
/** Offset from the seated kitten to the standing sprite that keeps the front paws in place. */
const pawOffset = { right: -86, left: 34 };
/** How much bigger she has grown (1 is a small kitten). */
let growth = 1;
const walkSpeed = 0.27;
const wristRestAngle = -18;

const layout = {
  owner: { x: 510, y: 792, height: 423 },
  ownerLow: { x: 510, y: 820, height: 423 },
  kitten: { x: 146, y: 788, height: 263 },
  petting: { x: 282, y: 800 },
  nibbleMouth: { x: 232, y: 241 },
};

export type Room = 'kitchen' | 'bedroom' | 'bathroom';
/** The cat bed: centre of its base on the floor, and its width in the scene. */
const bed = { x: 292, y: 810, width: 275 };
/** Where the kitten sits when it is not doing anything, per room. */
const homes: Record<Room, { x: number; y: number }> = { kitchen: { x: 146, y: 788 }, bedroom: { x: 92, y: 788 }, bathroom: { x: 74, y: 788 } };
/** The washtub: centre of its base on the floor, and its width in the scene. */
const tub = { x: 245, y: 812, width: 200 };
/** Height of the feather wand in the scene. */
const wandSize = 95;
/** Where the kitten climbs out and gets towelled, between the tub and her knees. */
const dryingSpot = { x: 410, y: 788 };
/** Where the kitten sits for a check-up: in front of its bed, within her reach. */
const careSpot = { x: 338, y: 790 };
/** Kitten plates share the seated rig's frame: ground point and scale. */
const kittenGround = { x: 512, y: 922 };
const kittenPlateScale = 263 / ((1312 * 1024) / 1400);
const nightStrength = 0.42;
/** Everything moves at this fraction of the speed it was designed at, for a calmer feel. */
const pace = 0.82;

// Lap nap poses use the existing owner's head and floor anchors.
const lapNapPlate = { size: 1024, x: 512, y: 973.5 };
const lapNapCat = { x: 430, y: 718 };
const lapNapApproach = { x: 350, y: floorY - 2 };

type TouchZone = 'head' | 'body' | 'belly' | 'nose';
type KitchenEvents = {
  onReady: () => void; onLoadProgress?: (value: number) => void; onFloorTap: (x: number) => void; onPawTap: (paw: Paw) => void; onLoadError: () => void;
  /** Whether a finger on the kitten should pet her now (nothing else is playing). */
  canTouch?: () => boolean;
  onStroke?: (distance: number) => void; onBoop?: () => void; onTickle?: () => void; onScrubbed?: () => void; onTouchStart?: () => void;
  onLapNapTouch?: () => void;
};

export class KitchenScene extends Phaser.Scene {
  private kitten!: Phaser.GameObjects.Sprite;
  private ghost!: Phaser.GameObjects.Sprite;
  private lastSwap = 0;
  /** Hat and neck item drawn over the kitten sprite, frame for frame. */
  private wearSprites: Phaser.GameObjects.Sprite[] = [];
  private worn: { neck?: string; head?: string } = {};
  private kittenRig!: KittenRig;
  private owner!: OwnerRig;
  private feedingWrist!: ReturnType<typeof createFeedingWrist>;
  private kittenShadow!: Phaser.GameObjects.Ellipse;
  private ball!: Phaser.GameObjects.Image;
  private ballShadow!: Phaser.GameObjects.Ellipse;
  private loadFailed = false;
  private still = false;
  /** True while the kitten holds out both fists and a tap on them counts as a guess. */
  private pawsOpen = false;
  /** Which finger game is running: the laser dot or falling fish. */
  private playing: 'laser' | 'fish' | null = null;
  /** A finger on the kitten: where it started, how far it has stroked, and which part it is on. */
  private touch: { zone: TouchZone; last: { x: number; y: number }; distance: number; hearts: number } | null = null;
  private wishBubble?: Phaser.GameObjects.Container;
  private rigBaseScale = 1;
  private scrubbed = 0;
  private gameEnd = 0;
  private laserDot?: Phaser.GameObjects.Container;
  private laserTarget = { x: 200, y: 790 };
  private laserMovedAt = 0;
  private fishGoal = 200;
  private fishes: Phaser.GameObjects.Image[] = [];
  private room: Room = 'kitchen';
  private asleep = false;
  private kitchenThings: Phaser.GameObjects.GameObject[] = [];
  private bedroomThings: Phaser.GameObjects.GameObject[] = [];
  private bathroomThings: Phaser.GameObjects.GameObject[] = [];
  private bather!: Phaser.GameObjects.Image;
  private foam!: Phaser.GameObjects.Image;
  private wetKitten!: Phaser.GameObjects.Image;
  private towelKitten!: Phaser.GameObjects.Image;
  private sponge!: Phaser.GameObjects.Image;
  private holdingSponge = false;
  /** A prop that follows her palm: the thermometer or the medicine bottle. */
  private handProp!: Phaser.GameObjects.Image;
  private giftInHand?: Phaser.GameObjects.Image;
  /** A gift she carries in her mouth while she walks it over. */
  private giftInMouth?: Phaser.GameObjects.Image;
  private handPropOffset = { x: 0, y: 0 };
  private wand!: Phaser.GameObjects.Image;
  private plant!: Phaser.GameObjects.Image;
  private rug!: Phaser.GameObjects.Image;
  private kitchenBackground!: Phaser.GameObjects.Image;
  private bedroomDay!: Phaser.GameObjects.Image;
  private bedroomNight!: Phaser.GameObjects.Image;
  private nightShade!: Phaser.GameObjects.Rectangle;
  private bedroomNightTop?: Phaser.GameObjects.Image;
  /** Real evening (19:00 to 6:00): the rooms are lamp-lit and a light blue tint settles on everything. */
  private evening = false;
  private eveningLayers: Phaser.GameObjects.Image[] = [];
  private sleeper!: Phaser.GameObjects.Image;
  private blanket!: Phaser.GameObjects.Image;
  private nextSnore = 0;
  private lapNapPose?: Phaser.GameObjects.Image;
  /** Her hat and neckwear drawn on the lap-nap plate, one layer per slot. */
  private lapWear: Phaser.GameObjects.Image[] = [];

  constructor(private readonly eventsBridge: KitchenEvents) {
    super('kitchen');
  }

  preload() {
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () => { this.loadFailed = true; });
    this.load.on(Phaser.Loader.Events.PROGRESS, (value: number) => this.eventsBridge.onLoadProgress?.(value));
    this.load.image('kitchen', feedingAssets.kitchen);
    for (const [key, url] of Object.entries(roomTops)) this.load.image(key, url);
    for (const [key, url] of Object.entries(roomNights)) this.load.image(key, url);
    for (const [key, url] of Object.entries(uiIcons)) this.load.image(`ui-${key}`, url);
    this.load.image('bedroom-day', feedingAssets.bedroomDay);
    this.load.image('bedroom-night', feedingAssets.bedroomNight);
    this.load.image('lap-nap-sit', lapNapSit);
    this.load.image('lap-nap-asleep', lapNapAsleep);
    this.load.image('lap-wear-hat', lapWearHat);
    this.load.image('lap-wear-collar', lapWearCollar);
    this.load.image('lap-wear-bow', lapWearBow);
    this.load.image('bedroom-props', feedingAssets.bedroomProps);
    this.load.image('bathroom', feedingAssets.bathroom);
    this.load.image('bath-props', feedingAssets.bathProps);
    this.load.image('health-props', feedingAssets.healthProps);
    this.load.image('shop-props', feedingAssets.shopProps);
    this.load.image('yarn-ball-blue', feedingAssets.yarnBallBlue);
    this.load.image('kitten-rig', feedingAssets.kittenRig);
    this.load.image('owner-rig', feedingAssets.ownerRig);
    this.load.image('owner-low-hand', feedingAssets.lowHand);
    this.load.spritesheet('kitten-motion', feedingAssets.kittenMotion, { frameWidth: motionFrameSize, frameHeight: motionFrameSize });
    this.load.spritesheet(walkKey, feedingAssets.kittenWalk, { frameWidth: motionFrameSize, frameHeight: motionFrameSize });
    this.load.spritesheet('bowls', feedingAssets.bowls, { frameWidth: 256, frameHeight: 256 });
    this.load.image('yarn-ball', feedingAssets.yarnBall);
    this.load.image('gift-flower', giftFlower);
    this.load.spritesheet(playKey, feedingAssets.kittenPlay, { frameWidth: play.cell.width, frameHeight: play.cell.height });
    this.load.spritesheet(guessKey, feedingAssets.kittenGuess, { frameWidth: guessArt.cell.width, frameHeight: guessArt.cell.height });
    this.load.spritesheet('fish', feedingAssets.fish, { frameWidth: 192, frameHeight: 192 });
    // one overlay sheet per kitten sheet and wearable, laid out like the kitten sheet
    for (const [sheet, key, size] of [['walk', walkKey, { frameWidth: motionFrameSize, frameHeight: motionFrameSize }],
      ['motion', 'kitten-motion', { frameWidth: motionFrameSize, frameHeight: motionFrameSize }],
      ['play', playKey, { frameWidth: play.cell.width, frameHeight: play.cell.height }]] as const) {
      for (const item of ['hat', 'collar', 'bow'] as const) this.load.spritesheet(`${key}-wear-${item}`, wearSheets[`${sheet}-${item}`], size);
    }
    this.load.spritesheet('treats', feedingAssets.treats, { frameWidth: 256, frameHeight: 256 });
  }

  create() {
    if (this.loadFailed) {
      this.eventsBridge.onLoadError();
      return;
    }

    this.kitchenBackground = this.addBackground('kitchen');
    this.bedroomDay = this.addBackground('bedroom-day');
    this.bedroomNight = this.addBackground('bedroom-night').setAlpha(0);
    const shopTexture = this.textures.get('shop-props');
    for (const [name, f] of Object.entries(shopArt.frames)) shopTexture.add(name, 0, f.u, f.v, f.w, f.h);
    this.cameras.main.setScroll(0, -roomTop);
    // Draw order is creation order: each day picture first, then its evening one over it, then what stands in the room.
    const kitchenTop = this.addTop('kitchen-top');
    this.eveningLayers = [...this.addEvening('kitchen-night', 'kitchen-night-top')];
    // decor sits on the floor behind everyone
    this.rug = this.add.image(150, 800, 'shop-props', 'rug').setOrigin(0.5, 0.62).setVisible(false);
    this.rug.setScale(250 / this.rug.width);
    this.kitchenThings.push(this.kitchenBackground, ...kitchenTop, ...this.eveningLayers, this.rug, ...this.addBowl(58, 754, 0));
    // the green water bowl (frame 1) stood right where she sits and peeked out behind her like a second food bowl, so it is left out
    this.plant = this.add.image(36, 770, 'shop-props', 'plant').setOrigin(0.5, 1).setVisible(false);
    this.plant.setScale(250 / this.plant.height);
    const bedroomDayTop = this.addTop('bedroom-day-top');
    this.bedroomNightTop = this.addTop('bedroom-night-top')[0];
    this.bedroomNightTop?.setAlpha(0);
    this.bedroomThings.push(this.bedroomDay, ...bedroomDayTop, this.bedroomNight, ...(this.bedroomNightTop ? [this.bedroomNightTop] : []), this.plant, ...this.addBed());
    // the day picture is made first so the evening one, made after it, draws over it (the other way round it stayed day)
    const bathDay = [this.addBackground('bathroom'), ...this.addTop('bathroom-top')];
    const bathEvening = this.addEvening('bathroom-night', 'bathroom-night-top');
    this.eveningLayers.push(...bathEvening);
    this.bathroomThings.push(...bathDay, ...bathEvening, ...this.addTub());
    this.add.ellipse(layout.owner.x + 22, layout.owner.y - 7, 287, 36, 0x62411f, 0.21);
    this.kittenShadow = this.add.ellipse(layout.kitten.x, layout.kitten.y - 7, 149, 24, 0x62411f, 0.23);
    // Petting needs the arm over the kitten; feeding needs the kitten's muzzle over the palm.
    this.kittenRig = new KittenRig(this, 'kitten-rig', layout.kitten.height);
    this.rigBaseScale = this.kittenRig.root.scaleX;
    this.owner = new OwnerRig(this, 'owner-rig', layout.owner.height);
    this.owner.root.setPosition(layout.owner.x, layout.owner.y);
    this.feedingWrist = createFeedingWrist(this, 'owner-low-hand', layout.ownerLow);
    this.feedingWrist.pose.setAlpha(0);
    this.ballShadow = this.add.ellipse(ballRest.x, floorY, 30, 8, 0x62411f, 0.25);
    this.ball = this.add.image(ballRest.x, ballRest.y, 'yarn-ball').setDisplaySize(ballRadius * 2, ballRadius * 2);
    this.kitchenThings.push(this.ballShadow, this.ball);
    this.kitten = this.add.sprite(layout.kitten.x, layout.kitten.y, 'kitten-motion').setOrigin(0.5, 1);
    this.wearSprites = [this.add.sprite(0, 0, 'kitten-motion').setVisible(false), this.add.sprite(0, 0, 'kitten-motion').setVisible(false)];
    this.ghost = this.add.sprite(0, 0, 'kitten-motion').setVisible(false);
    // wet, shaking and towelled poses stand in for the rig at its exact place
    this.wetKitten = this.add.image(0, 0, 'bath-props', 'wet').setVisible(false);
    this.towelKitten = this.add.image(0, 0, 'bath-props', 'towel').setVisible(false);
    this.sponge = this.add.image(0, 0, 'bath-props', 'sponge').setVisible(false).setDepth(3).setData('scale', 1);
    const healthTexture = this.textures.get('health-props');
    for (const [name, f] of Object.entries(health.frames)) healthTexture.add(name, 0, f.u, f.v, f.w, f.h);
    this.handProp = this.add.image(0, 0, 'health-props', 'thermometer').setVisible(false).setDepth(3);
    const wandFrame = shopArt.frames.wand;
    this.wand = this.add.image(0, 0, 'shop-props', 'wand').setVisible(false).setDepth(3)
      .setOrigin(shopArt.wandGrip.x / wandFrame.w, shopArt.wandGrip.y / wandFrame.h).setScale(wandSize / wandFrame.h).setAngle(-12);
    this.sitAt(layout.kitten);
    // Night tints everything in the room, characters included.
    this.nightShade = this.add.rectangle(0, -roomTop, viewSize.width, viewSize.height, 0x5b6496)
      .setOrigin(0).setBlendMode(Phaser.BlendModes.MULTIPLY).setAlpha(0).setDepth(10);
    this.showRoom('kitchen');
    this.tweens.timeScale = pace;
    this.time.timeScale = pace;
    this.anims.globalTimeScale = pace;
    this.anims.create({ key: walkKey, frames: this.anims.generateFrameNumbers(walkKey, { start: 0, end: walkFrameCount - 1 }), frameRate: 16, repeat: -1 });
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
      if (this.playing) {
        this.steer(pointer);
        return;
      }
      if (this.pawsOpen) {
        const paw = this.pawAt(pointer.worldX, pointer.worldY);
        if (paw) this.eventsBridge.onPawTap(paw);
        return;
      }
      if (this.lapNapContains(pointer.worldX, pointer.worldY)) {
        this.eventsBridge.onLapNapTouch?.();
        return;
      }
      const zone = this.zoneAt(pointer.worldX, pointer.worldY);
      if (zone && (this.eventsBridge.canTouch?.() ?? false)) {
        this.touch = { zone, last: { x: pointer.worldX, y: pointer.worldY }, distance: 0, hearts: 0 };
        this.scrubbed = 0;
        this.eventsBridge.onTouchStart?.();
      }
    });
    // A floor tap throws the ball on release, and only if the finger stayed put (a swipe changes rooms instead).
    this.input.on(Phaser.Input.Events.POINTER_UP, (pointer: Phaser.Input.Pointer) => {
      if (this.touch) {
        this.endTouch();
        return;
      }
      if (this.playing || this.pawsOpen || this.room !== 'kitchen') return;
      if (Phaser.Math.Distance.Between(pointer.downX, pointer.downY, pointer.upX, pointer.upY) > 14) return;
      if (pointer.worldY > 690 && pointer.worldY < 890 && pointer.worldX < 420) this.eventsBridge.onFloorTap(pointer.worldX);
    });
    this.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer: Phaser.Input.Pointer) => {
      if (this.playing && pointer.isDown) this.steer(pointer);
      if (this.touch && pointer.isDown) this.moveTouch(pointer.worldX, pointer.worldY);
    });
    this.eventsBridge.onReady();
  }

  override update(time: number, delta: number) {
    if (this.loadFailed) return;
    if (this.playing === 'fish') this.runToFish(delta);
    this.bedroomNightTop?.setAlpha(this.bedroomNight.alpha);
    if (this.playing === 'laser' && this.laserDot) {
      // left alone, the dot wanders; the jitter keeps it alive like a real pointer
      if (time - this.laserMovedAt > 1400) {
        this.laserTarget = { x: Phaser.Math.Between(this.laserLeft(), laserArea.right), y: Phaser.Math.Between(laserArea.top, laserArea.bottom) };
        this.laserMovedAt = time;
      }
      const ease = Math.min(1, delta / 60);
      this.laserDot.x += (this.laserTarget.x - this.laserDot.x) * ease + Math.sin(time / 37) * 0.6;
      this.laserDot.y += (this.laserTarget.y - this.laserDot.y) * ease + Math.cos(time / 41) * 0.6;
    }
    this.kittenRig.draw(time, this.still);
    this.owner.draw(time, this.still);
    this.positionWish();
    this.syncWear();
    this.breatheOnLap(time);
    this.syncLapWear();
    if (this.holdingSponge) {
      const palm = this.owner.palm();
      this.sponge.setPosition(palm.x - 6, palm.y + 8);
    }
    if (this.wand.visible) {
      const palm = this.owner.palm();
      this.wand.setPosition(palm.x - 4, palm.y + 4);
    }
    if (this.handProp.visible) {
      const palm = this.owner.palm();
      this.handProp.setPosition(palm.x + this.handPropOffset.x, palm.y + this.handPropOffset.y);
    }
    if (this.giftInHand) {
      const { x, y } = this.owner.palm();
      this.giftInHand.setPosition(x, y);
    }
    if (this.giftInMouth) this.holdInMouth(this.giftInMouth);
    if (this.asleep && !this.still) {
      // slow sleeping breaths, and a little "z" now and then
      const breath = 1 + Math.sin(time / 900) * 0.012;
      this.sleeper.setScale(this.sleeper.getData('scale'), this.sleeper.getData('scale') * breath);
      this.blanket.setScale(this.blanket.getData('scale'), this.blanket.getData('scale') * breath);
      if (time > this.nextSnore) {
        this.nextSnore = time + 2600;
        this.floatZ();
      }
    }
  }

  /** Puts the scene back the way the saved game left it. */
  restore(room: Room, asleep: boolean) {
    this.showRoom(room);
    this.sitAt(homes[room]);
    if (!asleep) return;
    this.asleep = true;
    this.kittenRig.root.setVisible(false);
    this.kitten.setVisible(false);
    this.kittenShadow.setVisible(false);
    this.sleeper.setVisible(true).setAlpha(1);
    this.blanket.setVisible(true).setCrop();
    this.bedroomNight.setAlpha(1);
    this.nightShade.setAlpha(nightStrength);
  }

  async goToRoom(room: Room, reducedMotion: boolean): Promise<void> {
    if (!reducedMotion) await this.fade(false);
    this.showRoom(room);
    this.kittenRig.reset();
    this.sitAt(homes[room]);
    if (!reducedMotion) await this.fade(true);
  }

  /** A sleepy yawn, used when the kitten is too tired to play. */
  async yawn(reducedMotion: boolean): Promise<void> {
    const kitten = this.kittenRig;
    kitten.mouth = 'yawn';
    if (!reducedMotion) {
      this.tweens.add({ targets: kitten.pose, headY: -6, tilt: -4, ears: 0.4, duration: 300, yoyo: true, hold: 500, ease: 'Sine.easeInOut' });
    }
    await this.wait(1100);
    kitten.reset();
  }

  // Lap nap: the combined sleep plate receives the kitten as it climbs up.
  async beginLapNap(reducedMotion: boolean, signal: AbortSignal) {
    const root = this.owner.root;
    const pose = this.lapNapPose ??= this.add.image(root.x, root.y, 'lap-nap-sit').setDepth(1)
      .setOrigin(lapNapPlate.x / lapNapPlate.size, lapNapPlate.y / lapNapPlate.size);
    const size = lapNapPlate.size * root.scaleX;
    pose.setTexture('lap-nap-sit').setDisplaySize(size, size).setVisible(false);

    if (!reducedMotion) {
      await this.walkTo(lapNapApproach.x, lapNapApproach.y);
      if (signal.aborted) return false;
      this.liftLapKittenLayers(true);
      pose.setVisible(true).setAlpha(0);
      this.tweens.add({ targets: root, alpha: 0, duration: 200 });
      this.tweens.add({ targets: pose, alpha: 1, duration: 200 });
      await this.wait(220);
      if (signal.aborted) return false;

      await this.moveLapKitten(true);
      if (signal.aborted) return false;
    }

    this.kittenRig.root.setVisible(false);
    this.kitten.stop().setVisible(false);
    this.ghost.setVisible(false);
    this.kittenShadow.setVisible(false);
    root.setAlpha(0);
    pose.setTexture('lap-nap-asleep').setVisible(true).setAlpha(1);
    return true;
  }

  async endLapNap(reducedMotion: boolean) {
    const root = this.owner.root;
    const pose = this.lapNapPose;
    this.kittenShadow.setVisible(true);
    if (!reducedMotion && pose?.visible) {
      const wasSleeping = pose.texture.key === 'lap-nap-asleep';
      const size = lapNapPlate.size * root.scaleX;
      pose.setTexture('lap-nap-sit').setDisplaySize(size, size);
      if (wasSleeping) await this.moveLapKitten(false);
      this.sitAt({ x: lapNapApproach.x + 30, y: lapNapApproach.y });
      this.ghost.setVisible(false);
      this.tweens.add({ targets: pose, alpha: 0, duration: 200 });
      this.tweens.add({ targets: root, alpha: 1, duration: 200 });
      await this.wait(220);
    }
    pose?.setVisible(false);
    root.setAlpha(1);
    this.liftLapKittenLayers(false);
    this.kittenRig.reset();
    await this.goHome(reducedMotion);
  }

  private liftLapKittenLayers(on: boolean) {
    this.kitten.setDepth(on ? 2 : 0);
    for (const wear of this.wearSprites) wear.setDepth(on ? 3 : 0);
  }

  private moveLapKitten(up: boolean): Promise<void> {
    const lap = this.lapNapCatCentre();
    const progress = { t: up ? 0 : 1 };
    const sprite = this.kitten.stop().setVisible(true).setFlipX(!up).setOrigin(0.5, 1);
    this.ghost.setVisible(false);
    const place = () => {
      const t = progress.t;
      sprite.setTexture(playKey, t > 0.55 ? playFrames.pin : playFrames.leap);
      sprite.setPosition(
        Phaser.Math.Linear(lapNapApproach.x, lap.x, t),
        Phaser.Math.Linear(lapNapApproach.y, lap.y + 44, t) - Math.sin(t * Math.PI) * 18,
      ).setScale(kittenMotionScale * (1 - 0.3 * t));
    };
    place();
    return new Promise((resolve) => this.tweens.add({
      targets: progress, t: up ? 1 : 0, duration: 340, ease: 'Sine.easeInOut', onUpdate: place,
      onComplete: () => resolve(),
    }));
  }

  private lapNapCatCentre() {
    const root = this.owner.root;
    return {
      x: root.x + (lapNapCat.x - lapNapPlate.x) * root.scaleX,
      y: root.y + (lapNapCat.y - lapNapPlate.y) * root.scaleX,
    };
  }

  private lapNapContains(x: number, y: number) {
    if (!this.lapNapPose?.visible || this.lapNapPose.texture.key !== 'lap-nap-asleep') return false;
    const centre = this.lapNapCatCentre();
    const scale = this.owner.root.scaleX;
    return Math.abs(x - centre.x) <= 165 * scale && Math.abs(y - centre.y) <= 120 * scale;
  }

  /** What she wears stays on while she sleeps on the lap: layers cut to the lap plate, moved and breathing with it. */
  private syncLapWear() {
    const pose = this.lapNapPose;
    const asleep = Boolean(pose?.visible && pose.texture.key === 'lap-nap-asleep');
    [this.worn.head, this.worn.neck].forEach((id, slot) => {
      const base = id ? shopItem(id)?.base ?? id : undefined;
      const key = id && this.textures.exists(`lap-wear-${id}`) ? `lap-wear-${id}` : `lap-wear-${base}`;
      const layer = this.lapWear[slot];
      if (!asleep || !pose || !id || !this.textures.exists(key)) {
        layer?.setVisible(false);
        return;
      }
      const image = layer ?? (this.lapWear[slot] = this.add.image(0, 0, key).setDepth(pose.depth + 0.1));
      image.setTexture(key).setVisible(true).setOrigin(pose.originX, pose.originY).setPosition(pose.x, pose.y)
        .setScale(pose.scaleX, pose.scaleY).setAlpha(pose.alpha);
    });
  }

  private breatheOnLap(time: number) {
    const pose = this.lapNapPose;
    if (!pose?.visible || pose.texture.key !== 'lap-nap-asleep') return;
    pose.scaleY = pose.scaleX * (this.still ? 1 : 1 + Math.sin(time / 1000) * 0.007);
  }

  /** Into the bed, under the blanket, lights down. */
  async sleep(reducedMotion: boolean): Promise<void> {
    const { owner } = this;
    const kitten = this.kittenRig;
    const into = { x: bed.x - bed.width * 0.2, y: floorY - 2 };

    if (!reducedMotion) {
      await this.yawn(false);
      await this.walkTo(into.x, into.y);
      this.kitten.stop().setVisible(false);
      this.kittenShadow.setVisible(false);
      this.sleeper.setVisible(true).setAlpha(0);
      this.tweens.add({ targets: this.sleeper, alpha: 1, duration: 220 });
      await this.wait(260);
      await Promise.all([this.lean(true), this.moveArm(owner.reach({ x: bed.x + 30, y: bed.y - 8 }, -30), 480)]);
      this.blanket.setVisible(true);
      await this.pullBlanket(true);
      void this.moveArm(restingArm, 600);
      void this.lean(false);
      await this.switchLights(false, 900);
    } else {
      kitten.root.setVisible(false);
      this.kitten.setVisible(false);
      this.kittenShadow.setVisible(false);
      this.sleeper.setVisible(true).setAlpha(1);
      this.blanket.setVisible(true).setCrop();
      this.bedroomNight.setAlpha(1);
      this.nightShade.setAlpha(nightStrength);
    }
    this.asleep = true;
    this.nextSnore = this.time.now + 900;
  }

  /** Lights up, blanket off, a long stretch and a yawn. */
  async wake(reducedMotion: boolean): Promise<void> {
    const { owner } = this;
    this.asleep = false;
    this.sleeper.setScale(this.sleeper.getData('scale'));
    this.blanket.setScale(this.blanket.getData('scale'));
    const seat = { x: bed.x - bed.width * 0.62, y: floorY - 2 };

    if (reducedMotion) {
      this.bedroomNight.setAlpha(this.evening ? 1 : 0);
      this.nightShade.setAlpha(this.evening ? eveningShade : 0);
      this.blanket.setVisible(false);
      this.sleeper.setVisible(false);
      this.sitAt(seat);
      return;
    }

    await this.switchLights(true, 700);
    await Promise.all([this.lean(true), this.moveArm(owner.reach({ x: bed.x + 20, y: bed.y - 70 }, -20), 480)]);
    await this.pullBlanket(false);
    this.blanket.setVisible(false);
    void this.moveArm(restingArm, 600);
    void this.lean(false);
    await this.wait(200);

    this.tweens.add({ targets: this.sleeper, alpha: 0, duration: 200 });
    await this.wait(200);
    this.sleeper.setVisible(false);
    this.showPlayFrame(playFrames.stretch, Math.max(seat.x + 65, playFrameHalfWidth * kittenMotionScale), false);
    await this.wait(600);
    await this.sitDown(seat);
    await this.yawn(false);
  }

  /** Turns off idle movement for people who prefer reduced motion. */
  setStill(still: boolean) {
    this.still = still;
  }

  async pet(reducedMotion: boolean): Promise<void> {
    const { kittenRig: kitten, owner } = this;
    const spot = layout.petting;

    if (!reducedMotion) {
      await this.walkTo(spot.x + pawOffset.right, spot.y);
      await this.sitDown(spot);
    } else {
      this.sitAt(spot);
    }
    kitten.lookUp = true;
    const above = owner.reach({ x: kitten.crown().x + 10, y: kitten.crown().y - 34 }, 8);

    if (reducedMotion) {
      Object.assign(kitten.pose, { tilt: 5, ears: 1, lids: 1 });
      kitten.draw(0, true);
      Object.assign(owner.arm, owner.reach(kitten.crown(), 0));
      kitten.mouth = 'smile';
      owner.joy = true;
      await this.wait(1400);
    } else {
      await this.moveArm(above, 520);
      owner.joy = true;
      this.tweens.add({ targets: kitten.pose, ears: 1, lids: 1, headY: 7, tilt: 3, duration: 260, ease: 'Sine.easeOut' });
      await this.moveArm(owner.reach(kitten.crown(), 0), 260);
      kitten.mouth = 'smile';
      this.tweens.add({ targets: kitten.pose, purr: 1, duration: 300 });
      await this.stroke(3);
      this.showHeart({ x: spot.x - 60, y: spot.y - 60 });
      kitten.mouth = 'open';
      await this.wait(420);
      kitten.mouth = 'smile';
      this.tweens.add({ targets: kitten.pose, ears: 0, lids: 0, headX: 0, headY: 0, tilt: 0, purr: 0, duration: 380, ease: 'Sine.easeInOut' });
      await this.moveArm(restingArm, 620);
    }

    kitten.reset();
    Object.assign(owner.arm, restingArm);
    owner.joy = false;
    await this.goHome(reducedMotion);
  }

  /** She rolls the ball across the floor; the kitten stalks it, pounces and bats it back to her. */
  async playBall(target: number | undefined, reducedMotion: boolean): Promise<void> {
    const { owner } = this;
    // The kitten bats from the ball's left side, so the ball has to stop far enough from the room's left edge.
    const spot = Phaser.Math.Clamp(target ?? Phaser.Math.Between(180, 300), 170, 320);
    const toLeft = spot < this.kittenRig.root.x;
    this.kittenRig.lookUp = true;

    if (reducedMotion) {
      this.placeBall(spot);
      this.showPlayFrame(playFrames.pin, spot + (toLeft ? playToe - 10 : 10 - playToe), toLeft);
      owner.joy = true;
      await this.wait(1200);
      this.placeBall(ballRest.x);
      owner.joy = false;
      this.kittenRig.reset();
      this.sitAt({ x: this.kitten.x - pawOffset.right, y: floorY - 2 });
      return;
    }

    // pick the ball up from the floor
    await Promise.all([this.lean(true), this.moveArm(owner.reach({ x: this.ball.x + 4, y: this.ball.y - 10 }, -24), 420)]);
    const carry = () => {
      const palm = owner.palm();
      this.ball.setPosition(palm.x - 4, palm.y + 10);
      this.ballShadow.setPosition(this.ball.x, floorY).setAlpha(0.25 - (floorY - ballRadius - this.ball.y) / 200);
    };
    const swing = owner.reach({ x: ballRest.x + 34, y: ballRest.y - 26 }, -10);
    await this.moveArm(swing, 200, carry);
    await this.moveArm(owner.reach({ x: ballRest.x - 70, y: ballRest.y - 12 }, -30), 170, carry);

    // release: the arm goes home while the ball rolls on its own
    void this.moveArm(restingArm, 520);
    void this.lean(false);
    const rolled = this.rollBall(spot, 1050);
    await this.wait(260);
    const caught = this.chase(spot);
    await rolled;
    await caught;

    owner.joy = true;
    this.showHeart({ x: spot, y: floorY - 150 });
    await this.wait(380);
    await this.batBack(spot);
    owner.joy = false;
  }

  /** Dust shows on the fur once cleanliness falls below 60. */
  setDirt(clean: number) {
    this.kittenRig.dirt = Phaser.Math.Clamp((60 - clean) / 40, 0, 1);
  }

  /** What the shop changed: worn items, the yarn ball in use and decor in the rooms. */
  applyLook(state: PetState) {
    this.dressKitten(state.worn);
    this.ball.setTexture(state.ball === 'blue-yarn' ? 'yarn-ball-blue' : 'yarn-ball').setDisplaySize(ballRadius * 2, ballRadius * 2);
    this.rug.setData('placed', state.decor.includes('rug')).setVisible(this.room === 'kitchen' && state.decor.includes('rug'));
    this.plant.setData('placed', state.decor.includes('plant')).setVisible(this.room === 'bedroom' && state.decor.includes('plant'));
  }

  /** She dangles the feather wand; the kitten stalks, swats it three times and leaps. */
  async playWand(reducedMotion: boolean): Promise<void> {
    const { owner } = this;
    const kittenX = 112;
    const feathers = () => this.wandTip();
    if (reducedMotion) {
      this.wand.setVisible(true);
      Object.assign(owner.arm, owner.reach({ x: 336, y: 690 }, -20));
      this.showPlayFrame(playFrames.bat, kittenX, false);
      owner.joy = true;
      await this.wait(1300);
      owner.joy = false;
      this.wand.setVisible(false);
      Object.assign(owner.arm, restingArm);
      this.kittenRig.reset();
      this.sitAt(homes.kitchen);
      return;
    }

    this.kittenRig.lookUp = true;
    this.wand.setVisible(true).setScale(0.001);
    this.tweens.add({ targets: this.wand, scale: wandSize / shopArt.frames.wand.h, duration: 200 });
    await Promise.all([this.lean(true), this.moveArm(owner.reach({ x: 345, y: 765 }, -20), 420)]);
    const wave = (times: number, duration: number) => new Promise<void>((resolve) => {
      const swing = { t: 0 };
      this.tweens.add({
        targets: swing, t: Math.PI * 2 * times, duration,
        onUpdate: () => Object.assign(owner.arm, owner.reach({ x: 345 + Math.sin(swing.t) * 14, y: 765 + Math.cos(swing.t * 2) * 6 }, -20 + Math.sin(swing.t) * 8)),
        onComplete: () => resolve(),
      });
    });
    void wave(2, 1400);
    await this.walkTo(kittenX, floorY - 2);
    this.showPlayFrame(playFrames.crouch, kittenX, false);
    await this.wait(300);
    for (let i = 0; i < 2; i++) {
      this.showPlayFrame(playFrames.wiggle, kittenX, false);
      await this.wait(120);
      this.showPlayFrame(playFrames.crouch, kittenX, false);
      await this.wait(120);
    }
    for (let i = 0; i < 3; i++) {
      this.showPlayFrame(playFrames.bat, kittenX, false);
      this.bubbleFeather(feathers());
      void wave(0.5, 260);
      await this.wait(200);
      this.showPlayFrame(playFrames.crouch, kittenX, false);
      await this.wait(200);
    }
    // a leap straight up after the feathers
    this.showPlayFrame(playFrames.leap, kittenX + 20, false);
    void this.moveArm(owner.reach({ x: 350, y: 700 }, -10), 220);
    await new Promise<void>((resolve) => {
      this.tweens.add({ targets: this.kitten, y: floorY - 70, duration: 230, ease: 'Sine.easeOut', yoyo: true, onComplete: () => resolve() });
    });
    this.showPlayFrame(playFrames.pin, kittenX + 40, false);
    owner.joy = true;
    this.showHeart({ x: kittenX + 60, y: floorY - 130 });
    await this.wait(600);
    this.tweens.add({ targets: this.wand, scale: 0.001, duration: 180, onComplete: () => this.wand.setVisible(false) });
    void this.moveArm(restingArm, 520);
    void this.lean(false);
    await this.sitDown({ x: kittenX + 100, y: floorY - 2 });
    owner.joy = false;
    this.kittenRig.reset();
    await this.goHome(false);
  }

  private wandTip() {
    const dx = (shopArt.wandTip.x - shopArt.wandGrip.x) * this.wand.scaleX;
    const dy = (shopArt.wandTip.y - shopArt.wandGrip.y) * this.wand.scaleY;
    const turn = this.wand.rotation;
    return { x: this.wand.x + dx * Math.cos(turn) - dy * Math.sin(turn), y: this.wand.y + dx * Math.sin(turn) + dy * Math.cos(turn) };
  }

  private bubbleFeather(at: { x: number; y: number }) {
    for (let i = 0; i < 3; i++) {
      const fluff = this.add.ellipse(at.x, at.y, 5, 9, [0xfff6e0, 0xc96f4a, 0x9fb893][i], 0.9).setDepth(4).setAngle(Phaser.Math.Between(0, 180));
      this.tweens.add({ targets: fluff, x: at.x + Phaser.Math.Between(-30, 30), y: at.y + Phaser.Math.Between(10, 50), angle: '+=180', alpha: 0, duration: 700, onComplete: () => fluff.destroy() });
    }
  }

  /** She tugs the tail, blows in its face or pokes its belly; the kitten puffs up, hisses and swipes at her. */
  async tease(kind: Tease, reducedMotion: boolean): Promise<void> {
    const kitten = this.kittenRig;
    const { owner } = this;
    const spot = layout.petting;
    if (reducedMotion) {
      this.sitAt(spot);
    } else {
      await this.walkTo(spot.x + pawOffset.right, spot.y);
      await this.sitDown(spot);
    }

    const target = kind === 'tail' ? kitten.bodyPoint(640, 860) : kind === 'poke' ? kitten.bodyPoint(500, 650) : null;
    owner.joy = true;
    if (target && !reducedMotion) {
      await Promise.all([this.lean(true), this.moveArm(owner.reach({ x: target.x + 30, y: target.y - 20 }, kind === 'tail' ? -30 : -60), 420)]);
      for (let i = 0; i < 2; i++) {
        await this.moveArm(owner.reach(target, kind === 'tail' ? -30 : -60), 120);
        await this.moveArm(owner.reach({ x: target.x + (kind === 'tail' ? 22 : 14), y: target.y - 6 }, kind === 'tail' ? -24 : -60), 140);
      }
    } else if (!reducedMotion) {
      // three little puffs of air from her face to the kitten's
      const face = kitten.point(566, 360);
      for (let i = 0; i < 3; i++) {
        const puff = this.add.text(460, 470, '~', { fontFamily: 'sans-serif', fontSize: '30px', color: '#ffffff', stroke: '#9ab0c4', strokeThickness: 3 })
          .setOrigin(0.5).setDepth(4).setAlpha(0.9);
        this.tweens.add({ targets: puff, x: face.x + 20, y: face.y, alpha: 0.2, scale: 1.4, delay: i * 140, duration: 420, onComplete: () => puff.destroy() });
      }
      await this.wait(600);
    }

    // the kitten puffs up and hisses
    kitten.mouth = 'angry';
    owner.joy = false;
    if (!reducedMotion) {
      this.tweens.add({ targets: kitten.pose, ears: 1, tilt: -7, headX: -9, duration: 140, ease: 'Back.easeOut' });
      const full = kitten.root.scaleX;
      this.tweens.add({ targets: kitten.root, scaleY: full * 1.07, scaleX: full * 1.04, duration: 120, yoyo: true, hold: 500 });
      this.tweens.add({ targets: kitten.root, x: kitten.root.x - 2, duration: 40, yoyo: true, repeat: 7 });
      this.angerMark(kitten.point(640, 160));
    }
    await this.wait(reducedMotion ? 1300 : 900);

    if (!reducedMotion) {
      // a swipe at her hand, then she pulls back
      this.showPlayFrame(playFrames.bat, spot.x + pawOffset.right + 10, false);
      owner.surprised = true;
      void this.moveArm(owner.reach({ x: 360, y: 640 }, -10), 180);
      await this.wait(260);
      this.sitAt(spot);
      kitten.mouth = 'angry';
      void this.moveArm(restingArm, 500);
      void this.lean(false);
      await this.wait(500);
      owner.surprised = false;
    } else {
      Object.assign(owner.arm, restingArm);
    }
    kitten.reset();
    await this.goHome(reducedMotion);
  }

  /** «گل یا پوچ»: she comes to the middle of the kitchen and sits up with both paws closed. */
  async startGuess(reducedMotion: boolean): Promise<void> {
    if (reducedMotion) {
      this.sitAt(guessSpot);
    } else {
      await this.walkTo(guessSpot.x + pawOffset.right, guessSpot.y);
      await this.sitDown(guessSpot);
    }
    this.showGuessPose('fists', reducedMotion ? 0 : 260);
    await this.wait(reducedMotion ? 100 : 400);
  }

  /** Paws behind her back, a little sway while she swaps the flower around, then both fists come out again. */
  async hideFlower(reducedMotion: boolean): Promise<void> {
    this.pawsOpen = false;
    const kitten = this.kittenRig;
    this.showGuessPose('behind', reducedMotion ? 0 : 200);
    if (!reducedMotion) {
      await this.wait(220);
      await new Promise<void>((resolve) => {
        this.tweens.add({ targets: kitten.root, angle: { from: -3, to: 3 }, duration: 260, ease: 'Sine.easeInOut', yoyo: true, repeat: 2, onComplete: () => resolve() });
      });
      this.tweens.add({ targets: kitten.root, angle: 0, duration: 140, ease: 'Sine.easeOut' });
      await this.wait(160);
    } else {
      await this.wait(500);
    }
    this.showGuessPose('fists', reducedMotion ? 0 : 200);
    await this.wait(reducedMotion ? 100 : 260);
    this.pawsOpen = true;
  }

  /** She opens the paw that was picked; after a miss she also shows where the flower really was. */
  async reveal(paw: Paw, flower: Paw, reducedMotion: boolean): Promise<void> {
    this.pawsOpen = false;
    const hit = paw === flower;
    this.showGuessPose(`${paw}-${hit ? 'flower' : 'empty'}`, reducedMotion ? 0 : 160);
    // she laughs at a right guess and is caught out by an empty paw
    const { owner } = this;
    owner.joy = hit;
    owner.surprised = !hit;
    if (!reducedMotion) {
      const kitten = this.kittenRig;
      const full = kitten.root.scaleY;
      this.tweens.add({ targets: kitten.root, scaleY: full * 1.025, duration: 140, yoyo: true, ease: 'Sine.easeOut' });
      if (hit) {
        const at = kitten.bodyPoint(guessArt.paws[paw].x, guessArt.paws[paw].y - 90);
        this.sparkle(at.x, at.y + 20);
      }
    }
    await this.wait(reducedMotion ? 700 : 1100);
    if (hit) {
      owner.joy = false;
      return;
    }
    // the flower turns up in the other paw and she sees the funny side
    this.showGuessPose(`${flower}-flower`, reducedMotion ? 0 : 200);
    owner.surprised = false;
    owner.joy = true;
    await this.wait(reducedMotion ? 700 : 1000);
    owner.joy = false;
  }

  /** Back to the ordinary sitting kitten and home. */
  async endGuess(reducedMotion: boolean): Promise<void> {
    this.pawsOpen = false;
    const kitten = this.kittenRig;
    kitten.usePlate(this, null, 0, guessArt.crop, guessArt.scale, reducedMotion ? 0 : 220);
    kitten.root.setAngle(0);
    kitten.reset();
    await this.wait(reducedMotion ? 0 : 260);
    await this.goHome(reducedMotion);
  }

  private showGuessPose(name: keyof typeof guessArt.frames, fade: number) {
    this.kittenRig.usePlate(this, guessKey, guessArt.frames[name], guessArt.crop, guessArt.scale, fade);
  }

  // Gift: bring the seated kitten within reach, then hand the same prop from her paw to the owner.
  async presentGift(kind: GiftKind, reducedMotion: boolean, onHandover: () => (() => void) | undefined) {
    const { owner, kittenRig: kitten } = this;
    // where she sits for «گل یا پوچ»: far enough out that the owner's arm reaches forward instead of folding over her chest
    const seat = guessSpot;
    const flower = kind === 'flower';
    if (!flower) {
      // she has picked up the yarn: the one on the floor goes with her
      this.ball.setVisible(false);
      this.ballShadow.setVisible(false);
    }
    if (!reducedMotion) {
      // she walks it over in her mouth, then sits up and offers it in her paw
      this.giftInMouth = flower
        ? this.add.image(0, 0, 'gift-flower').setOrigin(12 / 56, 74 / 78).setScale(0.62 * kittenMotionScale)
        : this.add.image(0, 0, this.ball.texture.key).setOrigin(0.5, 0.35).setDisplaySize(30, 30);
      this.giftInMouth.setDepth(3);
      this.holdInMouth(this.giftInMouth);
      try {
        await this.walkTo(seat.x + pawOffset.right, seat.y);
      } finally {
        this.giftInMouth.destroy();
        this.giftInMouth = undefined;
      }
    }
    this.sitAt(seat);
    this.ghost.setVisible(false);
    const grip = kitten.bodyPoint(guessArt.crop.x + 290 / guessArt.scale, guessArt.crop.y + 236 / guessArt.scale);
    const prop = this.add.image(grip.x, grip.y, flower ? 'gift-flower' : this.ball.texture.key).setDepth(3);
    this.showGuessPose(flower ? 'right-flower' : 'right-empty', 0);
    if (flower) {
      prop.setOrigin(12 / 56, 74 / 78).setScale(kitten.root.scaleX / guessArt.scale).setVisible(false);
    } else {
      prop.setOrigin(0.5, 0.8).setDisplaySize(36, 36);
    }

    let closePhoto: (() => void) | undefined;
    try {
      if (!reducedMotion) {
        await this.wait(420);
        await this.moveArm(owner.reach(grip, -28), 600);
      } else {
        Object.assign(owner.arm, owner.reach(grip, -28));
      }
      this.showGuessPose('right-empty', 0);
      const palm = owner.palm();
      prop.setPosition(palm.x, palm.y).setVisible(true);
      this.giftInHand = prop;
      owner.joy = true;
      closePhoto = onHandover();
      await this.wait(4200);
    } finally {
      closePhoto?.();
      prop.destroy();
      this.giftInHand = undefined;
      owner.joy = false;
      if (!flower) {
        this.ball.setVisible(true);
        this.ballShadow.setVisible(true);
      }
      kitten.usePlate(this, null);
      if (reducedMotion) Object.assign(owner.arm, restingArm);
      else await this.moveArm(restingArm, 430);
      await this.goHome(reducedMotion);
    }
  }

  /**
   * Puts a carried gift at her mouth on the walking frames. The mouth sits at about (238, 170) of each 256px walk cell
   * facing right on every frame; the flower's stem goes in her mouth with the bloom out in front.
   */
  private holdInMouth(prop: Phaser.GameObjects.Image) {
    const k = this.kitten;
    const walking = k.visible && k.texture.key === walkKey && Number(k.frame.name) < walkFrameCount;
    prop.setVisible(walking);
    if (!walking) return;
    const facing = k.flipX ? -1 : 1;
    const scale = k.scaleX;
    prop.setPosition(k.x + (238 - motionFrameSize / 2) * scale * facing, k.y + (170 - motionFrameSize) * scale + 4)
      .setFlipX(k.flipX).setAngle(prop.texture.key === 'gift-flower' ? 58 * facing : 0);
  }

  /** Which closed paw a tap is nearest to, if it lands on the kitten's chest at all. */
  private pawAt(x: number, y: number): Paw | undefined {
    const left = this.kittenRig.bodyPoint(guessArt.paws.left.x, guessArt.paws.left.y);
    const right = this.kittenRig.bodyPoint(guessArt.paws.right.x, guessArt.paws.right.y);
    const reach = 46;
    if (y < Math.min(left.y, right.y) - reach || y > Math.max(left.y, right.y) + reach) return undefined;
    if (x < left.x - reach || x > right.x + reach) return undefined;
    return x < (left.x + right.x) / 2 ? 'left' : 'right';
  }

  /** A finger on the floor moves the laser dot, or the kitten in the fish game. */
  private steer(pointer: Phaser.Input.Pointer) {
    if (this.playing === 'laser') {
      this.laserTarget = { x: Phaser.Math.Clamp(pointer.worldX, this.laserLeft(), laserArea.right), y: Phaser.Math.Clamp(pointer.worldY, laserArea.top, laserArea.bottom) };
      this.laserMovedAt = this.time.now;
    } else if (this.playing === 'fish') {
      this.fishGoal = Phaser.Math.Clamp(pointer.worldX, fishArea.left, fishArea.right);
    }
  }

  /** Leftmost dot the kitten can reach with its paw while its whole jump frame stays on screen. */
  private laserLeft() {
    return Math.ceil(playFrameHalfWidth * kittenMotionScale - (playToe - 10));
  }

  /** Ears up and head tilted while she listens to the player's voice. */
  listen(on: boolean) {
    const kitten = this.kittenRig;
    kitten.lookUp = on;
    this.tweens.add({ targets: kitten.pose, tilt: on ? 9 : 0, headY: on ? -5 : 0, ears: 0, duration: 220, ease: 'Sine.easeOut' });
  }

  /** Her mouth follows the loudness of the voice she is repeating. */
  mouthLevel(level: number) {
    this.kittenRig.mouth = level > 0.12 ? 'open' : 'rest';
  }

  /** Which part of the seated kitten is under a scene point, if any. */
  private zoneAt(x: number, y: number): TouchZone | undefined {
    const rig = this.kittenRig;
    if (!rig.root.visible || rig.onPlate) return undefined;
    const p = rig.toPlate(x, y);
    if (p.x < 280 || p.x > 790 || p.y < 70 || p.y > 930) return undefined;
    if (Math.hypot(p.x - 548, p.y - 372) < 48) return 'nose';
    if (p.y < 455) return 'head';
    if (p.y > 560 && p.y < 860 && p.x > 360 && p.x < 640) return 'belly';
    return 'body';
  }

  /** Stroking: her eyes close, she purrs and leans into the finger; in the bathroom the finger works up a lather. */
  private moveTouch(x: number, y: number) {
    const t = this.touch!;
    const step = Math.hypot(x - t.last.x, y - t.last.y);
    t.distance += step;
    const dx = x - t.last.x;
    t.last = { x, y };
    if (t.distance < 14) return;
    const kitten = this.kittenRig;
    if (this.room === 'bathroom') {
      this.scrubbed += step;
      if (step > 6 && Math.random() < 0.55) this.foamAt(x, y);
      kitten.dirt = Math.max(0, kitten.dirt - step / 900);
      if (this.scrubbed > 650) {
        this.touch = null;
        this.eventsBridge.onScrubbed?.();
      }
      return;
    }
    kitten.pose.lids = Math.min(0.8, kitten.pose.lids + step / 220);
    kitten.pose.purr = 1;
    if (t.zone === 'head') kitten.pose.ears = Math.min(0.4, kitten.pose.ears + step / 500);
    kitten.pose.tilt = Phaser.Math.Clamp(kitten.pose.tilt + dx * 0.06, -8, 8);
    if (t.distance > (t.hearts + 1) * 240) {
      t.hearts += 1;
      this.showHeart({ x: x - 40, y: y + 100 });
    }
  }

  private endTouch() {
    const t = this.touch!;
    this.touch = null;
    const kitten = this.kittenRig;
    this.tweens.add({ targets: kitten.pose, lids: 0, purr: 0, ears: 0, tilt: 0, duration: 420, ease: 'Sine.easeOut' });
    if (t.distance >= 14) {
      if (this.room !== 'bathroom') this.eventsBridge.onStroke?.(t.distance);
      return;
    }
    if (t.zone === 'nose') void this.boop();
    else if (t.zone === 'belly') void this.tickle();
    else {
      kitten.pose.lids = 1;
      this.tweens.add({ targets: kitten.pose, lids: 0, duration: 260, delay: 120 });
    }
  }

  /** A tap on the nose: she squeezes her eyes, jerks her head back and sneezes. */
  private async boop() {
    const kitten = this.kittenRig;
    this.eventsBridge.onBoop?.();
    kitten.pose.lids = 1;
    kitten.mouth = 'open';
    this.tweens.add({ targets: kitten.pose, headY: -10, tilt: -6, duration: 90, yoyo: true, hold: 120, ease: 'Sine.easeOut' });
    await this.wait(380);
    kitten.mouth = 'rest';
    this.tweens.add({ targets: kitten.pose, lids: 0, duration: 200 });
  }

  /** A tap on the belly: she squirms and laughs. */
  private async tickle() {
    const kitten = this.kittenRig;
    this.eventsBridge.onTickle?.();
    kitten.mouth = 'smile';
    kitten.pose.lids = 0.85;
    const full = kitten.root.scaleX;
    this.tweens.add({ targets: kitten.root, scaleX: full * 1.04, scaleY: full * 0.97, duration: 90, yoyo: true, repeat: 3 });
    this.tweens.add({ targets: kitten.pose, tilt: { from: -6, to: 6 }, duration: 110, yoyo: true, repeat: 3 });
    await this.wait(900);
    kitten.mouth = 'rest';
    this.tweens.add({ targets: kitten.pose, lids: 0, tilt: 0, duration: 260 });
  }

  private foamAt(x: number, y: number) {
    const key = this.textures.exists('ui-foam') ? 'ui-foam' : '';
    const bubble = key
      ? this.add.image(x + Phaser.Math.Between(-14, 14), y + Phaser.Math.Between(-14, 14), key).setDisplaySize(34, 34)
      : this.add.circle(x, y, 10, 0xffffff, 0.9);
    bubble.setDepth(5).setScale(bubble.scaleX * 0.4);
    this.tweens.add({ targets: bubble, scaleX: bubble.scaleX * 2.5, scaleY: bubble.scaleY * 2.5, duration: 180, ease: 'Back.easeOut' });
    this.tweens.add({ targets: bubble, alpha: 0, y: bubble.y - 24, delay: 700, duration: 600, onComplete: () => bubble.destroy() });
  }

  /** Where the seated kitten is on screen, for dropping food on her. */
  kittenScreenRect(): DOMRect | null {
    const rig = this.kittenRig;
    if (!rig.root.visible || rig.onPlate) return null;
    const a = rig.bodyPoint(300, 120);
    const b = rig.bodyPoint(780, 930);
    const canvas = this.game.canvas.getBoundingClientRect();
    const sx = canvas.width / this.scale.gameSize.width;
    const sy = canvas.height / this.scale.gameSize.height;
    const cam = this.cameras.main;
    return new DOMRect(canvas.left + (a.x - cam.scrollX) * sx, canvas.top + (a.y - cam.scrollY) * sy, (b.x - a.x) * sx, (b.y - a.y) * sy);
  }

  /** A thought bubble over her head showing what she wants. */
  showWish(icon: string) {
    this.hideWish(false);
    const bubble = this.add.container().setDepth(6);
    const content = this.add.container();
    const cloud = this.add.graphics();
    cloud.fillStyle(0xfffaf0, 1).lineStyle(3, 0x8a7a6c, 0.5);
    cloud.fillRoundedRect(-38, -36, 76, 66, 30).strokeRoundedRect(-38, -36, 76, 66, 30);
    cloud.fillCircle(-30, 38, 9).strokeCircle(-30, 38, 9).fillCircle(-46, 52, 5).strokeCircle(-46, 52, 5);
    content.add(cloud);
    if (this.textures.exists(`ui-${icon}`)) content.add(this.add.image(0, -3, `ui-${icon}`).setDisplaySize(54, 54));
    bubble.add(content);
    this.wishBubble = bubble;
    this.positionWish();
    if (!this.still) {
      bubble.setScale(0.2).setAlpha(0);
      this.tweens.add({ targets: bubble, scale: 1, alpha: 1, duration: 320, ease: 'Back.easeOut' });
      this.tweens.add({ targets: content, y: -8, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: 320 });
    }
  }

  private positionWish() {
    const bubble = this.wishBubble;
    if (!bubble) return;
    const rig = this.kittenRig;
    const head = rig.crown();
    bubble.setPosition(head.x + 70 * growth, head.y - 70 * growth);
    bubble.setVisible(rig.root.visible && !this.kitten.visible && !this.asleep);
  }

  hideWish(granted: boolean) {
    const bubble = this.wishBubble;
    if (!bubble) return;
    this.wishBubble = undefined;
    this.tweens.killTweensOf(bubble);
    this.tweens.killTweensOf(bubble.getAt(0));
    if (this.still || !bubble.visible) {
      bubble.destroy();
      return;
    }
    if (granted) this.sparkle(bubble.x, bubble.y);
    this.tweens.add({ targets: bubble, scale: granted ? 1.4 : 0.2, alpha: 0, duration: 260, onComplete: () => bubble.destroy() });
  }

  /** Grows her to a new size; with `celebrate` she puffs up with sparkles. */
  setGrowth(size: number, celebrate = false) {
    growth = size;
    kittenMotionScale = 1.06 * size;
    playToe = basePlayToe * size;
    batReach = baseBatReach * size;
    pawOffset.right = -86 * size;
    pawOffset.left = 34 * size;
    const rig = this.kittenRig;
    this.tweens.killTweensOf(rig.root);
    if (this.kitten.visible) this.kitten.setScale(kittenMotionScale);
    if (!celebrate) {
      rig.root.setScale(this.rigBaseScale * size);
      return;
    }
    rig.root.setScale(this.rigBaseScale * size * 0.9);
    this.tweens.add({ targets: rig.root, scale: this.rigBaseScale * size, duration: 700, ease: 'Elastic.easeOut' });
    const head = rig.crown();
    this.sparkle(head.x, head.y);
    this.sparkle(rig.root.x, rig.root.y - 120);
  }

  /** Something she does on her own when nothing else is going on. Resolves when she is back in her spot. */
  async idleEvent(kind: 'stretch' | 'butterfly' | 'dust' | 'tail' | 'look', reducedMotion: boolean): Promise<void> {
    const kitten = this.kittenRig;
    if (!kitten.root.visible || kitten.onPlate) return;
    const home = homes[this.room];
    if (kind === 'look' || reducedMotion) {
      kitten.lookUp = true;
      await new Promise<void>((resolve) => this.tweens.add({ targets: kitten.pose, tilt: { from: -9, to: 9 }, headX: { from: -6, to: 6 }, duration: 700, yoyo: true, ease: 'Sine.easeInOut', onComplete: () => resolve() }));
      kitten.lookUp = false;
      kitten.reset();
      return;
    }
    if (kind === 'stretch') {
      const x = Math.max(home.x + pawOffset.right, playFrameHalfWidth * kittenMotionScale);
      await this.walkTo(x, home.y);
      this.showPlayFrame(playFrames.stretch, x, false);
      await this.wait(1100);
      await this.goHome(false);
      kitten.mouth = 'yawn';
      await this.wait(700);
      kitten.mouth = 'rest';
      return;
    }
    if (kind === 'tail') {
      await this.standUp(true);
      const x = home.x + pawOffset.right + 40;
      this.kitten.play(walkKey);
      for (let i = 0; i < 6; i++) {
        this.kitten.setFlipX(i % 2 === 1).setX(x + (i % 2 ? -14 : 14));
        await this.wait(170);
      }
      this.kitten.stop();
      await this.walkTo(home.x + pawOffset.left, home.y);
      await this.sitDown(home);
      return;
    }
    // a butterfly or a dust bunny to pounce on
    const butterfly = kind === 'butterfly';
    const key = butterfly ? 'ui-butterfly' : 'ui-dust';
    if (!this.textures.exists(key)) return;
    const target = Phaser.Math.Between(170, 320);
    const thing = this.add.image(butterfly ? -40 : target + 160, butterfly ? 420 : floorY - 14, key).setDisplaySize(44, 44).setDepth(4);
    if (butterfly) {
      // flutters in from the window and settles low near the floor
      this.tweens.add({ targets: thing, scaleY: thing.scaleY * 0.6, duration: 120, yoyo: true, repeat: -1 });
      await new Promise<void>((resolve) => this.tweens.add({ targets: thing, x: target, y: floorY - 60, duration: 1600, ease: 'Sine.easeInOut', onComplete: () => resolve() }));
    } else {
      await new Promise<void>((resolve) => this.tweens.add({ targets: thing, x: target, angle: -360, duration: 900, ease: 'Sine.easeOut', onComplete: () => resolve() }));
    }
    kitten.lookUp = true;
    await this.chase(target);
    if (butterfly) {
      this.tweens.add({ targets: thing, x: target + 260, y: 200, duration: 1300, ease: 'Sine.easeIn', onComplete: () => thing.destroy() });
    } else {
      this.sparkle(target, floorY - 30);
      this.tweens.add({ targets: thing, alpha: 0, scale: thing.scale * 1.8, duration: 300, onComplete: () => thing.destroy() });
    }
    await this.wait(600);
    kitten.reset();
    await this.goHome(false);
  }

  /** Tic-tac-toe: she tilts her head while she thinks about her move. */
  tttThink(on: boolean) {
    const kitten = this.kittenRig;
    kitten.lookUp = on;
    this.tweens.add({ targets: kitten.pose, tilt: on ? -8 : 0, headX: on ? -4 : 0, duration: 260, ease: 'Sine.easeInOut' });
  }

  /** Tic-tac-toe result on both faces: she gloats when she wins and sulks when she loses. */
  async tttReact(result: 'cat' | 'you' | 'draw') {
    const kitten = this.kittenRig;
    const { owner } = this;
    kitten.mouth = result === 'cat' ? 'smile' : result === 'you' ? 'yuck' : 'rest';
    owner.joy = result === 'you';
    owner.surprised = result === 'cat';
    if (result === 'cat') this.showHeart(kitten.crown());
    await this.wait(1400);
    kitten.mouth = 'rest';
    owner.joy = false;
    owner.surprised = false;
  }

  /** Puts worn items on both the seated kitten and the moving sprites, making colour variants on first use. */
  dressKitten(worn: { head?: string; neck?: string }) {
    const base = (id?: string) => (id ? shopItem(id)?.base ?? id : undefined);
    for (const id of [worn.head, worn.neck]) if (id) this.makeVariant(id);
    const rig = this.kittenRig;
    rig.worn = { ...worn };
    rig.wornBase = { head: base(worn.head), neck: base(worn.neck) };
    const part = (b?: string) => (b === 'hat' ? 'wearHat' : b === 'collar' ? 'wearCollar' : b === 'bow' ? 'wearBow' : undefined);
    rig.wearTextures = {};
    for (const id of [worn.head, worn.neck]) {
      const name = part(base(id));
      if (id && name && shopItem(id)?.base) rig.wearTextures[name] = `kitten-rig-${id}`;
    }
    this.worn = { ...worn };
  }

  /** A colour variant's textures: the seated kitten's layer and each moving sheet, hue-shifted from the base item. */
  private makeVariant(id: string) {
    const entry = shopItem(id);
    if (!entry?.base || !entry.hue) return;
    const [from, to, band] = entry.hue;
    const rigName = entry.base === 'hat' ? 'wearHat' : entry.base === 'collar' ? 'wearCollar' : 'wearBow';
    const rigKey = `kitten-rig-${id}`;
    if (!this.textures.exists(rigKey)) {
      const f = (rigFrames.frames as Record<string, { u: number; v: number; w: number; h: number }>)[rigName];
      if (f) this.textures.addCanvas(rigKey, recolor(this.textures.get('kitten-rig').getSourceImage() as CanvasImageSource, f.u, f.v, f.w, f.h, from, to, band));
    }
    // The moving plates use a warmer leather red. Keep the range clear of the bell's gold.
    const [motionFrom, motionBand] = entry.base === 'collar' ? [15, 11] : [from, band];
    for (const sheet of [walkKey, 'kitten-motion', playKey]) {
      const baseKey = `${sheet}-wear-${entry.base}`;
      const key = `${sheet}-wear-${id}`;
      if (this.textures.exists(key) || !this.textures.exists(baseKey)) continue;
      const source = this.textures.get(baseKey).getSourceImage() as HTMLImageElement;
      const canvas = recolor(source, 0, 0, source.width, source.height, motionFrom, to, motionBand);
      const size = sheet === playKey ? { frameWidth: play.cell.width, frameHeight: play.cell.height } : { frameWidth: motionFrameSize, frameHeight: motionFrameSize };
      this.textures.addSpriteSheet(key, canvas as unknown as HTMLImageElement, size);
    }
    // the same item on the lap-nap plate, drawn in the warmer colours of the moving plates
    const lapKey = `lap-wear-${id}`;
    if (!this.textures.exists(lapKey) && this.textures.exists(`lap-wear-${entry.base}`)) {
      const source = this.textures.get(`lap-wear-${entry.base}`).getSourceImage() as HTMLImageElement;
      // the hat and bow layers hold only the item: turn all of it (the bow on this plate is a muted green); the collar
      // keeps the band so its gold bell stays gold
      const whole = entry.base === 'collar' ? undefined : { minSat: 0.5 };
      this.textures.addCanvas(lapKey, recolor(source, 0, 0, source.width, source.height, motionFrom, to, motionBand, whole));
    }
  }

  /** The time left in the running finger game, in whole seconds. */
  secondsLeft() {
    return this.playing ? Math.max(0, Math.ceil((this.gameEnd - this.time.now) / 1000)) : 0;
  }

  /** Ends the running finger game early. */
  stopGame() {
    this.gameEnd = Math.min(this.gameEnd, this.time.now);
  }

  /**
   * Laser game: the dot goes where a finger drags it (or wanders on its own when left alone);
   * the kitten stalks it, wiggles and pounces. Resolves with the number of catches.
   */
  async playLaser(seconds: number, reducedMotion: boolean, onCatch: (catches: number) => void): Promise<number> {
    const kitten = this.kittenRig;
    kitten.reset();
    this.laserTarget = { x: 210, y: 800 };
    this.laserMovedAt = this.time.now;
    const glow = this.add.circle(0, 0, 15, 0xff2a2a, 0.28).setBlendMode(Phaser.BlendModes.ADD);
    const dot = this.add.circle(0, 0, 6, 0xff3b3b).setStrokeStyle(2, 0xffd0d0, 0.9);
    this.laserDot = this.add.container(this.laserTarget.x, this.laserTarget.y, [glow, dot]).setDepth(4);
    this.tweens.add({ targets: glow, scale: 1.35, duration: 420, yoyo: true, repeat: -1 });
    this.playing = 'laser';
    this.gameEnd = this.time.now + seconds * 1000;
    let catches = 0;
    const minCentre = playFrameHalfWidth * kittenMotionScale;
    const maxCentre = roomSize.width - minCentre;
    const pawReach = playToe - 10;

    while (this.time.now < this.gameEnd) {
      const target = this.laserTarget;
      const from = kitten.root.visible ? kitten.root.x : this.kitten.x;
      // When there's no room to jump right toward the dot, approach it from the right.
      const toLeft = target.x < from || target.x - pawReach < minCentre;
      const side = toLeft ? 1 : -1;
      const pin = target.x + side * pawReach;
      if (from < minCentre || from > maxCentre || Math.abs(from - pin) > 150) {
        // trot part of the way, then look again: the dot may have moved
        const step = Phaser.Math.Clamp(pin + side * 90, from - 170, from + 170);
        await this.walkTo(Phaser.Math.Clamp(step, minCentre, maxCentre), floorY - 2);
        continue;
      }
      if (kitten.root.visible) await this.standUp(!toLeft);
      const startX = this.kitten.visible ? this.kitten.x : from;
      this.showPlayFrame(playFrames.crouch, startX, toLeft);
      await this.wait(reducedMotion ? 120 : 220);
      if (!reducedMotion) {
        for (let i = 0; i < 2; i++) {
          this.showPlayFrame(playFrames.wiggle, startX, toLeft);
          await this.wait(100);
          this.showPlayFrame(playFrames.crouch, startX, toLeft);
          await this.wait(100);
        }
      }
      if (this.time.now >= this.gameEnd) break;
      // pounce where the dot is now
      const aim = this.laserTarget.x + side * pawReach;
      const land = Phaser.Math.Clamp(aim, minCentre, maxCentre);
      this.showPlayFrame(playFrames.leap, startX, toLeft);
      const hop = { t: 0 };
      await new Promise<void>((resolve) => {
        this.tweens.add({
          targets: hop, t: 1, duration: 300, ease: 'Sine.easeInOut',
          onUpdate: () => {
            const x = startX + (land - startX) * hop.t;
            this.kitten.setPosition(x, floorY - 2 - Math.sin(hop.t * Math.PI) * 44);
            this.kittenShadow.setPosition(x, floorY - 9).setScale(1 - Math.sin(hop.t * Math.PI) * 0.3);
          },
          onComplete: () => resolve(),
        });
      });
      this.kittenShadow.setScale(1);
      this.showPlayFrame(playFrames.pin, land, toLeft);
      const paw = land - side * pawReach;
      if (Math.abs(this.laserTarget.x - paw) < 48) {
        catches += 1;
        onCatch(catches);
        this.owner.joy = true;
        this.showHeart({ x: paw, y: floorY - 120 });
        // the dot slips out from under her paw
        const away = paw + (paw < 240 ? 1 : -1) * Phaser.Math.Between(120, 200);
        this.laserTarget = { x: Phaser.Math.Clamp(away, this.laserLeft(), laserArea.right), y: Phaser.Math.Between(laserArea.top, laserArea.bottom) };
        this.laserMovedAt = this.time.now;
        await this.wait(420);
        this.owner.joy = false;
      } else {
        await this.wait(260);
      }
    }

    this.playing = null;
    this.laserDot?.destroy();
    this.laserDot = undefined;
    this.owner.joy = false;
    kitten.reset();
    await this.goHome(reducedMotion);
    return catches;
  }

  /**
   * Fish game: fish drop from above and the kitten runs under them, following the finger.
   * Gold fish count three. Resolves with the score.
   */
  async playFish(seconds: number, reducedMotion: boolean, onScore: (score: number, gold: boolean) => void): Promise<number> {
    const kitten = this.kittenRig;
    kitten.reset();
    const startX = kitten.root.visible ? kitten.root.x + pawOffset.right : this.kitten.x;
    if (kitten.root.visible) await this.standUp(true);
    this.kitten.stop().setVisible(true).setTexture(walkKey, 0).setOrigin(0.5, 1).setScale(kittenMotionScale).setPosition(startX, floorY - 2);
    this.fishGoal = startX;
    this.playing = 'fish';
    this.gameEnd = this.time.now + seconds * 1000;
    let score = 0;

    const drop = () => {
      if (this.playing !== 'fish' || this.time.now >= this.gameEnd - 600) return;
      const gold = Math.random() < 0.16;
      const fish = this.add.image(Phaser.Math.Between(fishArea.left, fishArea.right), -30, 'fish', gold ? 1 : 0)
        .setDisplaySize(52, 52).setDepth(3).setFlipX(Math.random() < 0.5);
      fish.setData('gold', gold);
      this.fishes.push(fish);
      const fall = reducedMotion ? 2600 : Phaser.Math.Between(1700, 2300) - Math.min(500, score * 12);
      this.tweens.add({ targets: fish, angle: Phaser.Math.Between(-25, 25), duration: fall / 2, yoyo: true });
      this.tweens.add({
        targets: fish, y: floorY - 18, duration: fall, ease: 'Quad.easeIn',
        onUpdate: () => {
          if (fish.getData('done') || fish.y < floorY - 120 || fish.y > floorY - 70) return;
          if (Math.abs(fish.x - this.kitten.x) < 60) {
            fish.setData('done', true);
            this.tweens.killTweensOf(fish);
            score += gold ? 3 : 1;
            onScore(score, gold);
            this.popScore(fish.x, fish.y, gold ? 3 : 1);
            this.tweens.add({ targets: fish, x: this.kitten.x, y: floorY - 60, scale: 0.01, alpha: 0, duration: 160, onComplete: () => fish.destroy() });
            this.tweens.add({ targets: this.kitten, y: floorY - 16, duration: 90, yoyo: true });
          }
        },
        onComplete: () => {
          if (fish.getData('done')) return;
          fish.setData('done', true);
          this.tweens.add({ targets: fish, y: floorY - 30, alpha: 0, angle: 90, duration: 420, onComplete: () => fish.destroy() });
        },
      });
    };
    const spawner = this.time.addEvent({ delay: reducedMotion ? 1300 : 950, loop: true, callback: drop });
    drop();

    await new Promise<void>((resolve) => {
      const tick = this.time.addEvent({
        delay: 50, loop: true,
        callback: () => {
          if (this.time.now >= this.gameEnd) {
            tick.remove();
            resolve();
          }
        },
      });
    });
    spawner.remove();
    this.playing = null;
    this.kitten.stop();
    for (const fish of this.fishes) if (fish.active) fish.destroy();
    this.fishes = [];
    await this.wait(200);
    await this.goHome(reducedMotion);
    return score;
  }

  /** Runs the kitten toward the finger in the fish game. */
  private runToFish(delta: number) {
    const dx = this.fishGoal - this.kitten.x;
    if (Math.abs(dx) < 4) {
      if (this.kitten.anims.isPlaying) this.kitten.stop().setTexture(walkKey, 0);
      return;
    }
    const step = Math.sign(dx) * Math.min(Math.abs(dx), delta * 0.36);
    this.kitten.setFlipX(dx < 0).setX(this.kitten.x + step);
    if (!this.kitten.anims.isPlaying) this.kitten.play(walkKey);
    this.kittenShadow.setPosition(this.kitten.x, floorY - 9);
  }

  private popScore(x: number, y: number, points: number) {
    const text = this.add.text(x, y - 10, `+${points.toLocaleString('fa-IR')}`, {
      fontFamily: 'Vazirmatn, sans-serif', fontSize: points > 1 ? '34px' : '28px', fontStyle: 'bold',
      color: points > 1 ? '#f6c94c' : '#fff8e9', stroke: '#5a3b22', strokeThickness: 5,
    }).setOrigin(0.5).setDepth(6);
    this.tweens.add({ targets: text, y: y - 70, alpha: 0, duration: 700, ease: 'Sine.easeOut', onComplete: () => text.destroy() });
  }

  private angerMark(at: { x: number; y: number }) {
    const mark = this.add.text(at.x + 18, at.y - 10, '💢', { fontFamily: 'sans-serif', fontSize: '30px' }).setOrigin(0.5).setDepth(5).setScale(0.4);
    this.tweens.add({ targets: mark, scale: 1, duration: 160, ease: 'Back.easeOut' });
    this.tweens.add({ targets: mark, alpha: 0, delay: 800, duration: 260, onComplete: () => mark.destroy() });
  }

  /** Unwell kitten, worried owner. */
  setSick(sick: boolean) {
    this.kittenRig.sick = sick;
    this.owner.worried = sick;
  }

  /** She holds the thermometer by the kitten's ear until it beeps. */
  async takeTemperature(degrees: number, reducedMotion: boolean): Promise<void> {
    const kitten = this.kittenRig;
    await this.comeForCare(reducedMotion);
    const ear = () => kitten.point(600, 262);
    this.holdProp('thermometer', { x: -4, y: 2 }, 40, 0);
    if (reducedMotion) {
      Object.assign(this.owner.arm, this.owner.reach(ear(), -40));
    } else {
      await this.moveArm(this.owner.reach({ x: ear().x + 30, y: ear().y - 20 }, -30), 460);
      await this.moveArm(this.owner.reach(ear(), -40), 220);
      this.tweens.add({ targets: kitten.pose, lids: 0.55, tilt: -3, duration: 200 });
    }
    await this.wait(reducedMotion ? 400 : 900);
    const reading = this.add.text(this.handProp.x, this.handProp.y - 40, `${new Intl.NumberFormat('fa-IR', { minimumFractionDigits: 1 }).format(degrees)}°`, {
      fontFamily: 'Vazirmatn, sans-serif', fontSize: '26px', fontStyle: '800',
      color: degrees >= 39.5 ? '#b04e4b' : '#376953', backgroundColor: '#fffaf0', padding: { x: 8, y: 2 },
    }).setOrigin(0.5).setDepth(5);
    if (!reducedMotion) this.tweens.add({ targets: reading, y: reading.y - 14, duration: 260, ease: 'Back.easeOut' });
    await this.wait(1200);
    reading.destroy();
    kitten.pose.lids = 0;
    kitten.pose.tilt = 0;
    await this.finishCare(reducedMotion);
  }

  /** A few drops from the bottle: a bitter face, then a little better. */
  async giveMedicine(reducedMotion: boolean): Promise<void> {
    const kitten = this.kittenRig;
    await this.comeForCare(reducedMotion);
    const mouth = () => kitten.point(580, 440);
    const atMouth = () => {
      const { x, y } = mouth();
      return this.owner.reach({ x: x + 12, y: y - 4 }, -62);
    };
    this.holdProp('medicine', { x: -14, y: -8 }, 24, -38);
    if (reducedMotion) {
      Object.assign(this.owner.arm, atMouth());
    } else {
      await this.moveArm(this.owner.reach({ x: mouth().x + 34, y: mouth().y - 10 }, -50), 480);
      await this.moveArm(atMouth(), 220);
    }
    kitten.mouth = 'yuck';
    if (!reducedMotion) this.tweens.add({ targets: kitten.pose, headX: -6, tilt: -5, duration: 160, yoyo: true, repeat: 2 });
    await this.wait(1000);
    kitten.mouth = 'smile';
    kitten.sick = false;
    this.owner.worried = false;
    this.owner.joy = true;
    if (!reducedMotion) this.sparkle(careSpot.x - 10, careSpot.y - 150);
    await this.wait(700);
    this.owner.joy = false;
    await this.finishCare(reducedMotion);
  }

  private async comeForCare(reducedMotion: boolean) {
    if (reducedMotion) {
      this.sitAt(careSpot);
      return;
    }
    await this.walkTo(careSpot.x + pawOffset.right, careSpot.y);
    await this.sitDown(careSpot);
  }

  private async finishCare(reducedMotion: boolean) {
    if (!reducedMotion) {
      await this.moveArm(restingArm, 520);
    } else {
      Object.assign(this.owner.arm, restingArm);
    }
    this.handProp.setVisible(false);
    this.kittenRig.reset();
    await this.goHome(reducedMotion);
  }

  private holdProp(name: 'thermometer' | 'medicine', offset: { x: number; y: number }, width: number, angle: number) {
    this.handPropOffset = offset;
    const f = health.frames[name];
    this.handProp.setTexture('health-props', name).setScale(width / f.w).setAngle(angle).setVisible(true);
  }

  /** In the tub, soaped and rinsed, out for a shake, then a rub in the towel. */
  async bath(reducedMotion: boolean): Promise<void> {
    const { owner } = this;
    if (reducedMotion) {
      this.showKittenPlate('towel', dryingSpot, false, this.towelKitten);
      owner.joy = true;
      await this.wait(1300);
      owner.joy = false;
      this.kittenRig.dirt = 0;
      this.towelKitten.setVisible(false);
      this.sitAt(homes.bathroom);
      return;
    }

    // walk up to the tub, crouch with the front paws at its rim, and hop over it into the water
    const edge = tub.x - tub.width * 0.5;
    const crouchX = edge - playToe + 6;
    await this.walkTo(edge - 82, floorY - 2);
    this.showPlayFrame(playFrames.crouch, crouchX, false);
    await this.wait(260);
    this.showPlayFrame(playFrames.leap, crouchX + 14, false);
    const hop = { t: 0 };
    const from = this.kitten.x;
    const to = tub.x - 48;
    await new Promise<void>((resolve) => {
      this.tweens.add({
        targets: hop, t: 1, duration: 340, ease: 'Sine.easeInOut',
        onUpdate: () => {
          this.kitten.setPosition(from + (to - from) * hop.t, floorY - 2 - Math.sin(hop.t * Math.PI) * 58);
          this.kittenShadow.setPosition(this.kitten.x, floorY - 9).setScale(1 - Math.sin(hop.t * Math.PI) * 0.35);
        },
        onComplete: () => resolve(),
      });
    });
    this.kittenShadow.setScale(1).setVisible(false);
    this.tweens.add({ targets: this.kitten, alpha: 0, duration: 140, onComplete: () => this.kitten.setVisible(false).setAlpha(1) });
    this.bather.setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.bather, alpha: 1, duration: 200 });
    this.splash(tub.x - 10, tub.y - tub.width * 0.28, 16);
    await this.wait(460);

    // soap: the sponge circles on the kitten's back while the foam builds up
    await Promise.all([this.lean(true), this.moveArm(owner.reach(this.scrubPoint(0), -20), 460)]);
    this.holdingSponge = true;
    this.sponge.setVisible(true).setScale(0.001);
    this.tweens.add({ targets: this.sponge, scale: this.sponge.getData('scale'), duration: 180 });
    this.foam.setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.foam, alpha: 1, duration: 2000 });
    await this.scrub(2200);
    this.tweens.add({ targets: this.sponge, scale: 0.001, duration: 160, onComplete: () => { this.holdingSponge = false; this.sponge.setVisible(false); } });

    // rinse
    void this.moveArm(restingArm, 560);
    void this.lean(false);
    this.rain(tub.x - 8, tub.y - tub.width * 0.75, 900);
    this.tweens.add({ targets: this.foam, alpha: 0, delay: 250, duration: 650 });
    await this.wait(1000);
    this.foam.setVisible(false);

    // out of the tub, dripping, and a big shake
    this.splash(tub.x + tub.width * 0.3, tub.y - tub.width * 0.25, 12);
    this.showKittenPlate('wet', dryingSpot);
    this.wetKitten.setAlpha(0);
    this.tweens.add({ targets: this.wetKitten, alpha: 1, duration: 240 });
    this.tweens.add({ targets: this.bather, alpha: 0, duration: 240, onComplete: () => this.bather.setVisible(false).setAlpha(1) });
    this.kittenRig.dirt = 0;
    await this.wait(700);
    for (let i = 0; i < 6; i++) {
      this.showKittenPlate(i % 2 ? 'wet' : 'shake', dryingSpot, i % 4 === 2);
      if (i % 2 === 0) this.splash(dryingSpot.x - 10, dryingSpot.y - 120, 8, 90);
      await this.wait(85);
    }
    this.showKittenPlate('wet', dryingSpot);
    await this.wait(300);

    // the towel
    await this.moveArm(owner.reach({ x: dryingSpot.x + 6, y: dryingSpot.y - 170 }, -10), 420);
    // the towel settles over the wet kitten, which stays solid underneath until it is covered
    this.showKittenPlate('towel', dryingSpot, false, this.towelKitten);
    this.towelKitten.setAlpha(0);
    await new Promise<void>((resolve) => { this.tweens.add({ targets: this.towelKitten, alpha: 1, duration: 220, onComplete: () => resolve() }); });
    this.wetKitten.setVisible(false);
    owner.joy = true;
    await this.rub(dryingSpot, 1300);
    void this.moveArm(restingArm, 520);
    await this.wait(250);
    this.sitAt(dryingSpot);
    this.tweens.add({ targets: this.towelKitten, alpha: 0, duration: 260 });
    this.kittenRig.mouth = 'smile';
    this.sparkle(dryingSpot.x - 10, dryingSpot.y - 140);
    await this.settle();
    await this.wait(500);
    this.towelKitten.setVisible(false).setAlpha(1);
    this.kittenRig.reset();
    owner.joy = false;
    await this.goHome(false);
  }

  async feed(food: Food, eaten: boolean, reducedMotion: boolean): Promise<void> {
    const { wrist, palmPosition } = this.feedingWrist;
    wrist.setAngle(0);
    const offeredPalm = palmPosition();
    const feedingContact = {
      x: offeredPalm.x - (layout.nibbleMouth.x - motionFrameSize / 2) * kittenMotionScale,
      y: offeredPalm.y + (motionFrameSize - layout.nibbleMouth.y) * kittenMotionScale,
    };

    if (!reducedMotion) wrist.setAngle(wristRestAngle);
    this.showOwnerPose(true, reducedMotion);
    const palm = palmPosition();
    const bite = this.add.image(palm.x, palm.y, 'treats', food.frame).setDisplaySize(48, 48).setDepth(1);

    if (reducedMotion) {
      this.kitten.setPosition(feedingContact.x, feedingContact.y);
      this.kittenShadow.setPosition(feedingContact.x, feedingContact.y - 7);
    } else {
      bite.setAlpha(0);
      this.tweens.add({ targets: bite, alpha: 1, duration: 140, delay: 170, ease: 'Sine.easeOut' });
      this.turnWrist(0, 320, bite);
      await this.walkTo(feedingContact.x, feedingContact.y);
      this.showMotionFrame(feedingFrames.upright);
      await this.wait(90);
      this.showMotionFrame(feedingFrames.lowering);
      await this.wait(170);
    }

    this.showMotionFrame(feedingFrames.sniff);
    await this.wait(reducedMotion ? 240 : 380);

    if (eaten) {
      this.showMotionFrame(feedingFrames.nibble);
      bite.setDisplaySize(32, 32);
      await this.wait(130);
      this.showMotionFrame(feedingFrames.sniff);
      await this.wait(150);
      this.showMotionFrame(feedingFrames.nibble);
      bite.destroy();
      await this.wait(130);
      if (!reducedMotion) {
        this.turnWrist(wristRestAngle, 220);
        this.showHeart(feedingContact);
      }
    } else {
      this.showMotionFrame(feedingFrames.lowering);
      if (!reducedMotion) this.turnWrist(wristRestAngle, 210, bite);
      await this.wait(240);
      bite.destroy();
    }

    this.showMotionFrame(feedingFrames.upright);
    if (!reducedMotion) {
      await this.wait(150);
    }

    this.showOwnerPose(false, reducedMotion);
    await this.goHome(reducedMotion);
  }

  private addBowl(x: number, y: number, frame: number) {
    return [
      this.add.ellipse(x, y + 9, 57, 14, 0x62411f, 0.18),
      this.add.image(x, y, 'bowls', frame).setDisplaySize(65, 65),
    ];
  }

  /** The wall strip above a room, if it has one; without it a plain wall colour shows. */
  private addTop(key: string): Phaser.GameObjects.Image[] {
    if (!this.textures.exists(key)) return [];
    return [this.add.image(0, -roomTop, key).setOrigin(0, 0)];
  }

  /** A room's lamp-lit evening picture and its wall strip, faded in over the day ones at night. */
  private addEvening(key: string, topKey: string): Phaser.GameObjects.Image[] {
    if (!this.textures.exists(key)) return [];
    return [this.addBackground(key).setAlpha(0), ...this.addTop(topKey).map((top) => top.setAlpha(0))];
  }

  /** Switches between day and evening; the bedroom uses its lamp-lit night picture while the kitten is awake. */
  setEvening(on: boolean, fade = 1200) {
    if (on === this.evening) return;
    this.evening = on;
    this.tweens.add({ targets: this.eveningLayers, alpha: on ? 1 : 0, duration: fade });
    if (this.asleep) return;
    this.tweens.add({ targets: this.bedroomNight, alpha: on ? 1 : 0, duration: fade });
    this.tweens.add({ targets: this.nightShade, alpha: on ? eveningShade : 0, duration: fade });
  }

  private addBackground(key: string) {
    const image = this.add.image(roomSize.width / 2, roomSize.height / 2, key);
    return image.setScale(Math.max(roomSize.width / image.width, roomSize.height / image.height));
  }

  /** The bed, the curled-up sleeper and the blanket share one art plate, so they line up by construction. */
  private addBed() {
    const texture = this.textures.get('bedroom-props');
    for (const [name, f] of Object.entries(bedroom.frames)) texture.add(name, 0, f.u, f.v, f.w, f.h);
    const plateScale = bed.width / bedroom.bedWidth;
    const place = (name: keyof typeof bedroom.frames) => {
      const f = bedroom.frames[name];
      // origin at the bottom of the part, so breathing grows upward from the cushion
      const image = this.add.image(bed.x + (f.x + f.w / f.scale / 2 - bedroom.bedCentre) * plateScale,
        bed.y + (f.y + f.h / f.scale - bedroom.bedBottom) * plateScale, 'bedroom-props', name)
        .setOrigin(0.5, 1).setScale(plateScale / f.scale);
      return image.setData('scale', plateScale / f.scale);
    };
    const shadow = this.add.ellipse(bed.x, bed.y - 4, bed.width * 1.02, 26, 0x62411f, 0.2);
    const base = place('bed');
    this.sleeper = place('sleeper').setVisible(false);
    this.blanket = place('blanket').setVisible(false);
    return [shadow, base, this.sleeper, this.blanket];
  }

  /** Tub, kitten-in-the-tub and foam are edits of one plate; the wet and towelled kitten are edits of the rig's plate. */
  private addTub() {
    const texture = this.textures.get('bath-props');
    for (const [name, f] of Object.entries(bath.frames)) texture.add(name, 0, f.u, f.v, f.w, f.h);
    const plateScale = tub.width / bath.tubWidth;
    const place = (name: 'tub' | 'bather' | 'foam') => {
      const f = bath.frames[name];
      return this.add.image(tub.x + (f.x - bath.tubCentre) * plateScale, tub.y + (f.y - bath.tubBottom) * plateScale, 'bath-props', name)
        .setOrigin(0).setScale(plateScale / f.scale);
    };
    const shadow = this.add.ellipse(tub.x, tub.y - 4, tub.width * 0.98, 24, 0x62411f, 0.22);
    const base = place('tub');
    this.bather = place('bather').setVisible(false);
    this.foam = place('foam').setVisible(false);
    return [shadow, base, this.bather, this.foam];
  }

  /** Shows a whole-kitten plate (wet, shake, towel) where the seated rig would stand. */
  private showKittenPlate(name: 'wet' | 'shake' | 'towel', seat: { x: number; y: number }, flip = false, image = this.wetKitten) {
    const f = bath.frames[name];
    this.kittenRig.root.setVisible(false);
    this.kitten.setVisible(false);
    this.kittenShadow.setVisible(true).setPosition(seat.x, seat.y - 7);
    const width = (f.w / f.scale) * kittenPlateScale;
    const left = seat.x + (f.x - kittenGround.x) * kittenPlateScale;
    image.setTexture('bath-props', name).setVisible(true).setOrigin(0).setFlipX(flip)
      .setScale(kittenPlateScale / f.scale)
      .setPosition(flip ? 2 * seat.x - left - width : left, seat.y + (f.y - kittenGround.y) * kittenPlateScale);
  }

  private scrubPoint(t: number) {
    const head = { x: tub.x + tub.width * 0.06, y: tub.y - tub.width * 0.55 };
    return { x: head.x + Math.cos(t) * 20, y: head.y + Math.sin(t) * 10 };
  }

  private scrub(duration: number): Promise<void> {
    const turn = { t: 0 };
    return new Promise((resolve) => {
      this.tweens.add({
        targets: turn, t: Math.PI * 2 * 4, duration,
        onUpdate: () => {
          Object.assign(this.owner.arm, this.owner.reach(this.scrubPoint(turn.t), -20 + Math.sin(turn.t) * 6));
          if (Math.random() < 0.12) this.bubble(this.scrubPoint(turn.t));
        },
        onComplete: () => resolve(),
      });
    });
  }

  private rub(seat: { x: number; y: number }, duration: number): Promise<void> {
    const turn = { t: 0 };
    return new Promise((resolve) => {
      this.tweens.add({
        targets: turn, t: Math.PI * 2 * 3, duration,
        onUpdate: () => {
          Object.assign(this.owner.arm, this.owner.reach({ x: seat.x + Math.cos(turn.t) * 16, y: seat.y - 168 + Math.sin(turn.t * 2) * 6 }, -10));
        },
        onComplete: () => resolve(),
      });
    });
  }

  /** Small drawn particles: bubbles, drops and sparkles. */
  private bubble(at: { x: number; y: number }) {
    const r = Phaser.Math.Between(4, 9);
    const bubble = this.add.circle(at.x + Phaser.Math.Between(-18, 18), at.y + Phaser.Math.Between(-6, 10), r, 0xffffff, 0.35)
      .setStrokeStyle(1.5, 0xffffff, 0.9).setDepth(4);
    this.tweens.add({ targets: bubble, y: bubble.y - Phaser.Math.Between(40, 80), x: bubble.x + Phaser.Math.Between(-14, 14), alpha: 0, duration: Phaser.Math.Between(700, 1100), onComplete: () => bubble.destroy() });
  }

  private splash(x: number, y: number, count: number, spread = 60) {
    for (let i = 0; i < count; i++) {
      const drop = this.add.ellipse(x, y, 5, 7, 0x9fd6e6, 0.9).setDepth(4);
      const angle = Phaser.Math.FloatBetween(-Math.PI * 0.9, -Math.PI * 0.1);
      const distance = Phaser.Math.Between(spread * 0.4, spread);
      this.tweens.add({
        targets: drop, x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance * 0.7 + 40,
        alpha: 0, duration: Phaser.Math.Between(380, 620), ease: 'Quad.easeOut', onComplete: () => drop.destroy(),
      });
    }
  }

  private rain(x: number, y: number, duration: number) {
    this.time.addEvent({
      delay: 45, repeat: Math.floor(duration / 45),
      callback: () => {
        const drop = this.add.ellipse(x + Phaser.Math.Between(-40, 40), y, 4, 9, 0x9fd6e6, 0.85).setDepth(4);
        this.tweens.add({ targets: drop, y: y + Phaser.Math.Between(70, 110), alpha: 0.2, duration: 380, onComplete: () => drop.destroy() });
      },
    });
  }

  private sparkle(x: number, y: number) {
    for (let i = 0; i < 6; i++) {
      const star = this.add.text(x + Phaser.Math.Between(-60, 60), y + Phaser.Math.Between(-50, 40), '✦', {
        fontFamily: 'sans-serif', fontSize: `${Phaser.Math.Between(14, 24)}px`, color: '#fff6c8', stroke: '#c79a3a', strokeThickness: 2,
      }).setOrigin(0.5).setDepth(4).setAlpha(0);
      this.tweens.add({ targets: star, alpha: { from: 1, to: 0 }, scale: { from: 0.5, to: 1.3 }, delay: i * 90, duration: 700, onComplete: () => star.destroy() });
    }
  }

  private showRoom(room: Room) {
    this.room = room;
    const show = (things: Phaser.GameObjects.GameObject[], visible: boolean) => {
      for (const thing of things) (thing as unknown as Phaser.GameObjects.Components.Visible).setVisible(visible);
    };
    show(this.kitchenThings, room === 'kitchen');
    show(this.bedroomThings, room === 'bedroom');
    show(this.bathroomThings, room === 'bathroom');
    this.rug.setVisible(room === 'kitchen' && this.rug.getData('placed') === true);
    this.plant.setVisible(room === 'bedroom' && this.plant.getData('placed') === true);
    this.bather.setVisible(false);
    this.foam.setVisible(false);
    this.sleeper.setVisible(room === 'bedroom' && this.asleep);
    this.blanket.setVisible(room === 'bedroom' && this.asleep);
  }

  private fade(into: boolean): Promise<void> {
    const camera = this.cameras.main;
    return new Promise((resolve) => {
      camera.once(into ? Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE : Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => resolve());
      if (into) camera.fadeIn(240, 246, 242, 231); else camera.fadeOut(240, 246, 242, 231);
    });
  }

  private switchLights(on: boolean, duration: number): Promise<void> {
    this.tweens.add({ targets: this.nightShade, alpha: on ? (this.evening ? eveningShade : 0) : nightStrength, duration });
    return new Promise((resolve) => {
      this.tweens.add({ targets: this.bedroomNight, alpha: on ? (this.evening ? 1 : 0) : 1, duration, onComplete: () => resolve() });
    });
  }

  /** The blanket is uncovered from the bottom up, with its top edge following her hand. */
  private pullBlanket(over: boolean): Promise<void> {
    const { blanket, owner } = this;
    const top = blanket.y - blanket.displayHeight;
    const from = over ? bed.y - 6 : top - 4;
    const to = over ? top - 4 : bed.y - 6;
    const edge = { y: from };
    const show = () => {
      const visible = Math.max(0, blanket.y - edge.y) / blanket.scaleY;
      blanket.setCrop(0, blanket.height - visible, blanket.width, visible);
      Object.assign(owner.arm, owner.reach({ x: bed.x + 28, y: Math.max(edge.y, top + 18) }, -30));
    };
    show();
    return new Promise((resolve) => {
      this.tweens.add({ targets: edge, y: to, duration: over ? 900 : 700, ease: 'Sine.easeInOut', onUpdate: show, onComplete: () => resolve() });
    });
  }

  private floatZ() {
    const head = { x: this.sleeper.x + this.sleeper.displayWidth * 0.28, y: this.sleeper.y - this.sleeper.displayHeight * 0.85 };
    const z = this.add.text(head.x, head.y, 'z', {
      fontFamily: 'Vazirmatn, sans-serif', fontSize: '26px', fontStyle: '800', color: '#fff4cf', stroke: '#3d4a6b', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(11).setAlpha(0);
    this.tweens.add({ targets: z, x: head.x + 26, y: head.y - 52, alpha: { from: 0.95, to: 0 }, scale: { from: 0.7, to: 1.25 }, duration: 2200, ease: 'Sine.easeOut', onComplete: () => z.destroy() });
  }

  private async walkTo(x: number, y: number): Promise<void> {
    const toRight = x > this.kitten.x;
    if (this.kittenRig.root.visible) await this.standUp(toRight);

    this.softSwap();
    this.kitten.setFlipX(!toRight).setOrigin(0.5, 1).setScale(kittenMotionScale).play(walkKey);
    const duration = Math.max(300, Math.abs(x - this.kitten.x) / walkSpeed);
    this.tweens.add({ targets: this.kittenShadow, x, y: y - 7, duration });
    return new Promise((resolve) => {
      this.tweens.add({ targets: this.kitten, x, y, duration, onComplete: () => resolve() });
    });
  }

  private async standUp(toRight: boolean): Promise<void> {
    const seat = { x: this.kittenRig.root.x, y: this.kittenRig.root.y };
    this.showHalfSit(seat, 'right');
    await this.wait(90);
    if (toRight) return;
    this.showHalfSit(seat, 'left');
    await this.wait(80);
  }

  private async sitDown(seat: { x: number; y: number }): Promise<void> {
    if (this.kitten.flipX) {
      this.showHalfSit(seat, 'left');
      await this.wait(80);
    }
    this.showHalfSit(seat, 'right');
    await this.wait(110);
    this.sitAt(seat);
    await this.settle();
  }

  private showHalfSit(seat: { x: number; y: number }, facing: 'left' | 'right') {
    this.softSwap();
    this.hideRig();
    this.kitten.stop().setVisible(true).setTexture(walkKey, halfSitFrame).setFlipX(facing === 'left')
      .setOrigin(0.5, 1).setScale(kittenMotionScale).setPosition(seat.x + pawOffset[facing], seat.y);
    this.kittenShadow.setPosition(this.kitten.x, seat.y - 7);
  }

  private async goHome(reducedMotion: boolean): Promise<void> {
    if (reducedMotion) {
      this.sitAt(homes[this.room]);
      return;
    }
    const home = homes[this.room];
    await this.walkTo(home.x + pawOffset.left, home.y);
    await this.sitDown(home);
  }

  /** The palm slides over the head and the head follows it, so they never come apart. */
  private stroke(times: number): Promise<void> {
    const { kittenRig: kitten, owner } = this;
    const pass = { t: 0 };
    return new Promise((resolve) => {
      this.tweens.add({
        targets: pass,
        t: times,
        duration: times * 820,
        onUpdate: () => {
          const wave = Math.sin(pass.t * Math.PI * 2);
          kitten.pose.tilt = 3 + wave * 4.5;
          kitten.pose.headX = wave * 5;
          kitten.draw(this.time.now, false);
          const crown = kitten.crown();
          Object.assign(owner.arm, owner.reach({ x: crown.x + wave * 9, y: crown.y + Math.abs(wave) * 2 }, wave * 5));
        },
        onComplete: () => resolve(),
      });
    });
  }

  /** The body sinks and recovers as the kitten sits, with the head arriving last. */
  private settle(): Promise<void> {
    const { root, pose } = this.kittenRig;
    const full = root.scaleX;
    root.scaleY = full * 0.93;
    pose.headY = 16;
    pose.tilt = 4;
    this.tweens.add({ targets: pose, headY: 0, tilt: 0, duration: 300, ease: 'Sine.easeOut' });
    return new Promise((resolve) => {
      this.tweens.add({ targets: root, scaleY: full, duration: 240, ease: 'Back.easeOut', onComplete: () => resolve() });
    });
  }

  private moveArm(pose: ArmPose, duration: number, onUpdate?: () => void): Promise<void> {
    return new Promise((resolve) => {
      this.tweens.add({ targets: this.owner.arm, ...pose, duration, ease: 'Sine.easeInOut', onUpdate, onComplete: () => resolve() });
    });
  }

  /** Leaning forward lets her hand reach the floor; the rig's own pivot is her knees. */
  private lean(forward: boolean): Promise<void> {
    const { root } = this.owner;
    return new Promise((resolve) => {
      this.tweens.add({
        targets: root, angle: forward ? -5 : 0, scaleY: root.scaleX * (forward ? 0.9 : 1),
        duration: forward ? 300 : 420, ease: 'Sine.easeInOut', onComplete: () => resolve(),
      });
    });
  }

  private placeBall(x: number) {
    this.ball.setPosition(x, floorY - ballRadius);
    this.ballShadow.setPosition(x, floorY).setAlpha(0.25);
  }

  /** Rolls along the floor, turning by the distance it covers. */
  private rollBall(x: number, duration: number): Promise<void> {
    const start = { x: this.ball.x, y: this.ball.y, angle: this.ball.rotation };
    const path = { t: 0 };
    return new Promise((resolve) => {
      this.tweens.add({
        targets: path, t: 1, duration, ease: 'Cubic.easeOut',
        onUpdate: () => {
          const bx = start.x + (x - start.x) * path.t;
          const by = start.y + (floorY - ballRadius - start.y) * Math.min(1, path.t * 6);
          this.ball.setPosition(bx, by).setRotation(start.angle + (bx - start.x) / ballRadius);
          this.ballShadow.setPosition(bx, floorY).setAlpha(0.25);
        },
        onComplete: () => resolve(),
      });
    });
  }

  /** Trot up to striking distance, crouch, wiggle, then leap so the front paws land on the ball. */
  private async chase(ballX: number): Promise<void> {
    const toLeft = ballX < this.kittenRig.root.x;
    const side = toLeft ? 1 : -1;
    const pin = ballX + side * (playToe - 10);
    const strike = pin + side * 80;
    const from = this.kittenRig.root.visible ? this.kittenRig.root.x + (toLeft ? pawOffset.left : pawOffset.right) : this.kitten.x;
    if (Math.abs(from - pin) > 90) await this.walkTo(strike, floorY - 2);
    else if (this.kittenRig.root.visible) await this.standUp(!toLeft);
    const startX = Math.abs(from - pin) > 90 ? strike : this.kitten.x;

    this.showPlayFrame(playFrames.crouch, startX, toLeft);
    await this.wait(240);
    for (let i = 0; i < 3; i++) {
      this.showPlayFrame(playFrames.wiggle, startX, toLeft);
      await this.wait(110);
      this.showPlayFrame(playFrames.crouch, startX, toLeft);
      await this.wait(110);
    }

    this.showPlayFrame(playFrames.leap, startX, toLeft);
    const hop = { t: 0 };
    await new Promise<void>((resolve) => {
      this.tweens.add({
        targets: hop, t: 1, duration: 300, ease: 'Sine.easeInOut',
        onUpdate: () => {
          const x = startX + (pin - startX) * hop.t;
          this.kitten.setPosition(x, floorY - 2 - Math.sin(hop.t * Math.PI) * 46);
          this.kittenShadow.setPosition(x, floorY - 9).setScale(1 - Math.sin(hop.t * Math.PI) * 0.3);
        },
        onComplete: () => resolve(),
      });
    });
    this.kittenShadow.setScale(1);
    this.showPlayFrame(playFrames.pin, pin, toLeft);
    this.tweens.add({ targets: this.kitten, scaleY: kittenMotionScale * 0.94, duration: 70, yoyo: true });
  }

  /** Turn to face her, swipe, and the ball rolls back to her knees. */
  private async batBack(ballX: number): Promise<void> {
    const batX = ballX - batReach + 6;
    if (this.kitten.flipX) {
      this.showHalfSit({ x: this.kitten.x - pawOffset.left, y: floorY - 2 }, 'left');
      await this.wait(80);
    }
    this.showPlayFrame(playFrames.crouch, batX, false);
    await this.wait(120);
    this.showPlayFrame(playFrames.bat, batX, false);
    await this.wait(90);
    const rolled = this.rollBall(ballRest.x, 1100);
    await this.wait(260);
    this.showPlayFrame(playFrames.crouch, batX, false);
    await this.wait(160);
    this.kittenRig.reset();
    await this.sitDown({ x: batX - pawOffset.right, y: floorY - 2 });
    await rolled;
  }

  /** The worn items copy the kitten sprite's frame, place, flip, size and fade on every update. */
  private syncWear() {
    const k = this.kitten;
    const items = [this.worn.head, this.worn.neck];
    this.wearSprites.forEach((sprite, i) => {
      const item = items[i];
      const sheet = item ? `${k.texture.key}-wear-${item}` : '';
      if (!item || !k.visible || !this.textures.exists(sheet)) {
        sprite.setVisible(false);
        return;
      }
      sprite.setTexture(sheet, k.frame.name).setVisible(true).setFlipX(k.flipX).setOrigin(k.originX, k.originY)
        .setScale(k.scaleX, k.scaleY).setPosition(k.x, k.y).setAlpha(k.alpha);
    });
  }

  /**
   * Sprite frames are separate drawings, so a pose change is a jump. Keeping the old pose for a moment
   * and fading it out over the new one turns the jump into a short blend.
   */
  private softSwap() {
    const k = this.kitten;
    const now = this.time.now;
    // quick alternations (a butt wiggle, a shake) are meant to snap; only held poses get blended
    const held = now - this.lastSwap > 260;
    this.lastSwap = now;
    if (this.still || !k.visible || !held) {
      if (!held) this.ghost.setVisible(false);
      return;
    }
    this.tweens.killTweensOf(this.ghost);
    this.ghost.setTexture(k.texture.key, k.frame.name).setFlipX(k.flipX).setOrigin(k.originX, k.originY)
      .setScale(k.scaleX, k.scaleY).setPosition(k.x, k.y).setVisible(true).setAlpha(0.55);
    // short and light: a stronger, longer blend reads as two kittens for a moment, most of all on the dark evening floor
    this.tweens.add({ targets: this.ghost, alpha: 0, duration: 110, ease: 'Sine.easeOut', onComplete: () => this.ghost.setVisible(false) });
  }

  /** The layered kitten fades out instead of vanishing when a sprite pose takes over. */
  private hideRig() {
    const { root } = this.kittenRig;
    if (!root.visible) return;
    if (this.still) {
      root.setVisible(false);
      return;
    }
    this.tweens.killTweensOf(root);
    this.tweens.add({ targets: root, alpha: 0, duration: 110, ease: 'Sine.easeOut', onComplete: () => root.setVisible(false).setAlpha(1) });
  }

  private showPlayFrame(frame: number, x: number, facingLeft: boolean) {
    this.softSwap();
    this.hideRig();
    this.kitten.stop().setVisible(true).setTexture(playKey, frame).setFlipX(facingLeft)
      .setOrigin(0.5, 1).setScale(kittenMotionScale).setPosition(x, floorY - 2);
    this.kittenShadow.setPosition(x, floorY - 9);
  }

  private sitAt({ x, y }: { x: number; y: number }) {
    this.softSwap();
    this.kitten.stop().setVisible(false).setPosition(x, y);
    this.tweens.killTweensOf(this.kittenRig.root);
    this.kittenRig.root.setPosition(x, y).setVisible(true).setAlpha(1);
    this.kittenShadow.setPosition(x, y - 7);
  }

  private showMotionFrame(frame: number) {
    this.softSwap();
    this.hideRig();
    this.kitten.stop().setVisible(true).setFlipX(false).setTexture('kitten-motion', frame).setOrigin(0.5, 1).setScale(kittenMotionScale);
  }

  /** She leans toward the low pose before the art changes, so the swap happens where the two drawings meet. */
  private showOwnerPose(handDown: boolean, reducedMotion: boolean) {
    const { pose } = this.feedingWrist;
    const { root } = this.owner;
    const upright = { angle: 0, scaleY: root.scaleX };
    const leaning = { angle: -6, scaleY: root.scaleX * 0.87 };
    const swap = () => {
      pose.setAlpha(handDown ? 1 : 0);
      root.setAlpha(handDown ? 0 : 1);
    };
    this.tweens.killTweensOf(root);

    if (reducedMotion) {
      Object.assign(root, upright);
      swap();
    } else if (handDown) {
      this.tweens.add({ targets: root, ...leaning, duration: 170, ease: 'Sine.easeIn', onComplete: swap });
    } else {
      Object.assign(root, leaning);
      swap();
      this.tweens.add({ targets: root, ...upright, duration: 280, ease: 'Sine.easeOut' });
    }
  }

  private turnWrist(angle: number, duration: number, bite?: Phaser.GameObjects.Image) {
    const { wrist, palmPosition } = this.feedingWrist;
    this.tweens.add({
      targets: wrist,
      angle,
      duration,
      ease: 'Sine.easeOut',
      onUpdate: () => {
        if (!bite) return;
        const palm = palmPosition();
        bite.setPosition(palm.x, palm.y);
      },
    });
  }

  private wait(duration: number): Promise<void> {
    return new Promise((resolve) => { this.time.delayedCall(duration, () => resolve()); });
  }

  private showHeart(contact: { x: number; y: number }) {
    const heart = this.add.text(contact.x + 56, contact.y - 168, '♥', {
      fontFamily: 'sans-serif', fontSize: '36px', color: '#b04e4b', stroke: '#fff8e9', strokeThickness: 5,
    }).setOrigin(0.5).setDepth(2);
    this.tweens.add({ targets: heart, y: heart.y - 44, alpha: 0, delay: 150, duration: 495, ease: 'Sine.easeOut', onComplete: () => heart.destroy() });
  }
}
