/**
 * The photo album: framed snapshots of the scene, kept in the browser's IndexedDB on this device.
 */
export interface Photo {
  id: number;
  time: number;
  caption: string;
  image: Blob;
}

const dbName = 'darchein-album';
const store = 'photos';
export const albumLimit = 120;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(store, { keyPath: 'id', autoIncrement: true });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function run<T>(mode: IDBTransactionMode, work: (photos: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then((db) => new Promise<T>((resolve, reject) => {
    const request = work(db.transaction(store, mode).objectStore(store));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }));
}

export async function listPhotos(): Promise<Photo[]> {
  const all = await run<Photo[]>('readonly', (photos) => photos.getAll() as IDBRequest<Photo[]>);
  return all.sort((a, b) => b.time - a.time);
}

export async function addPhoto(image: Blob, caption: string): Promise<boolean> {
  const count = await run<number>('readonly', (photos) => photos.count());
  if (count >= albumLimit) return false;
  await run('readwrite', (photos) => photos.add({ time: Date.now(), caption, image }));
  return true;
}

export function deletePhoto(id: number) {
  return run('readwrite', (photos) => photos.delete(id));
}

const persianDate = new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' });

/** The scene in a cream frame, with the pet's name, the caption and the date along the bottom. */
export function framePhoto(scene: HTMLCanvasElement, petName: string, caption: string): Promise<Blob> {
  const width = 600;
  const border = 22;
  const footer = 92;
  const sceneWidth = width - border * 2;
  const sceneHeight = Math.round((scene.height / scene.width) * sceneWidth);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = sceneHeight + border + footer;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fbf6ea';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.save();
  c.beginPath();
  c.roundRect(border, border, sceneWidth, sceneHeight, 14);
  c.clip();
  c.drawImage(scene, border, border, sceneWidth, sceneHeight);
  c.restore();
  c.direction = 'rtl';
  c.textAlign = 'right';
  c.fillStyle = '#3f2f27';
  c.font = '800 26px Vazirmatn, Tahoma, sans-serif';
  c.fillText(caption || petName, width - border - 6, sceneHeight + border + 42);
  c.fillStyle = '#8a7a6c';
  c.font = '600 18px Vazirmatn, Tahoma, sans-serif';
  c.fillText(persianDate.format(new Date()), width - border - 6, sceneHeight + border + 74);
  c.textAlign = 'left';
  c.font = '26px sans-serif';
  c.fillText('🐾', border + 6, sceneHeight + border + 58);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no photo'))), 'image/jpeg', 0.86));
}
