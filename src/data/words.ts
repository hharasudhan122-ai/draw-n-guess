export const WORD_CATEGORIES: Record<string, string[]> = {
  animals: [
    'cat', 'dog', 'elephant', 'giraffe', 'penguin', 'dolphin', 'lion', 'monkey',
    'rabbit', 'snake', 'turtle', 'whale', 'zebra', 'bear', 'kangaroo', 'parrot',
    'shark', 'octopus', 'butterfly', 'crab', 'frog', 'wolf', 'deer', 'fox',
  ],
  objects: [
    'umbrella', 'bicycle', 'guitar', 'telescope', 'backpack', 'clock', 'hammer',
    'camera', 'keyboard', 'lamp', 'scissors', 'trophy', 'umbrella', 'candle',
    'mailbox', 'magnifying glass', 'compass', 'stapler', 'hourglass', 'key',
    'lock', 'flashlight', 'thermometer', 'wallet', 'bucket',
  ],
  food: [
    'pizza', 'hamburger', 'sushi', 'taco', 'ice cream', 'donut', 'cake',
    'sandwich', 'hot dog', 'croissant', 'watermelon', 'strawberry', 'broccoli',
    'carrot', 'pineapple', 'grapes', 'cupcake', 'popcorn', 'waffles', 'banana',
    'avocado', 'lemon', 'mushroom', 'spaghetti', 'cookie',
  ],
  places: [
    'beach', 'castle', 'volcano', 'lighthouse', 'igloo', 'pyramid', 'cave',
    'library', 'hospital', 'airport', 'stadium', 'farm', 'island', 'waterfall',
    'desert', 'jungle', 'spaceship', 'submarine', 'windmill', 'bridge',
  ],
  actions: [
    'swimming', 'dancing', 'sleeping', 'climbing', 'fishing', 'reading', 'cooking',
    'painting', 'running', 'flying', 'jumping', 'digging', 'surfing', 'singing',
    'skipping', 'bowling', 'skateboarding', 'gardening', 'typing', 'hugging',
  ],
};

export function getThreeWords(): string[] {
  const allWords = Object.values(WORD_CATEGORIES).flat();
  const shuffled = [...allWords].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 3);
}

export function makeHint(word: string): string {
  return word
    .split('')
    .map((c) => (c === ' ' ? ' ' : '_'))
    .join(' ');
}

/**
 * Returns a stable reveal order for a word's letters based on the word itself.
 * Same word always reveals in the same order (seeded shuffle).
 */
export function getRevealOrder(word: string): number[] {
  const letters = word.split('').reduce<number[]>((acc, c, i) => {
    if (c !== ' ') acc.push(i);
    return acc;
  }, []);
  // Seeded shuffle using word characters as seed
  const seed = word.split('').reduce((s, c) => s + c.charCodeAt(0), 0);
  let s = seed;
  return letters.sort(() => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s & 1) ? 1 : -1;
  });
}

/**
 * For words with >3 letters, reveal up to ~half the letters across 3 hint steps.
 * Words with ≤3 letters get no hints (too easy to give away).
 * elapsed/total is 0→1 over the draw time.
 */
export function revealHintProgress(word: string, hintStep: 0 | 1 | 2 | 3): string {
  const letters = word.replace(/ /g, '');
  if (letters.length <= 3 || hintStep === 0) return makeHint(word);

  // How many letters to reveal per step: spread across 3 steps, max 50% total
  const maxReveal = Math.floor(letters.length * 0.5);
  const perStep = Math.max(1, Math.floor(maxReveal / 3));
  const revealCount = Math.min(hintStep * perStep, maxReveal);

  const order = getRevealOrder(word);
  const revealed = new Set(order.slice(0, revealCount));

  return word
    .split('')
    .map((c, i) => {
      if (c === ' ') return ' ';
      return revealed.has(i) ? c : '_';
    })
    .join(' ');
}

/** Returns which hint step (0-3) we're on given elapsed time */
export function getHintStep(elapsedMs: number, totalMs: number): 0 | 1 | 2 | 3 {
  const ratio = elapsedMs / totalMs;
  if (ratio < 0.33) return 0;
  if (ratio < 0.55) return 1;
  if (ratio < 0.77) return 2;
  return 3;
}
