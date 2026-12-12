const MAX_CACHED_IMAGES = 60;

const decodedCache = new Map<string, HTMLImageElement>();
const inflightLoads = new Map<string, Promise<HTMLImageElement>>();

function rememberImage(url: string, img: HTMLImageElement) {
  decodedCache.delete(url);
  decodedCache.set(url, img);

  if (decodedCache.size > MAX_CACHED_IMAGES) {
    const oldestKey = decodedCache.keys().next().value;
    if (oldestKey !== undefined) {
      decodedCache.delete(oldestKey);
    }
  }
}

function waitForImageLoad(img: HTMLImageElement, url: string): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (img.complete) {
      if (img.naturalWidth > 0) {
        resolve();
      } else {
        reject(new Error(`Failed to load image: ${url}`));
      }
      return;
    }

    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
  });
}

export function isImageReady(url: string): boolean {
  return decodedCache.has(url);
}

/**
 * Download and decode an image off-DOM so swapping it into a visible <img> paints
 * immediately without clearing the previous frame to black.
 */
export function loadImage(url: string): Promise<HTMLImageElement> {
  const cached = decodedCache.get(url);
  if (cached) {
    rememberImage(url, cached);
    return Promise.resolve(cached);
  }

  const existing = inflightLoads.get(url);
  if (existing) {
    return existing;
  }

  const img = new Image();
  img.decoding = 'async';
  img.src = url;

  const promise = waitForImageLoad(img, url)
    .then(() =>
      typeof img.decode === 'function' ? img.decode().catch(() => undefined) : undefined
    )
    .then(() => {
      inflightLoads.delete(url);
      rememberImage(url, img);
      return img;
    })
    .catch((error: unknown) => {
      inflightLoads.delete(url);
      throw error;
    });

  inflightLoads.set(url, promise);
  return promise;
}

export function preloadImage(url: string): void {
  if (decodedCache.has(url) || inflightLoads.has(url)) return;
  void loadImage(url).catch(() => undefined);
}
