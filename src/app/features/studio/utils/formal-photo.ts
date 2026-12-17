const MODELS = 'https://storage.googleapis.com/mediapipe-models';
const WIDTH = 800;
const HEIGHT = 1000;
/** En un retrato profesional la cara ocupa algo más de un tercio del alto. */
const FACE_RATIO = 0.36;
const FACE_CENTER_Y = 0.45;
/** El modelo que cambia la ropa solo admite referencias de menos de 512 px. */
const REFERENCE = { width: 408, height: 510 };
const CLOSE_UP_RATIO = 0.6;

/** Centro y borde del fondo de estudio, según el sector de la oferta. */
const BACKDROPS = {
  formal: ['#c5ccd5', '#8d97a5'],
  technical: ['#eef0f3', '#c4cbd3'],
  creative: ['#f4f0ea', '#d8cfc3'],
};
const BACKDROP_BY_SECTOR: Record<string, keyof typeof BACKDROPS> = {
  technology: 'technical',
  data: 'technical',
  product: 'technical',
  startup: 'creative',
  design: 'creative',
  marketing: 'creative',
};

export class PhotoError extends Error {}

/**
 * Retrato formal con IA local: la foto no sale del navegador. Cambia fondo, encuadre
 * y contraste; nunca la cara, el tono de piel ni la ropa.
 */
export async function formalizePhoto(src: string, sector = ''): Promise<string> {
  const { ImageSegmenter, vision, image, face } = await findFace(src);
  const { canvas, context } = cropTo(image, portraitCrop(face, image), WIDTH, HEIGHT);
  image.close();

  const segmenter = await ImageSegmenter.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: `${MODELS}/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite`,
    },
    runningMode: 'IMAGE',
    outputConfidenceMasks: true,
    outputCategoryMask: false,
  });
  const result = segmenter.segment(canvas);
  const person = blur(result.confidenceMasks!.at(-1)!.getAsFloat32Array());
  result.close();
  segmenter.close();

  const portrait = context.getImageData(0, 0, WIDTH, HEIGHT);
  paintBackdrop(context, BACKDROPS[BACKDROP_BY_SECTOR[sector] ?? 'formal']);
  const backdrop = context.getImageData(0, 0, WIDTH, HEIGHT).data;
  const { low, gain } = contrast(portrait.data);
  for (let i = 0; i < person.length; i++) {
    // Umbral alto: recorta un poco hacia dentro y elimina el halo del fondo original.
    const t = Math.min(1, Math.max(0, (person[i] - 0.6) / 0.38));
    const alpha = t * t * (3 - 2 * t);
    for (let c = i * 4; c < i * 4 + 3; c++) {
      const tone = Math.min(255, Math.max(0, (portrait.data[c] - low) * gain));
      portrait.data[c] = tone * alpha + backdrop[c] * (1 - alpha);
    }
  }
  context.putImageData(portrait, 0, 0);
  return toDataUrl(await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 }));
}

/** Retrato y primer plano pequeños: es lo único que sale del navegador al cambiar la ropa. */
export async function photoReferences(src: string): Promise<{ portrait: Blob; face: Blob }> {
  const { image, face } = await findFace(src);
  const reference = (ratio: number) =>
    cropTo(
      image,
      portraitCrop(face, image, ratio),
      REFERENCE.width,
      REFERENCE.height,
    ).canvas.convertToBlob({ type: 'image/jpeg', quality: 0.95 });
  const [portrait, closeUp] = await Promise.all([reference(FACE_RATIO), reference(CLOSE_UP_RATIO)]);
  image.close();
  return { portrait, face: closeUp };
}

async function findFace(src: string) {
  const { FaceDetector, FilesetResolver, ImageSegmenter } = await import('@mediapipe/tasks-vision');
  const vision = await FilesetResolver.forVisionTasks('/mediapipe');
  const image = await createImageBitmap(await (await fetch(src)).blob());

  const detector = await FaceDetector.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: `${MODELS}/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite`,
    },
    runningMode: 'IMAGE',
  });
  const faces = detector.detect(image).detections;
  detector.close();
  const face = faces[0]?.boundingBox;
  if (!face)
    throw new PhotoError('No se ve bien la cara. Prueba con una foto de frente y con luz.');
  if (faces.length > 1)
    throw new PhotoError('Hay más de una cara. Usa una foto donde salgas solo tú.');
  return { ImageSegmenter, vision, image, face };
}

function cropTo(
  image: ImageBitmap,
  crop: ReturnType<typeof portraitCrop>,
  width: number,
  height: number,
) {
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
  return { canvas, context };
}

/** Recorte 4:5 centrado en la cara y siempre dentro de la imagen. */
export function portraitCrop(
  face: { originX: number; originY: number; width: number; height: number },
  image: { width: number; height: number },
  faceRatio = FACE_RATIO,
) {
  const height = Math.min(face.height / faceRatio, image.height, image.width * (HEIGHT / WIDTH));
  const width = height * (WIDTH / HEIGHT);
  const within = (value: number, max: number) => Math.min(Math.max(0, value), max);
  return {
    x: within(face.originX + face.width / 2 - width / 2, image.width - width),
    y: within(face.originY + face.height / 2 - height * FACE_CENTER_Y, image.height - height),
    width,
    height,
  };
}

/** Estira el contraste solo un poco: corrige una foto lavada sin aclarar la piel. */
function contrast(data: Uint8ClampedArray): { low: number; gain: number } {
  const histogram = new Uint32Array(256);
  for (let i = 0; i < data.length; i += 4) {
    histogram[Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])]++;
  }
  const percentile = (share: number) => {
    let left = (data.length / 4) * share;
    return histogram.findIndex((count) => (left -= count) <= 0);
  };
  const low = Math.min(12, percentile(0.005));
  return { low, gain: Math.min(1.12, 255 / Math.max(1, percentile(0.995) - low)) };
}

/** Media móvil en ambos ejes: la máscara viene de 256 px y sus bordes son dentados. */
function blur(mask: Float32Array, radius = 5): Float32Array {
  const pass = (
    source: Float32Array,
    length: number,
    lines: number,
    step: number,
    jump: number,
  ) => {
    const target = new Float32Array(source.length);
    for (let line = 0; line < lines; line++) {
      const at = (i: number) => line * jump + Math.min(length - 1, Math.max(0, i)) * step;
      let sum = 0;
      for (let i = -radius; i <= radius; i++) sum += source[at(i)];
      for (let i = 0; i < length; i++) {
        target[at(i)] = sum / (2 * radius + 1);
        sum += source[at(i + radius + 1)] - source[at(i - radius)];
      }
    }
    return target;
  };
  return pass(pass(mask, WIDTH, HEIGHT, 1, WIDTH), HEIGHT, WIDTH, WIDTH, 1);
}

function paintBackdrop(context: OffscreenCanvasRenderingContext2D, [center, edge]: string[]): void {
  const gradient = context.createRadialGradient(
    WIDTH / 2,
    HEIGHT * 0.4,
    0,
    WIDTH / 2,
    HEIGHT * 0.4,
    HEIGHT * 0.75,
  );
  gradient.addColorStop(0, center);
  gradient.addColorStop(1, edge);
  context.fillStyle = gradient;
  context.fillRect(0, 0, WIDTH, HEIGHT);
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
