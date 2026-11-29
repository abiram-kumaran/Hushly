// numberParser — words and digits (Tamil, Hindi, English) → integer paise.
// Pure, no network. 1 rupee = 100 paise, so all outputs are rupees*100.

const TAMIL_NUMBERS: Record<string, number> = {
  onnu: 1, rendu: 2, moonu: 3, naalu: 4, anju: 5, aaru: 6, ezhu: 7,
  ettu: 8, onbadhu: 9, patthu: 10, irupathu: 20, muppathu: 30,
  naarpathu: 40, aimpathu: 50, aarpathu: 60, elupathu: 70,
  embathu: 80, thombathu: 90, nooru: 100, "naalu nooru": 400,
  aayiram: 1000, "rendu aayiram": 2000, "paththu aayiram": 10000,
  laksham: 100000, "paththu laksham": 1000000,
};

const HINDI_NUMBERS: Record<string, number> = {
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, chah: 6, saat: 7,
  aath: 8, nau: 9, das: 10, bees: 20, tees: 30, chalees: 40, pachaas: 50,
  saath: 60, sattar: 70, assi: 80, nabbe: 90, sau: 100, hazaar: 1000,
  hajar: 1000, lakh: 100000, "do hazaar": 2000, "paanch sau": 500,
  "sau pachaas": 150,
};

const ENGLISH_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14,
  fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90, hundred: 100, thousand: 1000, lakh: 100000,
  "five hundred": 500, "twelve hundred": 1200,
};
const ALL_WORD_MAPS = [
  { map: ENGLISH_NUMBERS, weight: 1 },
  { map: HINDI_NUMBERS, weight: 2 },
  { map: TAMIL_NUMBERS, weight: 3 },
];

const RUPEE_MARKERS = /(rupees?|rupaye|baaki|₹|rs\.?)/i;

const TAMIL_MULTIPLIERS: Record<string, number> = {
  onnu: 1, rendu: 2, moonu: 3, naalu: 4, anju: 5, aaru: 6, ezhu: 7,
  ettu: 8, onbadhu: 9, patthu: 10,
};

const UNITS: { pattern: RegExp; value: number }[] = [
  { pattern: /\b(sau|hundred)\b/i, value: 100 },
  { pattern: /\b(hazaar|hajar|thousand|aayiram)\b/i, value: 1000 },
  { pattern: /\b(laksham|lakh|lac)\b/i, value: 100000 },
];

const MULTIPLIER_WORDS: Record<string, number> = {
  ...TAMIL_MULTIPLIERS,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chah: 6,
  saat: 7, aath: 8, nau: 9, das: 10,
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80,
  ninety: 90,
};

/** Extract the first monetary amount from text, in paise. */
export function parseAmountPaise(text: string): number | null {
  if (!text) return null;
  const cleaned = text.replace(/,/g, " ");
  const lower = cleaned.toLowerCase();

  // 1. Digits — with correction support: take the LAST number.
  //    Remove commas that are digit separators first (1,200 → 1200), but keep
  //    "no no" etc. from disrupting the stream. We strip commas only between digits.
  const noCommas = text.replace(/(\d),(\d)/g, "$1$2");
  const digitMatches = [...noCommas.matchAll(/(?:₹|rs\.?\s*)?(\d{2,7})/gi)];
  if (digitMatches.length > 0) {
    const amount = parseInt(digitMatches[digitMatches.length - 1][1], 10);
    if (amount >= 1 && amount <= 10000000) return amount * 100;
  }

  // 2. Multiplier + unit combos, explicit for clarity
  const combos: Array<[RegExp, number]> = [
    [/\bpaanch\s+(hazaar|hajar)\b/i, 5000],
    [/\bpanch\s+(hazaar|hajar)\b/i, 5000],
    [/\b(five|paanch|panch)\s+(thousand|hazaar|hajar)\b/i, 5000],
    [/\bdo\s+(hazaar|hajar)\b/i, 2000],
    [/\bteen\s+(hazaar|hajar)\b/i, 3000],
    [/\bpaanch\s+sau\b/i, 500],
    [/\bdo\s+sau\b/i, 200],
    [/\bteen\s+sau\b/i, 300],
    [/\bpaththu\s+aayiram\b/i, 10000],
    [/\b(two|three)\s+thousand\b/i, 2000],
    [/\b(eight|aath|etthu)\s+hundred\b/i, 800],
    [/\b(nine|nau)\s+hundred\b/i, 900],
    [/\b(six|chah)\s+hundred\b/i, 600],
    [/\b(seven|saat)\s+hundred\b/i, 700],
    [/\btwelve\s+hundred\b/i, 1200],
  ];
  for (const [pattern, rupees] of combos) {
    if (pattern.test(lower)) return rupees * 100;
  }
  // 2b. Composed phrases already in the maps ("five hundred", "paanch sau")
  const phrases = [
    ...Object.keys(TAMIL_NUMBERS),
    ...Object.keys(HINDI_NUMBERS),
    ...Object.keys(ENGLISH_NUMBERS),
  ]
    .filter((k) => k.includes(" "))
    .sort((a, b) => b.length - a.length);
  for (const phrase of phrases) {
    if (lower.includes(phrase)) {
      const map = ALL_WORD_MAPS.find((m) => m.map[phrase] !== undefined);
      if (map) return map.map[phrase] * 100;
    }
  }

  // 3. Single word numbers
  for (const { map } of ALL_WORD_MAPS) {
    for (const [word, value] of Object.entries(map)) {
      if (!word.includes(" ") && new RegExp(`\\b${word}\\b`, "i").test(lower)) {
        return value * 100;
      }
    }
  }
  return null;
}

/** Convert paise to a formatted ₹ string with Indian digit grouping. */
export function formatPaise(paise: number): string {
  const rupees = paise / 100;
  const whole = Math.floor(rupees);
  const fraction = Math.round((rupees - whole) * 100);
  const grouped = whole.toLocaleString("en-IN");
  return `₹${grouped}${fraction > 0 ? `.${String(fraction).padStart(2, "0")}` : ""}`;
}

/** True if the text contains any cue suggesting a monetary amount. */
export function hasMoneyCue(text: string): boolean {
  return RUPEE_MARKERS.test(text) || /\d{2,}/.test(text) || /\b(?:nooru|aayiram|irupathu|sau|hazaar|paanch sau|hundred|thousand)\b/i.test(text);
}
