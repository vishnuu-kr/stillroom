import type { ShootProject } from '@/types/culling';

function openLibrary(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('stillroom-photo-library', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('library');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('The photo library is open in another tab.'));
  });
}

export async function loadImportedShoots(): Promise<ShootProject[]> {
  const db = await openLibrary();
  try {
    const shoots = await new Promise<ShootProject[]>((resolve, reject) => {
      const request = db.transaction('library').objectStore('library').get('imports');
      request.onsuccess = () => resolve(request.result ?? []);
      request.onerror = () => reject(request.error);
    });
    return shoots.map((shoot) => ({
      ...shoot,
      frames: shoot.frames.map((frame) => {
        if (!frame.sourceFile) return frame;
        const url = URL.createObjectURL(frame.sourceFile);
        return { ...frame, src: url, thumbSrc: url };
      }),
    }));
  } finally {
    db.close();
  }
}

export async function saveImportedShoots(shoots: ShootProject[]): Promise<void> {
  const db = await openLibrary();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('library', 'readwrite');
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
      transaction.objectStore('library').put(shoots.map((shoot) => ({
        ...shoot,
        frames: shoot.frames.map((frame) => ({ ...frame, src: '', thumbSrc: '' })),
      })), 'imports');
    });
  } finally {
    db.close();
  }
}
