/**
 * The photo album: framed snapshots of the scene, kept in the browser's IndexedDB on this device.
 */
export interface Photo {
  id: number;
  time: number;
  caption: string;
  image: Blob;
  stage?: number;
  kind?: 'comparison';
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
    const tx = db.transaction(store, mode);
    db.close();
    const request = work(tx.objectStore(store));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
  }));
}

export async function listPhotos(): Promise<Photo[]> {
  const all = await run<Photo[]>('readonly', (photos) => photos.getAll() as IDBRequest<Photo[]>);
  return all.sort((a, b) => b.time - a.time);
}

export async function addPhoto(image: Blob, caption: string): Promise<boolean> {
  return (await savePhoto(image, caption)) !== null;
}

/** Reuse the oldest original snapshot for saves from before the growth album. */
export function firstGrowthPhoto(image: Blob, caption: string) {
  return savePhoto(image, caption, { stage: 0 });
}

export async function savePhoto(image: Blob, caption: string, tags: Pick<Photo, 'stage' | 'kind'> = {}, time = Date.now()): Promise<Photo | null> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    db.close();
    const photos = tx.objectStore(store);
    let result: Photo | null = null;
    const insert = (count: number) => {
      if (count >= albumLimit) return;
      const record = { time, caption, image, ...tags };
      const added = photos.add(record);
      added.onsuccess = () => { result = { ...record, id: Number(added.result) }; };
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error);
    if (tags.stage === undefined) {
      const count = photos.count();
      count.onsuccess = () => insert(count.result);
      return;
    }
    const request = photos.getAll() as IDBRequest<Photo[]>;
    request.onsuccess = () => {
      const all = request.result;
      const existing = all.find((photo) => photo.stage === tags.stage);
      if (existing) { result = existing; return; }
      if (tags.stage === 0) {
        const oldest = all
          .filter((photo) => photo.stage === undefined && photo.kind !== 'comparison')
          .reduce<Photo | undefined>((first, candidate) => !first || candidate.time < first.time ? candidate : first, undefined);
        if (oldest) {
          result = { ...oldest, stage: 0 };
          photos.put(result);
          return;
        }
      }
      insert(all.length);
    };
  });
}

export function deletePhoto(id: number) {
  return run('readwrite', (photos) => photos.delete(id));
}

export const persianDate = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric', month: 'long', day: 'numeric' });
export const snapshotFrame = { width: 600, border: 22, footer: 92 };

/** The scene in a cream frame, with the pet's name, the caption and the date along the bottom. */
export function framePhoto(scene: HTMLCanvasElement, petName: string, caption: string): Promise<Blob> {
  const { width, border, footer } = snapshotFrame;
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
