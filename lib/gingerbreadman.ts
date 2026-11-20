/**
 * Gingerbread man & girl template (2026-11-06, English only; girl variant & 2 ft preset added 2026-11-17).
 * The outlines are unions of head, body, arms, legs (and dress + hair bow for the girl), built once with
 * shapely and stored here, scaled so height is 1. Small sizes are laid out in a grid on one sheet;
 * large ones (doors, bulletin boards) are split across sheets.
 */
import { calculateTilePlan, getPaperDimensions, type PageOrientation, type PaperSize, type TilePlan, type TileRegion } from "@/lib/geometry";
import { polygonTouchesRect, type Point } from "@/lib/stocking";

export type { Point };
export type ManPreset = "cookie" | "ornament" | "craft" | "large" | "door" | "custom";
export type ManVariant = "boy" | "girl";
export type Unit = "in" | "cm";

const IN = 25.4;
/** Width of the classic boy figure when its height is 1. */
export const ASPECT = 0.8381;
export const OUTLINE: Point[] = [[0.1837, 0.5197], [0.194, 0.5184], [0.2073, 0.5216], [0.216, 0.5273], [0.2241, 0.5384], [0.2269, 0.5483], [0.2298, 0.5824], [0.2375, 0.6276], [0.2341, 0.6407], [0.1258, 0.8616], [0.119, 0.88], [0.1162, 0.8975], [0.1161, 0.91], [0.1209, 0.9345], [0.1326, 0.958], [0.1492, 0.9767], [0.1636, 0.987], [0.1759, 0.993], [0.1929, 0.9981], [0.2064, 0.9998], [0.2241, 0.9992], [0.2374, 0.9966], [0.255, 0.9898], [0.2701, 0.9804], [0.2838, 0.9676], [0.2954, 0.9513], [0.3686, 0.8028], [0.3729, 0.7972], [0.3812, 0.7909], [0.3877, 0.7881], [0.3981, 0.7866], [0.4469, 0.7872], [0.4568, 0.7909], [0.465, 0.7972], [0.4711, 0.8058], [0.5431, 0.9523], [0.5577, 0.9713], [0.5774, 0.9868], [0.5897, 0.9928], [0.6077, 0.9982], [0.6253, 1.0], [0.6441, 0.9983], [0.6573, 0.9948], [0.6734, 0.9876], [0.6848, 0.98], [0.6984, 0.9671], [0.7118, 0.9472], [0.7188, 0.9286], [0.7221, 0.9048], [0.7201, 0.885], [0.7122, 0.8616], [0.6025, 0.6376], [0.6008, 0.6309], [0.6007, 0.6207], [0.6081, 0.5828], [0.6116, 0.545], [0.6155, 0.5354], [0.6247, 0.5252], [0.6339, 0.5203], [0.6441, 0.5184], [0.6543, 0.5197], [0.7455, 0.5445], [0.7677, 0.5447], [0.7881, 0.5393], [0.8021, 0.5319], [0.8136, 0.5226], [0.8214, 0.5139], [0.8293, 0.5015], [0.8351, 0.4868], [0.8375, 0.4753], [0.8381, 0.4607], [0.8367, 0.4491], [0.8305, 0.4301], [0.8217, 0.4155], [0.8077, 0.4013], [0.7897, 0.3905], [0.5633, 0.3264], [0.554, 0.3223], [0.5463, 0.3155], [0.5424, 0.3099], [0.5389, 0.3002], [0.5388, 0.2766], [0.5421, 0.2673], [0.5632, 0.2343], [0.5738, 0.2082], [0.5802, 0.1736], [0.5794, 0.1414], [0.5711, 0.1068], [0.5557, 0.0752], [0.5359, 0.0498], [0.5086, 0.027], [0.4846, 0.0137], [0.4619, 0.0057], [0.4386, 0.001], [0.4113, 0.0], [0.3872, 0.0029], [0.361, 0.0106], [0.3392, 0.0209], [0.3194, 0.0341], [0.2964, 0.0561], [0.2765, 0.0851], [0.2644, 0.1144], [0.2581, 0.1458], [0.2581, 0.1775], [0.2644, 0.2086], [0.2747, 0.2343], [0.2958, 0.2673], [0.2992, 0.2766], [0.2991, 0.3002], [0.2956, 0.3099], [0.2917, 0.3155], [0.284, 0.3223], [0.2746, 0.3264], [0.0494, 0.39], [0.0389, 0.3952], [0.0262, 0.4047], [0.0163, 0.4155], [0.0099, 0.4253], [0.0035, 0.4399], [0.0002, 0.4553], [0.0, 0.4712], [0.0028, 0.4868], [0.0087, 0.5015], [0.0173, 0.5149], [0.0283, 0.5263], [0.0413, 0.5353], [0.0549, 0.5411], [0.0662, 0.544], [0.0913, 0.5447]];
export const EYES: Point[] = [[0.3634, 0.1362], [0.4745, 0.1362]];
export const BUTTONS: Point[] = [[0.419, 0.4595], [0.419, 0.5504], [0.419, 0.6413]];
export const SMILE: Point = [0.419, 0.1968];

/** Width of the girl figure (with dress skirt and hair bow) when its height is 1. */
export const GIRL_ASPECT = 0.7751;
export const GIRL_SCALE = 0.9255;
export const GIRL_OUTLINE: Point[] = [[0.4855, 0.067], [0.4772, 0.038], [0.4635, 0.0134], [0.4495, 0.0024], [0.4413, 0.0], [0.4321, 0.0], [0.4151, 0.0065], [0.4001, 0.0194], [0.3932, 0.0284], [0.384, 0.0467], [0.3815, 0.0563], [0.3818, 0.0746], [0.3583, 0.0772], [0.3341, 0.0843], [0.3139, 0.0939], [0.2956, 0.1061], [0.2743, 0.1264], [0.2559, 0.1533], [0.2447, 0.1804], [0.2389, 0.2095], [0.2389, 0.2388], [0.2447, 0.2676], [0.2542, 0.2914], [0.2738, 0.3219], [0.2769, 0.3305], [0.2768, 0.3524], [0.27, 0.3665], [0.2628, 0.3728], [0.2541, 0.3766], [0.0457, 0.4355], [0.036, 0.4403], [0.0242, 0.4491], [0.0092, 0.4681], [0.0032, 0.4816], [0.0002, 0.4959], [0.0, 0.5106], [0.0026, 0.525], [0.0081, 0.5387], [0.016, 0.5511], [0.0262, 0.5616], [0.0382, 0.5699], [0.0508, 0.5753], [0.0613, 0.578], [0.0845, 0.5786], [0.17, 0.5555], [0.1795, 0.5543], [0.1919, 0.5573], [0.1998, 0.5625], [0.1733, 0.6048], [0.1404, 0.6624], [0.0944, 0.7482], [0.0917, 0.757], [0.0921, 0.7639], [0.0955, 0.7725], [0.106, 0.7814], [0.1571, 0.7889], [0.1164, 0.8719], [0.1101, 0.8889], [0.1074, 0.9167], [0.1119, 0.9394], [0.1227, 0.9611], [0.1381, 0.9784], [0.1514, 0.988], [0.1628, 0.9935], [0.1785, 0.9982], [0.191, 0.9998], [0.2074, 0.9993], [0.2197, 0.9969], [0.236, 0.9906], [0.25, 0.9819], [0.2627, 0.97], [0.2734, 0.9549], [0.3411, 0.8175], [0.3451, 0.8123], [0.3557, 0.8052], [0.4194, 0.8052], [0.4303, 0.8123], [0.436, 0.8203], [0.5026, 0.9559], [0.5161, 0.9734], [0.5344, 0.9878], [0.5458, 0.9933], [0.5624, 0.9983], [0.5787, 1.0], [0.5961, 0.9984], [0.6083, 0.9952], [0.6232, 0.9885], [0.6338, 0.9815], [0.6464, 0.9696], [0.6588, 0.9511], [0.6652, 0.9339], [0.6683, 0.9119], [0.6664, 0.8936], [0.6591, 0.8719], [0.6185, 0.7889], [0.663, 0.7832], [0.6718, 0.7804], [0.6772, 0.7761], [0.6823, 0.7684], [0.6836, 0.7547], [0.6273, 0.6482], [0.5761, 0.5629], [0.5867, 0.556], [0.5961, 0.5543], [0.6055, 0.5555], [0.6899, 0.5784], [0.7105, 0.5786], [0.7294, 0.5736], [0.7423, 0.5668], [0.753, 0.5582], [0.7675, 0.5387], [0.7751, 0.5144], [0.7743, 0.4902], [0.7686, 0.4726], [0.7605, 0.4591], [0.7475, 0.4459], [0.7308, 0.4359], [0.5213, 0.3766], [0.5127, 0.3728], [0.502, 0.3613], [0.4987, 0.3524], [0.4986, 0.3305], [0.5017, 0.3219], [0.5212, 0.2914], [0.531, 0.2672], [0.537, 0.2352], [0.5362, 0.2054], [0.5313, 0.1851], [0.5428, 0.1896], [0.5521, 0.1898], [0.5612, 0.1875], [0.5771, 0.1777], [0.585, 0.1699], [0.5969, 0.1521], [0.6032, 0.1334], [0.604, 0.1236], [0.6028, 0.1147], [0.5995, 0.1067], [0.5942, 0.1], [0.5868, 0.0946], [0.5787, 0.0911], [0.5602, 0.0878], [0.5411, 0.0881], [0.5207, 0.0908], [0.5164, 0.0792], [0.5086, 0.0712], [0.4978, 0.0667]];
export const GIRL_EYES: Point[] = [[0.3363, 0.2006], [0.4391, 0.2006]];
export const GIRL_BUTTONS: Point[] = [[0.3878, 0.4864], [0.3878, 0.5697]];
export const GIRL_SMILE: Point = [0.3878, 0.2567];
export const GIRL_BOW_KNOT: Point = [0.4924, 0.0949];
export const GIRL_BOW_CREASES: Array<[Point, Point]> = [
  [[0.477, 0.0779], [0.4464, 0.0438]],
  [[0.4708, 0.0871], [0.4278, 0.0714]],
  [[0.5139, 0.1027], [0.5569, 0.1183]],
  [[0.5077, 0.1119], [0.5383, 0.146]],
];
export const GIRL_EYELASHES: Array<[Point, Point]> = [
  [[0.3258, 0.1889], [0.3115, 0.1731]],
  [[0.3217, 0.1947], [0.3037, 0.1874]],
  [[0.4497, 0.1889], [0.4639, 0.1731]],
  [[0.4537, 0.1947], [0.4717, 0.1874]],
];
export const GIRL_HEM_TRIM: Point[] = [[0.1222, 0.7335], [0.1443, 0.7386], [0.1664, 0.7475], [0.1886, 0.7563], [0.2107, 0.7612], [0.2328, 0.7605], [0.255, 0.7558], [0.2771, 0.7509], [0.2992, 0.7495], [0.3214, 0.7533], [0.3435, 0.7606], [0.3656, 0.7676], [0.3878, 0.7705], [0.4099, 0.7676], [0.432, 0.7606], [0.4542, 0.7533], [0.4763, 0.7495], [0.4984, 0.7509], [0.5206, 0.7558], [0.5427, 0.7605], [0.5648, 0.7612], [0.587, 0.7563], [0.6091, 0.7475], [0.6313, 0.7386], [0.6534, 0.7335]];

export interface ManFigure {
  variant: ManVariant;
  noun: string;
  title: string;
  aspect: number;
  outline: Point[];
  eyes: Point[];
  eyeRadius: number;
  buttons: Point[];
  buttonRadius: number;
  smile: Point;
  smileScale: number;
  bowKnot?: Point;
  bowKnotRadius?: number;
  bowCreases?: Array<[Point, Point]>;
  eyelashes?: Array<[Point, Point]>;
  hemTrim?: Point[];
}

const FIGURES: Record<ManVariant, ManFigure> = {
  boy: {
    variant: "boy",
    noun: "gingerbread man",
    title: "Gingerbread man template",
    aspect: ASPECT,
    outline: OUTLINE,
    eyes: EYES,
    eyeRadius: 0.018,
    buttons: BUTTONS,
    buttonRadius: 0.018 * 1.25,
    smile: SMILE,
    smileScale: 1,
  },
  girl: {
    variant: "girl",
    noun: "gingerbread girl",
    title: "Gingerbread girl template",
    aspect: GIRL_ASPECT,
    outline: GIRL_OUTLINE,
    eyes: GIRL_EYES,
    eyeRadius: 0.018 * GIRL_SCALE,
    buttons: GIRL_BUTTONS,
    buttonRadius: 0.018 * 1.25 * GIRL_SCALE,
    smile: GIRL_SMILE,
    smileScale: GIRL_SCALE,
    bowKnot: GIRL_BOW_KNOT,
    bowKnotRadius: 0.02 * GIRL_SCALE,
    bowCreases: GIRL_BOW_CREASES,
    eyelashes: GIRL_EYELASHES,
    hemTrim: GIRL_HEM_TRIM,
  },
};

export function figureFor(variant: ManVariant = "boy"): ManFigure {
  return FIGURES[variant];
}

export const MAN_PRESETS: Array<{ id: Exclude<ManPreset, "custom">; label: string; heightMm: number; note: string }> = [
  { id: "cookie", label: "Cookie", heightMm: 4 * IN, note: "4 in" },
  { id: "ornament", label: "Craft", heightMm: 7 * IN, note: "7 in" },
  { id: "craft", label: "Poster", heightMm: 14 * IN, note: "14 in" },
  { id: "large", label: "Large", heightMm: 24 * IN, note: "2 ft" },
  { id: "door", label: "Door", heightMm: 36 * IN, note: "3 ft" },
];
export const LIMITS: [number, number] = [2 * IN, 72 * IN];
export const MARGIN_MM = 8;
const OVERLAP_MM = 5;
const GAP_MM = 6;
/** Room kept at the bottom of a grid sheet for the 1 in check square. */
export const KEY_MM = 36;

export function formatLength(mm: number, unit: Unit): string {
  if (unit === "cm") return `${Math.round(mm / 10)} cm`;
  if (mm >= 24 * IN && Math.abs(mm / (12 * IN) - Math.round(mm / (12 * IN))) < 0.01) return `${Math.round(mm / (12 * IN))} ft`;
  const halves = Math.round(mm / (IN / 2));
  return halves % 2 ? `${(halves - 1) / 2} 1/2 in` : `${halves / 2} in`;
}

export const scaled = (poly: Point[], heightMm: number, dx = 0, dy = 0): Point[] => poly.map(([x, y]) => [dx + x * heightMm, dy + y * heightMm]);

export interface ManLayout {
  variant: ManVariant;
  kind: "grid" | "tiles";
  heightMm: number;
  widthMm: number;
  /** Grid: one sheet with copies at these top-left offsets. */
  orientation: PageOrientation;
  paper: { widthMm: number; heightMm: number };
  copies: Point[];
  /** Tiles: the sheets that carry part of the figure. */
  plan?: TilePlan;
  tiles: TileRegion[];
}

/** As many copies as fit on one sheet, or the figure split across sheets when it is too big for one. */
export function manLayout(heightMm: number, paperSize: PaperSize, variant: ManVariant = "boy"): ManLayout {
  const fig = figureFor(variant);
  const widthMm = heightMm * fig.aspect;
  let best: ManLayout | null = null;
  for (const orientation of ["portrait", "landscape"] as PageOrientation[]) {
    const paper = getPaperDimensions(paperSize, orientation);
    const w = paper.widthMm - 2 * MARGIN_MM;
    const h = paper.heightMm - 2 * MARGIN_MM - KEY_MM;
    const cols = Math.floor((w + GAP_MM) / (widthMm + GAP_MM));
    const rows = Math.floor((h + GAP_MM) / (heightMm + GAP_MM));
    if (cols < 1 || rows < 1) continue;
    const usedW = cols * widthMm + (cols - 1) * GAP_MM;
    const x0 = MARGIN_MM + (w - usedW) / 2;
    const copies: Point[] = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) copies.push([x0 + c * (widthMm + GAP_MM), MARGIN_MM + r * (heightMm + GAP_MM)]);
    if (!best || copies.length > best.copies.length)
      best = { variant, kind: "grid", heightMm, widthMm, orientation, paper: { widthMm: paper.widthMm, heightMm: paper.heightMm }, copies, tiles: [] };
  }
  if (best) return best;
  const outline = scaled(fig.outline, heightMm);
  let tiled: ManLayout | null = null;
  for (const orientation of ["portrait", "landscape"] as PageOrientation[]) {
    const plan = calculateTilePlan({ targetWidthMm: widthMm, targetHeightMm: heightMm, paperSize, orientation, marginMm: MARGIN_MM, overlapMm: OVERLAP_MM });
    const tiles = plan.tiles.filter((t) => polygonTouchesRect(outline, t.xMm, t.yMm, t.xMm + t.widthMm, t.yMm + t.heightMm));
    if (!tiled || tiles.length < tiled.tiles.length)
      tiled = { variant, kind: "tiles", heightMm, widthMm, orientation, paper: { widthMm: plan.paper.widthMm, heightMm: plan.paper.heightMm }, copies: [], plan, tiles };
  }
  return tiled!;
}

export function sizeProblem(heightMm: number, unit: Unit): string | null {
  const [min, max] = LIMITS;
  if (!Number.isFinite(heightMm) || heightMm < min - 0.5 || heightMm > max + 0.5)
    return `The height must be between ${formatLength(min, unit)} and ${formatLength(max, unit)}.`;
  return null;
}

export function pathData(poly: Point[]): string {
  return `${poly.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ")} Z`;
}
