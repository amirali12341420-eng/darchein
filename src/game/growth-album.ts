import { persianDate, snapshotFrame, type Photo } from './album';
import { growthStages } from './growth';

const pendingKey = 'darchein:growth-album:v1';

export function loadPendingGrowthPhotos() {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(pendingKey) ?? '[]');
    if (Array.isArray(value)) {
      return new Set<number>(value.filter((stage) => Number.isInteger(stage) && stage > 0 && stage < growthStages.length));
    }
  } catch { /* start with an empty queue when storage is unavailable */ }
  return new Set<number>();
}

export function storePendingGrowthPhotos(queue: Set<number>) {
  try {
    if (queue.size) localStorage.setItem(pendingKey, JSON.stringify([...queue]));
    else localStorage.removeItem(pendingKey);
  } catch { /* queued photos still work during this visit */ }
}

export const growthAlbumText = {
  title: 'اون روز / امروز',
  first: 'روز اول',
  then: 'اون روز',
  now: 'امروز',
  days: (count: number) => `${new Intl.NumberFormat('fa-IR').format(count)} روز با هم`,
};

async function decode(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function subjectCrop(image: HTMLImageElement) {
  const { border, footer } = snapshotFrame;
  const sceneWidth = image.naturalWidth - 2 * border;
  const sceneHeight = image.naturalHeight - border - footer;
  // Keep both faces and the kitten's paws in view, ending just past the owner's knees.
  return {
    x: border + sceneWidth * 0.04, y: border + sceneHeight * 0.51,
    width: sceneWidth * 0.89, height: sceneHeight * 0.46,
  };
}

export async function growthCard(before: Photo, today: { image: Blob; time: number }, name: string, days: number, stage: string): Promise<Blob> {
  const [thenImage, todayImage] = await Promise.all([decode(before.image), decode(today.image)]);
  await document.fonts.ready;
  const panelWidth = 346;
  const panelTop = 109;
  const todayCrop = subjectCrop(todayImage);
  const panelHeight = Math.round(panelWidth * todayCrop.height / todayCrop.width);
  const panelBottom = panelTop + panelHeight;
  const canvas = document.createElement('canvas');
  canvas.width = 780;
  canvas.height = panelBottom + 173;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fbf6ea';
  c.beginPath();
  c.roundRect(0, 0, canvas.width, canvas.height, 32);
  c.fill();
  c.fillStyle = '#49382f';
  c.textAlign = 'center';
  c.direction = 'rtl';
  c.font = '800 44px Vazirmatn, Tahoma, sans-serif';
  c.fillText(name, 390, 70, 680);

  const panels = [
    { img: thenImage, x: 402, title: growthAlbumText.then, time: before.time },
    { img: todayImage, x: 32, title: growthAlbumText.now, time: today.time },
  ];
  for (const { img, x, title, time } of panels) {
    const crop = subjectCrop(img);
    const scale = Math.min(panelWidth / crop.width, panelHeight / crop.height);
    const width = crop.width * scale;
    const height = crop.height * scale;
    const centre = x + panelWidth / 2;
    c.save();
    c.beginPath();
    c.roundRect(x, panelTop, panelWidth, panelHeight, 20);
    c.clip();
    c.fillStyle = '#efe5cc';
    c.fillRect(x, panelTop, panelWidth, panelHeight);
    c.drawImage(img, crop.x, crop.y, crop.width, crop.height, centre - width / 2, panelTop + (panelHeight - height) / 2, width, height);
    c.restore();
    c.fillStyle = '#49382f';
    c.font = '800 30px Vazirmatn, Tahoma, sans-serif';
    c.fillText(title, centre, panelBottom + 45);
    c.fillStyle = '#765f50';
    c.font = '600 23px Vazirmatn, Tahoma, sans-serif';
    c.fillText(persianDate.format(time), centre, panelBottom + 83, 320);
  }
  c.fillStyle = '#376953';
  c.font = '800 27px Vazirmatn, Tahoma, sans-serif';
  c.fillText(`${growthAlbumText.days(days)} · ${stage}`, 390, panelBottom + 143, 690);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => {
    if (blob) resolve(blob);
    else reject(new Error('Could not render the growth card'));
  }, 'image/png'));
}
