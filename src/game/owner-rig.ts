import type Phaser from 'phaser';
import rig from './owner-rig.json';

type PartName = keyof typeof rig.frames;
type Point = { x: number; y: number };

/** Measured on the owner's shared 1024px art plate. */
const ground: Point = { x: 512, y: 973.5 };
const shoulder: Point = { x: 392, y: 410 };
const plateHeight = (1263 * 1024) / 1400;

/** Measured on the separate arm art, which points left from a shoulder on the right. */
const armJoints = { shoulder: { x: 900, y: 450 }, elbow: { x: 600, y: 585 }, wrist: { x: 300, y: 560 }, palm: { x: 175, y: 550 } };
/** Arm plate pixels to body plate pixels for the hand (its drawn size)… */
const armScale = 0.62;
/** …and along the upper arm and forearm, a little longer so her hand reaches the floor and the kitten's tail. */
const reachScale = 0.72;

const length = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const angle = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x);
/** A limb piece as drawn once stretched: x by reachScale, y by armScale. */
const stretched = (a: Point, b: Point): Point => ({ x: (b.x - a.x) * reachScale, y: (b.y - a.y) * armScale });
const origin: Point = { x: 0, y: 0 };
const upperLength = length(origin, stretched(armJoints.shoulder, armJoints.elbow));
const foreLength = length(origin, stretched(armJoints.elbow, armJoints.wrist));
const upperAngle = angle(origin, stretched(armJoints.shoulder, armJoints.elbow));
const foreAngle = angle(origin, stretched(armJoints.elbow, armJoints.wrist));

export interface ArmPose {
  /** Wrist position on the owner's plate. */
  x: number;
  y: number;
  /** Turn of the hand, in degrees from its drawn palm-down angle. */
  hand: number;
}

function palmOffset(hand: number): Point {
  const turn = (hand * Math.PI) / 180;
  const dx = (armJoints.palm.x - armJoints.wrist.x) * armScale;
  const dy = (armJoints.palm.y - armJoints.wrist.y) * armScale;
  return { x: dx * Math.cos(turn) - dy * Math.sin(turn), y: dx * Math.sin(turn) + dy * Math.cos(turn) };
}

/** Degrees the hand may turn away from the forearm's line. */
const maxWristBend = 34;

export const restingArm: ArmPose = { x: 285, y: 828, hand: -30 };

export class OwnerRig {
  readonly root: Phaser.GameObjects.Container;
  readonly arm: ArmPose = { ...restingArm };
  joy = false;
  worried = false;
  /** A short wide-eyed moment, for when the kitten does something unexpected. */
  surprised = false;

  private readonly upper: Phaser.GameObjects.Image;
  private readonly fore: Phaser.GameObjects.Image;
  private readonly hand: Phaser.GameObjects.Image;
  private readonly faces = new Map<string, Phaser.GameObjects.Image>();
  private readonly body: Phaser.GameObjects.Container;
  private nextBlink = 2600;

  constructor(scene: Phaser.Scene, key: string, height: number) {
    const texture = scene.textures.get(key);
    for (const [name, f] of Object.entries(rig.frames)) texture.add(name, 0, f.u, f.v, f.w, f.h);

    const image = (name: PartName, pivot: Point, scale = 1) => {
      const f = rig.frames[name];
      return scene.add.image(0, 0, key, name)
        .setOrigin(((pivot.x - f.x) * f.scale) / f.w, ((pivot.y - f.y) * f.scale) / f.h)
        .setScale(scale / f.scale);
    };

    // the limb pieces stretch along their length only, so the arm reaches further without a bigger hand
    this.upper = image('upperArm', armJoints.shoulder, armScale);
    this.upper.scaleX *= reachScale / armScale;
    this.fore = image('forearm', armJoints.elbow, armScale);
    this.fore.scaleX *= reachScale / armScale;
    this.hand = image('hand', armJoints.wrist, armScale);
    const faces = ['faceBlink', 'faceJoy', 'faceWorried', 'faceSurprised'].filter((name): name is PartName => name in rig.frames).map((name) => {
      const face = image(name, ground);
      this.faces.set(name, face);
      return face;
    });

    // hair that falls over the shoulder sits above the arm, when the drawing has any
    const hair = 'hair' in rig.frames ? [image('hair' as PartName, ground)] : [];
    this.body = scene.add.container(0, 0, [image('torso', ground), ...faces, this.upper, this.hand, this.fore, ...hair]);
    this.root = scene.add.container(0, 0, [this.body]).setScale(height / plateHeight);
    this.draw(0, true);
  }

  /** Wrist pose that puts the palm on a scene position, wherever she is leaning. */
  reach(target: Point, hand: number): ArmPose {
    const local = this.root.getWorldTransformMatrix().applyInverse(target.x, target.y);
    // the wrist limit can turn the drawn hand a little, which moves the palm: settle the wrist on the drawn turn
    let drawn = hand;
    let pose: ArmPose = { x: 0, y: 0, hand };
    for (let i = 0; i < 3; i++) {
      const offset = palmOffset(drawn);
      pose = { x: local.x + ground.x - offset.x, y: local.y + ground.y - offset.y, hand };
      drawn = this.joints(pose).hand;
    }
    return pose;
  }

  /** Scene position of the palm as drawn: a target beyond her reach leaves the hand at full stretch, and props follow it. */
  palm(): Point {
    const { wrist, hand } = this.joints(this.arm);
    const offset = palmOffset(hand);
    return this.root.getWorldTransformMatrix().transformPoint(wrist.x + offset.x - ground.x, wrist.y + offset.y - ground.y);
  }

  /**
   * Where the elbow and wrist are drawn (the pose pulled in to arm's length; the elbow hangs below the line from shoulder
   * to wrist) and the hand's drawn turn: a wrist bends only so far from the forearm's line, or the joint shows a step.
   */
  private joints(arm: ArmPose) {
    const distance = Math.min(Math.max(length(shoulder, arm), 40), upperLength + foreLength - 1);
    const line = angle(shoulder, arm);
    const bend = Math.acos(Math.min(1, (upperLength ** 2 + distance ** 2 - foreLength ** 2) / (2 * upperLength * distance)));
    const upperTurn = line - bend;
    const elbow = { x: shoulder.x + Math.cos(upperTurn) * upperLength, y: shoulder.y + Math.sin(upperTurn) * upperLength };
    const wrist = { x: shoulder.x + Math.cos(line) * distance, y: shoulder.y + Math.sin(line) * distance };
    const foreTurn = angle(elbow, wrist) - foreAngle;
    // the forearm is drawn pointing left (about 180°), so its turn wraps past ±180; bring it back to one turn
    const foreDegrees = ((((foreTurn * 180) / Math.PI) % 360) + 540) % 360 - 180;
    const hand = foreDegrees + Math.max(-maxWristBend, Math.min(maxWristBend, arm.hand - foreDegrees));
    return { upperTurn, elbow, wrist, foreTurn, hand };
  }

  draw(time: number, still: boolean) {
    this.body.setScale(1, still ? 1 : 1 + Math.sin(time / 900) * 0.003);

    const { upperTurn, elbow, wrist, foreTurn, hand } = this.joints(this.arm);
    this.upper.setPosition(shoulder.x - ground.x, shoulder.y - ground.y).setRotation(upperTurn - upperAngle);
    this.fore.setPosition(elbow.x - ground.x, elbow.y - ground.y).setRotation(foreTurn);
    this.hand.setPosition(wrist.x - ground.x, wrist.y - ground.y).setAngle(hand);

    const blinking = !still && time > this.nextBlink;
    if (time > this.nextBlink + 130) this.nextBlink = time + 2800 + Math.random() * 3200;
    this.faces.get('faceBlink')?.setVisible(blinking && !this.joy && !this.surprised);
    this.faces.get('faceJoy')?.setVisible(this.joy && !this.surprised);
    this.faces.get('faceWorried')?.setVisible(this.worried && !this.joy && !this.surprised && !blinking);
    this.faces.get('faceSurprised')?.setVisible(this.surprised);
  }
}
