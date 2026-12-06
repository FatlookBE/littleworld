import { loadPaintedImage } from "./asset-status";

const CELL = 96;
const COLUMNS = 4;
const tiles = {
  sawhorse: 0,
  bucket: 1,
  starter: 2,
  loaves: 3,
  seedBasket: 4,
  seedSack: 5,
  lantern: 6,
  cistern: 7,
} as const;

let sheet: HTMLImageElement | undefined;

function propSheet() {
  if (!sheet && typeof Image !== "undefined") {
    sheet = new Image();
    loadPaintedImage(sheet, "/assets/painted-props.webp");
  }
  return sheet?.complete &&
    sheet.naturalWidth === COLUMNS * CELL &&
    sheet.naturalHeight === 2 * CELL
    ? sheet
    : undefined;
}

/** Return false while the atlas is unavailable, so clues can still be drawn. */
export function drawPaintedProp(
  c: CanvasRenderingContext2D,
  prop: keyof typeof tiles,
  x: number,
  ground: number,
  size: number,
): boolean {
  const image = propSheet();
  if (!image) return false;
  const index = tiles[prop];
  c.drawImage(
    image,
    (index % COLUMNS) * CELL,
    Math.floor(index / COLUMNS) * CELL,
    CELL,
    CELL,
    x - size / 2,
    ground - size,
    size,
    size,
  );
  return true;
}

// Crop the lamp itself out of the bridge-lantern tile, leaving the post behind.
export function drawHandLantern(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
) {
  const image = propSheet();
  if (!image) return false;
  const width = height * (39 / 59);
  c.drawImage(image, 233, 130, 39, 59, x - width / 2, y, width, height);
  return true;
}
