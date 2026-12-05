import { useSyncExternalStore } from "react";

type Engine = { createAvatar: typeof import("@dicebear/core").createAvatar; style: typeof import("@dicebear/notionists") };
let engine: Engine | null = null;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

/** The avatar renderer is ~400 KB, so it loads after first paint; avatars show initials until then. */
function load() {
  if (!loading) {
    loading = Promise.all([import("@dicebear/core"), import("@dicebear/notionists")]).then(([core, style]) => {
      engine = { createAvatar: core.createAvatar, style };
      listeners.forEach((l) => l());
    });
  }
  return loading;
}

export function useAvatarEngineReady() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      void load();
      return () => listeners.delete(cb);
    },
    () => engine !== null,
    () => false,
  );
}

/**
 * Illustrated placeholder portraits (DiceBear "Notionists", CC0), generated locally
 * so the prototype never loads people's photos from a third-party host.
 */
const FEMALE = new Set([
  "نگار", "سارا", "مینا", "لیلا", "الناز", "هدی", "نرگس", "سودابه", "پریا", "الهام", "بهاره", "یاسمن", "معصومه", "مریم", "زهرا", "فاطمه", "نازنین", "شیما", "ترانه", "آیدا",
]);
const FEMALE_HAIR = ["variant02", "variant04", "variant10", "variant23", "variant28", "variant36", "variant37", "variant39", "variant41", "variant43", "variant47", "variant62", "variant63"];
const MALE_HAIR = ["variant05", "variant06", "variant07", "variant12", "variant13", "variant15", "variant16", "variant21", "variant24", "variant25", "variant27", "variant34", "variant35", "variant44", "variant49", "variant54", "variant55", "variant56"];
const BACKGROUNDS = ["dbe4ff", "d3f4ea", "ffe3d1", "e8e0ff", "ffdcec", "d6f0f7", "fdefc7", "e3e8ef"];

const cache = new Map<string, string>();

function hash(s: string) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return h >>> 0;
}

export function isFemaleName(name: string) {
  return FEMALE.has(name.trim().split(/\s+/)[0]);
}

export function avatarUri(name: string): string | undefined {
  const hit = cache.get(name);
  if (hit) return hit;
  if (!engine) return undefined;
  const h = hash(name);
  const female = isFemaleName(name);
  const hair = female ? FEMALE_HAIR[h % FEMALE_HAIR.length] : MALE_HAIR[h % MALE_HAIR.length];
  const uri = engine.createAvatar(engine.style, {
    seed: name,
    hair: [hair] as never,
    beardProbability: female ? 0 : 35,
    gestureProbability: 0,
    bodyIconProbability: 0,
    glassesProbability: 18,
    backgroundColor: [BACKGROUNDS[h % BACKGROUNDS.length]],
    scale: 110,
    translateY: 4,
  }).toDataUri();
  cache.set(name, uri);
  return uri;
}
