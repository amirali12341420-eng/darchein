import type Phaser from 'phaser';
import rig from './kitten-rig.json';

type PartName = keyof typeof rig.frames;

/** Positions below are measured on the shared 1024px art plate. */
const ground = { x: 512, y: 922 };
const neck = { x: 474, y: 448 };
const pivots: Partial<Record<PartName, { x: number; y: number }>> = {
  tail: { x: 728, y: 738 },
  earLeft: { x: 432, y: 200 },
  earRight: { x: 530, y: 190 },
};

/** Everything the kitten can do with its body. Tween these; the rig draws the result each frame. */
export interface KittenPose {
  /** Head tilt in degrees. Positive leans toward the owner. */
  tilt: number;
  /** Head movement in plate pixels. */
  headX: number;
  headY: number;
  /** 0 ears up, 1 ears folded out under a hand. */
  ears: number;
  /** 0 open, 1 closed. */
  lids: number;
  /** 1 while purring. */
  purr: number;
}

const restPose: KittenPose = { tilt: 0, headX: 0, headY: 0, ears: 0, lids: 0, purr: 0 };

export class KittenRig {
  readonly root: Phaser.GameObjects.Container;
  readonly pose: KittenPose = { ...restPose };
  /** Resting gaze follows the hand when the art for it is available. */
  lookUp = false;
  mouth: 'rest' | 'smile' | 'open' | 'yawn' | 'yuck' | 'angry' = 'rest';
  /** Unwell: a tired face, drooping ears and a lower head whenever nothing else is going on. */
  sick = false;
  /** Items bought in the shop and currently worn. */
  worn: { neck?: string; head?: string } = {};
  /** Base item of each worn id (a colour variant like 'hat-pink' is a 'hat'), and the variant's texture if it has one. */
  wornBase: { neck?: string; head?: string } = {};
  wearTextures: Partial<Record<'wearHat' | 'wearCollar' | 'wearBow', string>> = {};
  private rigKey = '';
  /** 0 clean, 1 as dusty as the art shows. */
  dirt = 0;

  private readonly torso: Phaser.GameObjects.Container;
  private readonly head: Phaser.GameObjects.Container;
  private readonly parts = new Map<PartName, Phaser.GameObjects.Image>();
  /** A whole-body pose drawn on the same plate, shown instead of the puppet body (the guessing game). */
  private plate?: Phaser.GameObjects.Image;
  private nextBlink = 1800;
  private nextTwitch = 3200;

  constructor(scene: Phaser.Scene, key: string, height: number) {
    this.rigKey = key;
    const texture = scene.textures.get(key);
    for (const [name, f] of Object.entries(rig.frames)) texture.add(name, 0, f.u, f.v, f.w, f.h);

    const torsoParts: PartName[] = ['body', 'tail', 'dirtBody', 'wearCollar', 'wearBow'].filter((name): name is PartName => name in rig.frames);
    this.torso = scene.add.container(0, 0, torsoParts.map((name) => this.part(scene, key, name, ground)));
    this.head = scene.add.container(neck.x - ground.x, neck.y - ground.y);
    const headParts: PartName[] = ['head', 'earLeft', 'earRight', 'eyesUp', 'eyesHalf', 'eyesClosed', 'mouthSmile', 'mouthOpen', 'faceYawn', 'faceSick', 'faceYuck', 'faceAngry', 'dirtHead', 'wearHat']
      .filter((name): name is PartName => name in rig.frames);
    this.head.add(headParts.map((name) => this.part(scene, key, name, neck)));
    this.root = scene.add.container(0, 0, [this.torso, this.head]).setScale(height / plateHeight);
    this.draw(0, true);
  }

  /**
   * Show one frame of a sheet whose cells are crops of the shared plate, starting at plate pixel `crop` and stored at
   * `scale`; null goes back to the puppet. Wearables, blinking and dirt on the head stay on top of the frame.
   * With `fade`, the old drawing melts into the new one over that many milliseconds instead of swapping at once.
   */
  usePlate(scene: Phaser.Scene, key: string | null, frame = 0, crop = { x: 0, y: 0 }, scale = 1, fade = 0) {
    const old = this.plate;
    if (key === null) {
      this.plate = undefined;
      if (old) this.melt(scene, old, fade);
      return;
    }
    if (old && old.frame.name === String(frame) && old.texture.key === key) return;
    if (old) this.melt(scene, old, fade);
    this.plate = scene.add.image(crop.x - ground.x, crop.y - ground.y, key, frame).setOrigin(0, 0).setScale(1 / scale);
    this.torso.addAt(this.plate, 0);
    // coming from the puppet, the frame fades in over it
    if (!old && fade > 0) {
      this.plate.setAlpha(0);
      scene.tweens.add({ targets: this.plate, alpha: 1, duration: fade, ease: 'Sine.easeInOut' });
    }
  }

  /** The drawing that is going away stays on top and fades out. */
  private melt(scene: Phaser.Scene, image: Phaser.GameObjects.Image, fade: number) {
    if (fade <= 0) {
      image.destroy();
      return;
    }
    this.torso.bringToTop(image);
    for (const name of ['wearCollar', 'wearBow', 'dirtBody'] as PartName[]) {
      const part = this.parts.get(name);
      if (part) this.torso.bringToTop(part);
    }
    scene.tweens.add({ targets: image, alpha: 0, duration: fade, ease: 'Sine.easeInOut', onComplete: () => image.destroy() });
  }

  get onPlate() {
    return this.plate !== undefined;
  }

  reset() {
    Object.assign(this.pose, restPose);
    this.lookUp = false;
    this.mouth = 'rest';
  }

  /** Scene position of the spot between the ears where a hand rests. */
  crown(): { x: number; y: number } {
    return this.point(486, 186);
  }

  /** Plate pixels under a scene point, for telling which part of her a finger touches. */
  toPlate(x: number, y: number): { x: number; y: number } {
    const p = this.root.getWorldTransformMatrix().applyInverse(x, y);
    return { x: p.x + ground.x, y: p.y + ground.y };
  }

  /** Scene position of a point on the body (not the head), given in plate pixels. */
  bodyPoint(x: number, y: number): { x: number; y: number } {
    return this.root.getWorldTransformMatrix().transformPoint(x - ground.x, y - ground.y);
  }

  /** Scene position of a point on the head, given in plate pixels. */
  point(x: number, y: number): { x: number; y: number } {
    return this.head.getWorldTransformMatrix().transformPoint(x - neck.x, y - neck.y);
  }

  draw(time: number, still: boolean) {
    const { tilt, headX, purr } = this.pose;
    const unwell = this.sick && this.mouth === 'rest';
    const headY = this.pose.headY + (unwell ? 7 : 0);
    const ears = Math.max(this.pose.ears, unwell ? 0.45 : 0);
    const lids = this.pose.lids;
    const breath = still ? 0 : Math.sin(time / 620);
    const purring = still ? 0 : purr * Math.sin(time / 21) * 1.1;

    this.torso.setScale(1 - breath * 0.003, 1 + breath * 0.008);
    if (this.plate) {
      // The head is part of the plate: only wearables and eyelids sit on it, so keep them still on the drawn head.
      this.head.setPosition(neck.x - ground.x, neck.y - ground.y - breath * 3.4).setAngle(0);
      this.drawOnPlate(time, still);
      return;
    }
    for (const name of puppetParts) this.parts.get(name)?.setVisible(true);
    this.head.setPosition(neck.x - ground.x + headX + purring, neck.y - ground.y + headY - breath * 3.4);
    this.head.setAngle(tilt + (still ? 0 : Math.sin(time / 1900) * 0.8));

    const twitch = still ? 0 : this.pulse(time, this.nextTwitch, 260);
    if (time > this.nextTwitch + 260) this.nextTwitch = time + 2600 + Math.random() * 4200;
    // folded ears turn only as far as their root can follow; further and the ear comes away from the skull
    this.parts.get('earLeft')!.setAngle(-ears * 30 - twitch * 7);
    this.parts.get('earRight')!.setAngle(ears * 32);
    this.parts.get('tail')!.setAngle(still ? 0 : Math.sin(time / (purr > 0.5 ? 520 : 1100)) * (1.6 + purr * 1.2));

    const blink = still ? 0 : this.pulse(time, this.nextBlink, 190);
    if (time > this.nextBlink + 190) this.nextBlink = time + 2200 + Math.random() * 3600;
    const closed = this.mouth === 'yawn' || this.mouth === 'yuck' || this.mouth === 'angry' || unwell ? 0 : Math.max(lids, blink);
    this.show('eyesUp', this.lookUp && closed < 0.3);
    this.show('eyesHalf', closed >= 0.3 && closed < 0.75);
    this.show('eyesClosed', closed >= 0.75);
    this.show('mouthSmile', this.mouth === 'smile');
    this.show('mouthOpen', this.mouth === 'open');
    this.show('faceYawn', this.mouth === 'yawn');
    this.show('faceYuck', this.mouth === 'yuck');
    this.show('faceAngry', this.mouth === 'angry');
    this.show('faceSick', unwell);
    this.dress();
    for (const name of ['dirtBody', 'dirtHead']) this.parts.get(name as PartName)?.setVisible(this.dirt > 0).setAlpha(this.dirt);
  }

  private drawOnPlate(time: number, still: boolean) {
    // while the first frame fades in, the puppet still shows underneath
    const fadingIn = (this.plate?.alpha ?? 1) < 1;
    for (const name of puppetParts) this.parts.get(name)?.setVisible(fadingIn);
    for (const name of ['mouthSmile', 'mouthOpen', 'faceYawn', 'faceYuck', 'faceAngry', 'faceSick', 'eyesUp', 'dirtBody']) this.show(name, false);
    const blink = still ? 0 : this.pulse(time, this.nextBlink, 190);
    if (time > this.nextBlink + 190) this.nextBlink = time + 2200 + Math.random() * 3600;
    const closed = Math.max(this.pose.lids, blink);
    this.show('eyesHalf', closed >= 0.3 && closed < 0.75);
    this.show('eyesClosed', closed >= 0.75);
    this.dress();
    this.parts.get('dirtHead' as PartName)?.setVisible(this.dirt > 0).setAlpha(this.dirt);
  }

  /** Shows the worn items, drawn from a colour variant's own texture when it has one. */
  private dress() {
    const wear: [PartName, boolean][] = [
      ['wearCollar' as PartName, this.wornBase.neck === 'collar'],
      ['wearBow' as PartName, this.wornBase.neck === 'bow'],
      ['wearHat' as PartName, this.wornBase.head === 'hat'],
    ];
    for (const [name, on] of wear) {
      const part = this.parts.get(name);
      if (!part) continue;
      part.setVisible(on);
      if (!on) continue;
      const variant = this.wearTextures[name as 'wearHat'];
      if (variant && part.texture.key !== variant) part.setTexture(variant);
      else if (!variant && part.texture.key !== this.rigKey) part.setTexture(this.rigKey, name);
    }
  }

  private pulse(time: number, start: number, length: number) {
    const t = (time - start) / length;
    return t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0;
  }

  private show(name: string, visible: boolean) {
    this.parts.get(name as PartName)?.setVisible(visible);
  }

  private part(scene: Phaser.Scene, key: string, name: PartName, parent: { x: number; y: number }) {
    const f = rig.frames[name];
    const pivot = pivots[name] ?? parent;
    const image = scene.add.image(pivot.x - parent.x, pivot.y - parent.y, key, name)
      .setOrigin(((pivot.x - f.x) * f.scale) / f.w, ((pivot.y - f.y) * f.scale) / f.h)
      .setScale(1 / f.scale);
    this.parts.set(name, image);
    return image;
  }
}

/** The puppet's own drawing, hidden while a plate pose is shown. */
const puppetParts = ['body', 'tail', 'head', 'earLeft', 'earRight'] as PartName[];

/** Plate pixels covered by the full idle sprite the scene layout was measured with. */
const plateHeight = (1312 * 1024) / 1400;
