import { createAvatar } from "@dicebear/core";
import * as avataaars from "@dicebear/avataaars";

export type AvatarBgPreset = {
  id: string;
  label: string;
  containerClass: string;
  swatchClass: string;
  tone: "dark" | "light";
};

export const AVATAR_BG_PRESETS: AvatarBgPreset[] = [
  {
    id: "navy",
    label: "SAMB Navy",
    containerClass: "bg-[#031c43] text-white",
    swatchClass: "bg-[#031c43]",
    tone: "dark",
  },
  {
    id: "cobalt",
    label: "Royal Blue",
    containerClass: "bg-blue-700 text-white",
    swatchClass: "bg-blue-700",
    tone: "dark",
  },
  {
    id: "emerald",
    label: "Fresh Mint",
    containerClass: "bg-emerald-700 text-white",
    swatchClass: "bg-emerald-700",
    tone: "dark",
  },
  {
    id: "amber",
    label: "Warm Gold",
    containerClass: "bg-amber-600 text-white",
    swatchClass: "bg-amber-600",
    tone: "dark",
  },
  {
    id: "rose",
    label: "Coral Rose",
    containerClass: "bg-rose-600 text-white",
    swatchClass: "bg-rose-600",
    tone: "dark",
  },
  {
    id: "violet",
    label: "Royal Violet",
    containerClass: "bg-violet-700 text-white",
    swatchClass: "bg-violet-700",
    tone: "dark",
  },
  {
    id: "sky-soft",
    label: "Sky Pastel",
    containerClass: "bg-sky-100 text-sky-950 ring-1 ring-inset ring-sky-200",
    swatchClass: "bg-sky-100 border border-sky-300",
    tone: "light",
  },
  {
    id: "mint-soft",
    label: "Sage Pastel",
    containerClass:
      "bg-emerald-100 text-emerald-950 ring-1 ring-inset ring-emerald-200",
    swatchClass: "bg-emerald-100 border border-emerald-300",
    tone: "light",
  },
  {
    id: "amber-soft",
    label: "Cream Sun",
    containerClass: "bg-amber-100 text-amber-950 ring-1 ring-inset ring-amber-200",
    swatchClass: "bg-amber-100 border border-amber-300",
    tone: "light",
  },
  {
    id: "lavender-soft",
    label: "Lavender",
    containerClass:
      "bg-violet-100 text-violet-950 ring-1 ring-inset ring-violet-200",
    swatchClass: "bg-violet-100 border border-violet-300",
    tone: "light",
  },
];

export type BitmojiOption<T extends string = string> = {
  id: T;
  label: string;
  swatch?: string;
};

export const BITMOJI_SKIN_COLORS = [
  { id: "614335", label: "Deep Espresso", swatch: "#614335" },
  { id: "ae5d29", label: "Rich Mahogany", swatch: "#ae5d29" },
  { id: "d08b5b", label: "Warm Chestnut", swatch: "#d08b5b" },
  { id: "edb98a", label: "Golden Tan", swatch: "#edb98a" },
  { id: "ffdbb4", label: "Light Peach", swatch: "#ffdbb4" },
  { id: "fd9841", label: "Warm Amber", swatch: "#fd9841" },
  { id: "f8d25c", label: "Sunlit Gold", swatch: "#f8d25c" },
] as const;

export const BITMOJI_TOP_STYLES = [
  { id: "shortCurly", label: "Short Curls" },
  { id: "shortFlat", label: "Neat Taper" },
  { id: "shortRound", label: "Buzz Crop" },
  { id: "shortWaved", label: "Wavy Crop" },
  { id: "theCaesar", label: "Caesar Fade" },
  { id: "theCaesarAndSidePart", label: "Parted Fade" },
  { id: "fro", label: "Natural Fro" },
  { id: "froBand", label: "Fro & Band" },
  { id: "dreads", label: "Full Locs" },
  { id: "dreads01", label: "Short Locs" },
  { id: "dreads02", label: "High-Top Locs" },
  { id: "shavedSides", label: "Undercut" },
  { id: "curly", label: "Bouncy Curls" },
  { id: "curvy", label: "Soft Waves" },
  { id: "bob", label: "Sleek Bob" },
  { id: "bun", label: "Top Bun" },
  { id: "longButNotTooLong", label: "Shoulder Flow" },
  { id: "straight01", label: "Straight Sleek" },
  { id: "straight02", label: "Layered Straight" },
  { id: "bigHair", label: "Voluminous" },
  { id: "hijab", label: "Hijab" },
  { id: "turban", label: "Headwrap" },
  { id: "hat", label: "Classic Hat" },
  { id: "winterHat1", label: "Beanie" },
  { id: "winterHat02", label: "Knit Cap" },
] as const;

const HEADWEAR_TOPS = new Set<string>([
  "hijab",
  "turban",
  "hat",
  "winterHat1",
  "winterHat02",
  "winterHat03",
  "winterHat04",
]);

export const BITMOJI_HAIR_COLORS = [
  { id: "2c1b18", label: "Jet Black", swatch: "#2c1b18" },
  { id: "4a312c", label: "Dark Roast", swatch: "#4a312c" },
  { id: "724133", label: "Chestnut", swatch: "#724133" },
  { id: "a55728", label: "Auburn", swatch: "#a55728" },
  { id: "b58143", label: "Honey Brown", swatch: "#b58143" },
  { id: "d6b370", label: "Golden Blonde", swatch: "#d6b370" },
  { id: "c93305", label: "Copper Red", swatch: "#c93305" },
  { id: "e8e1e1", label: "Silver Frost", swatch: "#e8e1e1" },
  { id: "f59797", label: "Rose Tint", swatch: "#f59797" },
  { id: "25557c", label: "SAMB Navy", swatch: "#25557c" },
  { id: "5199e4", label: "Sky Blue", swatch: "#5199e4" },
  { id: "ff5c5c", label: "Coral Red", swatch: "#ff5c5c" },
] as const;

const NATURAL_FACIAL_HAIR_COLORS = new Set([
  "2c1b18",
  "4a312c",
  "724133",
  "a55728",
  "b58143",
  "d6b370",
  "c93305",
  "e8e1e1",
  "f59797",
  "ecdcbf",
]);

export const BITMOJI_EYES = [
  { id: "happy", label: "Happy" },
  { id: "default", label: "Chill" },
  { id: "wink", label: "Wink" },
  { id: "winkWacky", label: "Playful Wink" },
  { id: "hearts", label: "Heart Eyes" },
  { id: "surprised", label: "Wide-Eyed" },
  { id: "squint", label: "Focused" },
  { id: "side", label: "Side Glance" },
  { id: "closed", label: "Peaceful" },
] as const;

export const BITMOJI_EYEBROWS = [
  { id: "defaultNatural", label: "Natural" },
  { id: "raisedExcitedNatural", label: "Raised" },
  { id: "flatNatural", label: "Relaxed" },
  { id: "upDownNatural", label: "Quizzical" },
  { id: "angryNatural", label: "Fierce" },
  { id: "sadConcernedNatural", label: "Soft" },
] as const;

export const BITMOJI_MOUTHS = [
  { id: "smile", label: "Big Smile" },
  { id: "twinkle", label: "Warm Grin" },
  { id: "default", label: "Soft Smile" },
  { id: "tongue", label: "Cheeky" },
  { id: "eating", label: "Smirk" },
  { id: "screamOpen", label: "Excited" },
  { id: "serious", label: "Cool" },
  { id: "grimace", label: "Whoa" },
] as const;

export const BITMOJI_ACCESSORIES = [
  { id: "none", label: "No Glasses" },
  { id: "sunglasses", label: "Shades" },
  { id: "wayfarers", label: "Wayfarers" },
  { id: "round", label: "Round" },
  { id: "prescription01", label: "Classic" },
  { id: "prescription02", label: "Bold Frame" },
  { id: "kurt", label: "Retro" },
] as const;

export const BITMOJI_FACIAL_HAIR = [
  { id: "none", label: "Clean" },
  { id: "beardLight", label: "Light Beard" },
  { id: "beardMedium", label: "Medium Beard" },
  { id: "beardMajestic", label: "Full Beard" },
  { id: "moustacheFancy", label: "Dapper Stache" },
  { id: "moustacheMagnum", label: "Classic Stache" },
] as const;

export const BITMOJI_CLOTHING = [
  { id: "hoodie", label: "Hoodie" },
  { id: "blazerAndShirt", label: "Blazer" },
  { id: "blazerAndSweater", label: "Blazer Knit" },
  { id: "collarAndSweater", label: "Polo Knit" },
  { id: "shirtCrewNeck", label: "Crew Tee" },
  { id: "shirtVNeck", label: "V-Neck" },
  { id: "shirtScoopNeck", label: "Scoop Tee" },
  { id: "overall", label: "Overalls" },
  { id: "graphicShirt", label: "Graphic Tee" },
] as const;

export const BITMOJI_CLOTHES_COLORS = [
  { id: "25557c", label: "SAMB Navy", swatch: "#25557c" },
  { id: "262e33", label: "Charcoal", swatch: "#262e33" },
  { id: "5199e4", label: "Cobalt", swatch: "#5199e4" },
  { id: "65c9ff", label: "Sky", swatch: "#65c9ff" },
  { id: "ffffff", label: "Crisp White", swatch: "#ffffff" },
  { id: "a7ffc4", label: "Mint", swatch: "#a7ffc4" },
  { id: "ffffb1", label: "Butter", swatch: "#ffffb1" },
  { id: "ff5c5c", label: "Coral", swatch: "#ff5c5c" },
  { id: "ff488e", label: "Berry", swatch: "#ff488e" },
  { id: "929598", label: "Slate", swatch: "#929598" },
] as const;

export type BitmojiSkinColor = (typeof BITMOJI_SKIN_COLORS)[number]["id"];
export type BitmojiTopStyle = (typeof BITMOJI_TOP_STYLES)[number]["id"];
export type BitmojiHairColor = (typeof BITMOJI_HAIR_COLORS)[number]["id"];
export type BitmojiEyes = (typeof BITMOJI_EYES)[number]["id"];
export type BitmojiEyebrows = (typeof BITMOJI_EYEBROWS)[number]["id"];
export type BitmojiMouth = (typeof BITMOJI_MOUTHS)[number]["id"];
export type BitmojiAccessories = (typeof BITMOJI_ACCESSORIES)[number]["id"];
export type BitmojiFacialHair = (typeof BITMOJI_FACIAL_HAIR)[number]["id"];
export type BitmojiClothing = (typeof BITMOJI_CLOTHING)[number]["id"];
export type BitmojiClothesColor = (typeof BITMOJI_CLOTHES_COLORS)[number]["id"];

export type BitmojiConfig = {
  skinColor: BitmojiSkinColor;
  top: BitmojiTopStyle;
  hairColor: BitmojiHairColor;
  eyes: BitmojiEyes;
  eyebrows: BitmojiEyebrows;
  mouth: BitmojiMouth;
  accessories: BitmojiAccessories;
  facialHair: BitmojiFacialHair;
  clothing: BitmojiClothing;
  clothesColor: BitmojiClothesColor;
};

export const DEFAULT_BITMOJI_CONFIG: BitmojiConfig = {
  skinColor: "ae5d29",
  top: "shortCurly",
  hairColor: "2c1b18",
  eyes: "happy",
  eyebrows: "defaultNatural",
  mouth: "smile",
  accessories: "none",
  facialHair: "none",
  clothing: "hoodie",
  clothesColor: "25557c",
};

export type BitmojiPreset = {
  id: string;
  label: string;
  bg: string;
  config: BitmojiConfig;
};

export const BITMOJI_PRESETS: BitmojiPreset[] = [
  {
    id: "sunny-smile",
    label: "Sunny Smile",
    bg: "cobalt",
    config: {
      skinColor: "ae5d29",
      top: "shortCurly",
      hairColor: "2c1b18",
      eyes: "happy",
      eyebrows: "raisedExcitedNatural",
      mouth: "smile",
      accessories: "none",
      facialHair: "none",
      clothing: "hoodie",
      clothesColor: "ffffff",
    },
  },
  {
    id: "curly-joy",
    label: "Curly Joy",
    bg: "amber",
    config: {
      skinColor: "d08b5b",
      top: "fro",
      hairColor: "2c1b18",
      eyes: "happy",
      eyebrows: "defaultNatural",
      mouth: "twinkle",
      accessories: "round",
      facialHair: "none",
      clothing: "collarAndSweater",
      clothesColor: "5199e4",
    },
  },
  {
    id: "cool-shades",
    label: "Cool Shades",
    bg: "navy",
    config: {
      skinColor: "614335",
      top: "theCaesarAndSidePart",
      hairColor: "2c1b18",
      eyes: "default",
      eyebrows: "flatNatural",
      mouth: "smile",
      accessories: "sunglasses",
      facialHair: "beardLight",
      clothing: "blazerAndShirt",
      clothesColor: "262e33",
    },
  },
  {
    id: "hijab-grace",
    label: "Hijab Grace",
    bg: "emerald",
    config: {
      skinColor: "d08b5b",
      top: "hijab",
      hairColor: "25557c",
      eyes: "happy",
      eyebrows: "defaultNatural",
      mouth: "smile",
      accessories: "none",
      facialHair: "none",
      clothing: "blazerAndSweater",
      clothesColor: "ffffff",
    },
  },
  {
    id: "crown-locs",
    label: "Crown Locs",
    bg: "violet",
    config: {
      skinColor: "614335",
      top: "dreads01",
      hairColor: "2c1b18",
      eyes: "wink",
      eyebrows: "raisedExcitedNatural",
      mouth: "twinkle",
      accessories: "wayfarers",
      facialHair: "beardMedium",
      clothing: "hoodie",
      clothesColor: "65c9ff",
    },
  },
  {
    id: "starry-vibe",
    label: "Starry Vibe",
    bg: "rose",
    config: {
      skinColor: "edb98a",
      top: "longButNotTooLong",
      hairColor: "4a312c",
      eyes: "hearts",
      eyebrows: "raisedExcitedNatural",
      mouth: "smile",
      accessories: "none",
      facialHair: "none",
      clothing: "shirtScoopNeck",
      clothesColor: "ff488e",
    },
  },
  {
    id: "fresh-fade",
    label: "Fresh Fade",
    bg: "sky-soft",
    config: {
      skinColor: "ae5d29",
      top: "shortFlat",
      hairColor: "2c1b18",
      eyes: "wink",
      eyebrows: "upDownNatural",
      mouth: "smile",
      accessories: "none",
      facialHair: "beardLight",
      clothing: "shirtCrewNeck",
      clothesColor: "25557c",
    },
  },
  {
    id: "sleek-bob",
    label: "Sleek Bob",
    bg: "lavender-soft",
    config: {
      skinColor: "ffdbb4",
      top: "bob",
      hairColor: "a55728",
      eyes: "happy",
      eyebrows: "defaultNatural",
      mouth: "twinkle",
      accessories: "prescription02",
      facialHair: "none",
      clothing: "collarAndSweater",
      clothesColor: "262e33",
    },
  },
  {
    id: "beanie-chill",
    label: "Beanie Chill",
    bg: "mint-soft",
    config: {
      skinColor: "edb98a",
      top: "winterHat1",
      hairColor: "ff5c5c",
      eyes: "winkWacky",
      eyebrows: "raisedExcitedNatural",
      mouth: "tongue",
      accessories: "none",
      facialHair: "none",
      clothing: "hoodie",
      clothesColor: "262e33",
    },
  },
  {
    id: "boss-blazer",
    label: "Boss Blazer",
    bg: "amber-soft",
    config: {
      skinColor: "ae5d29",
      top: "bun",
      hairColor: "2c1b18",
      eyes: "default",
      eyebrows: "defaultNatural",
      mouth: "smile",
      accessories: "prescription01",
      facialHair: "none",
      clothing: "blazerAndShirt",
      clothesColor: "25557c",
    },
  },
  {
    id: "headwrap-glow",
    label: "Wrap Glow",
    bg: "amber",
    config: {
      skinColor: "614335",
      top: "turban",
      hairColor: "ff5c5c",
      eyes: "happy",
      eyebrows: "raisedExcitedNatural",
      mouth: "smile",
      accessories: "none",
      facialHair: "none",
      clothing: "shirtVNeck",
      clothesColor: "ffffb1",
    },
  },
  {
    id: "curly-chill",
    label: "Wavy Chill",
    bg: "cobalt",
    config: {
      skinColor: "d08b5b",
      top: "curly",
      hairColor: "724133",
      eyes: "default",
      eyebrows: "flatNatural",
      mouth: "twinkle",
      accessories: "kurt",
      facialHair: "none",
      clothing: "overall",
      clothesColor: "a7ffc4",
    },
  },
];

const SKIN_SET = new Set<string>(BITMOJI_SKIN_COLORS.map((o) => o.id));
const TOP_SET = new Set<string>(BITMOJI_TOP_STYLES.map((o) => o.id));
const HAIR_COLOR_SET = new Set<string>(BITMOJI_HAIR_COLORS.map((o) => o.id));
const EYES_SET = new Set<string>(BITMOJI_EYES.map((o) => o.id));
const EYEBROWS_SET = new Set<string>(BITMOJI_EYEBROWS.map((o) => o.id));
const MOUTH_SET = new Set<string>(BITMOJI_MOUTHS.map((o) => o.id));
const ACCESSORIES_SET = new Set<string>(BITMOJI_ACCESSORIES.map((o) => o.id));
const FACIAL_HAIR_SET = new Set<string>(BITMOJI_FACIAL_HAIR.map((o) => o.id));
const CLOTHING_SET = new Set<string>(BITMOJI_CLOTHING.map((o) => o.id));
const CLOTHES_COLOR_SET = new Set<string>(
  BITMOJI_CLOTHES_COLORS.map((o) => o.id)
);

const BITMOJI_PREFIX = "bitmoji:";

export function serializeBitmojiConfig(config: BitmojiConfig): string {
  const params = new URLSearchParams({
    s: config.skinColor,
    t: config.top,
    hc: config.hairColor,
    e: config.eyes,
    eb: config.eyebrows,
    m: config.mouth,
    a: config.accessories,
    f: config.facialHair,
    c: config.clothing,
    cc: config.clothesColor,
  });
  return `${BITMOJI_PREFIX}${params.toString()}`;
}

export function isBitmojiValue(value?: string | null): boolean {
  return Boolean(value && value.startsWith(BITMOJI_PREFIX));
}

export function parseBitmojiConfig(
  value?: string | null
): BitmojiConfig | null {
  if (!value || !value.startsWith(BITMOJI_PREFIX)) {
    return null;
  }

  const raw = value.slice(BITMOJI_PREFIX.length);
  if (!raw || raw.length > 300) return null;

  const params = new URLSearchParams(raw);
  const skinColor = params.get("s") ?? "";
  const top = params.get("t") ?? "";
  const hairColor = params.get("hc") ?? "";
  const eyes = params.get("e") ?? "";
  const eyebrows = params.get("eb") ?? "";
  const mouth = params.get("m") ?? "";
  const accessories = params.get("a") ?? "";
  const facialHair = params.get("f") ?? "";
  const clothing = params.get("c") ?? "";
  const clothesColor = params.get("cc") ?? "";

  if (
    !SKIN_SET.has(skinColor) ||
    !TOP_SET.has(top) ||
    !HAIR_COLOR_SET.has(hairColor) ||
    !EYES_SET.has(eyes) ||
    !EYEBROWS_SET.has(eyebrows) ||
    !MOUTH_SET.has(mouth) ||
    !ACCESSORIES_SET.has(accessories) ||
    !FACIAL_HAIR_SET.has(facialHair) ||
    !CLOTHING_SET.has(clothing) ||
    !CLOTHES_COLOR_SET.has(clothesColor)
  ) {
    return null;
  }

  return {
    skinColor: skinColor as BitmojiSkinColor,
    top: top as BitmojiTopStyle,
    hairColor: hairColor as BitmojiHairColor,
    eyes: eyes as BitmojiEyes,
    eyebrows: eyebrows as BitmojiEyebrows,
    mouth: mouth as BitmojiMouth,
    accessories: accessories as BitmojiAccessories,
    facialHair: facialHair as BitmojiFacialHair,
    clothing: clothing as BitmojiClothing,
    clothesColor: clothesColor as BitmojiClothesColor,
  };
}

export function isValidBitmojiValue(value: string): boolean {
  return Boolean(parseBitmojiConfig(value));
}

export function isValidAvatarEmoji(value: string): boolean {
  return isValidBitmojiValue(value);
}

export function createBitmojiDataUri(
  configOrString: BitmojiConfig | string,
  options?: { size?: number }
): string {
  const config =
    typeof configOrString === "string"
      ? parseBitmojiConfig(configOrString) ?? DEFAULT_BITMOJI_CONFIG
      : configOrString;

  const facialColor = NATURAL_FACIAL_HAIR_COLORS.has(config.hairColor)
    ? config.hairColor
    : "2c1b18";

  const avatar = createAvatar(avataaars, {
    seed: "samb-bitmoji",
    size: options?.size,
    scale: 108,
    translateY: 4,
    backgroundColor: ["transparent"],
    skinColor: [config.skinColor],
    top: [config.top],
    topProbability: 100,
    hairColor: [config.hairColor],
    hatColor: [config.hairColor],
    eyes: [config.eyes],
    eyebrows: [config.eyebrows],
    mouth: [config.mouth],
    accessories:
      config.accessories === "none" ? undefined : [config.accessories],
    accessoriesProbability: config.accessories === "none" ? 0 : 100,
    facialHair:
      config.facialHair === "none" ? undefined : [config.facialHair],
    facialHairColor: [facialColor],
    facialHairProbability: config.facialHair === "none" ? 0 : 100,
    clothing: [config.clothing],
    clothesColor: [config.clothesColor],
    nose: ["default"],
    style: ["default"],
  });

  return avatar.toDataUri();
}

export function isHeadwearTop(top: BitmojiTopStyle): boolean {
  return HEADWEAR_TOPS.has(top);
}

function pickRandom<T>(items: readonly { id: T }[]): T {
  return items[Math.floor(Math.random() * items.length)].id;
}

export function randomizeBitmojiConfig(): BitmojiConfig {
  const withGlasses = Math.random() < 0.35;
  const withBeard = Math.random() < 0.25;

  return {
    skinColor: pickRandom(BITMOJI_SKIN_COLORS),
    top: pickRandom(BITMOJI_TOP_STYLES),
    hairColor: pickRandom(BITMOJI_HAIR_COLORS),
    eyes: pickRandom(BITMOJI_EYES),
    eyebrows: pickRandom(BITMOJI_EYEBROWS),
    mouth: pickRandom(BITMOJI_MOUTHS),
    accessories: withGlasses
      ? pickRandom(BITMOJI_ACCESSORIES.filter((a) => a.id !== "none"))
      : "none",
    facialHair: withBeard
      ? pickRandom(BITMOJI_FACIAL_HAIR.filter((f) => f.id !== "none"))
      : "none",
    clothing: pickRandom(BITMOJI_CLOTHING),
    clothesColor: pickRandom(BITMOJI_CLOTHES_COLORS),
  };
}

const BG_MAP = new Map(AVATAR_BG_PRESETS.map((preset) => [preset.id, preset]));

export function isValidAvatarBg(value: string): boolean {
  return BG_MAP.has(value);
}

export function getAvatarBgPreset(id?: string | null): AvatarBgPreset {
  if (id && BG_MAP.has(id)) {
    return BG_MAP.get(id)!;
  }
  return AVATAR_BG_PRESETS[0];
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
