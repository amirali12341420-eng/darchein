import type Phaser from 'phaser';

type Point = readonly [number, number];
type Placement = { x: number; y: number; height: number };

// Landmarks measured on the full-resolution owner-feeding-low.png art.
const sourceSize = 1254;
const hinge: Point = [210, 1053];
const palm: Point = [123, 1106];

// The hand extends under the sleeve cut so the cuff stays over the wrist as it turns.
const handOutline: readonly Point[] = [[18, 1060], [168, 1031], [184, 1029], [220, 1037], [248, 1054], [273, 1102], [278, 1210], [18, 1210]];
const wristCut: readonly Point[] = [[18, 1060], [176, 1040], [189, 1040], [220, 1049], [243, 1063], [256, 1085], [277, 1112], [277, 1210], [18, 1210]];
const handBounds = { x: 16, y: 1025, width: 265, height: 190 };

export function createFeedingWrist(scene: Phaser.Scene, key: string, placement: Placement) {
  const source = scene.textures.get(key).getSourceImage();
  if (!(source instanceof HTMLImageElement)) throw new TypeError('Expected the feeding pose image');

  const scale = source.height / sourceSize;
  const bodyKey = `${key}-body`;
  const handKey = `${key}-wrist`;
  const jointX = hinge[0] * scale;
  const jointY = hinge[1] * scale;
  const cropX = Math.floor(handBounds.x * scale);
  const cropY = Math.floor(handBounds.y * scale);
  const cropWidth = Math.ceil(handBounds.width * scale);
  const cropHeight = Math.ceil(handBounds.height * scale);

  if (!scene.textures.exists(bodyKey)) {
    const body = makeTexture(scene, bodyKey, source.width, source.height);
    const bodyContext = body.getContext();
    bodyContext.drawImage(source, 0, 0);
    bodyContext.save();
    bodyContext.globalCompositeOperation = 'destination-out';
    traceOutline(bodyContext, wristCut, scale, 0, 0);
    bodyContext.fill();
    bodyContext.restore();
    body.refresh();
  }

  if (!scene.textures.exists(handKey)) {
    const hand = makeTexture(scene, handKey, cropWidth, cropHeight);
    const handContext = hand.getContext();
    handContext.save();
    traceOutline(handContext, handOutline, scale, cropX, cropY);
    handContext.clip();
    handContext.drawImage(source, -cropX, -cropY);
    handContext.restore();
    hand.refresh();
  }

  const wrist = scene.add.image(jointX - source.width / 2, jointY - source.height, handKey)
    .setOrigin((jointX - cropX) / cropWidth, (jointY - cropY) / cropHeight);
  const body = scene.add.image(0, 0, bodyKey).setOrigin(0.5, 1);
  const pose = scene.add.container(placement.x, placement.y, [wrist, body])
    .setScale(placement.height / source.height);

  return {
    pose,
    wrist,
    palmPosition() {
      return wrist.getWorldTransformMatrix().transformPoint((palm[0] - hinge[0]) * scale, (palm[1] - hinge[1]) * scale);
    },
  };
}

function makeTexture(scene: Phaser.Scene, key: string, width: number, height: number) {
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) throw new Error(`Could not create texture ${key}`);
  return texture;
}

function traceOutline(context: CanvasRenderingContext2D, points: readonly Point[], scale: number, offsetX: number, offsetY: number) {
  context.beginPath();
  for (const [x, y] of points) context.lineTo(x * scale - offsetX, y * scale - offsetY);
  context.closePath();
}
