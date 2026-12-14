/**
 * Indic Soundex Phonetic Encoding & Cross-Script Comparison
 * Pure TypeScript implementation of Santhosh Thottingal's libindic/soundex algorithm
 * covering Devanagari, Bengali/Assamese, Gurmukhi, Gujarati, Odia, Tamil, Telugu,
 * Kannada, Malayalam, and English/Latin scripts.
 */

export type IndicScript =
  | 'Devanagari'
  | 'Bengali'
  | 'Gurmukhi'
  | 'Gujarati'
  | 'Odia'
  | 'Tamil'
  | 'Telugu'
  | 'Kannada'
  | 'Malayalam'
  | 'Latin';

const SCRIPT_RANGES: { script: IndicScript; start: number; end: number }[] = [
  { script: 'Devanagari', start: 0x0900, end: 0x097f },
  { script: 'Bengali', start: 0x0980, end: 0x09ff },
  { script: 'Gurmukhi', start: 0x0a00, end: 0x0a7f },
  { script: 'Gujarati', start: 0x0a80, end: 0x0aff },
  { script: 'Odia', start: 0x0b00, end: 0x0b7f },
  { script: 'Tamil', start: 0x0b80, end: 0x0bff },
  { script: 'Telugu', start: 0x0c00, end: 0x0c7f },
  { script: 'Kannada', start: 0x0c80, end: 0x0cff },
  { script: 'Malayalam', start: 0x0d00, end: 0x0d7f }
];

// Official LibIndic 0x00..0x7F offset map shared across ISCII-aligned Indic blocks:
// Stops: K(1/2), Ch(3/4), T(5/6), Th(7/8), P(9/A) + Nasals(N/M) + Liquids(Y/R/L/V) + Sibilants(S/H)
const INDIC_CHAR_MAP: number[] = [
  // 0x00 - 0x0F (Modifiers & independent vowels)
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  // 0x10 - 0x1F (Vowels & Ka-varga: ka, kha, ga, gha, nga)
  0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 3, 3, 3, 3, 2, 4,
  // 0x20 - 0x2F (Ta-varga, Tha-varga, Pa-varga starts)
  4, 4, 4, 2, 5, 5, 5, 5, 2, 2, 6, 6, 6, 6, 7, 8,
  // 0x30 - 0x3F (Ya, Ra, La, Va, Sha, Ssa, Sa, Ha + vowel signs)
  8, 8, 8, 8, 8, 9, 9, 9, 9, 9, 0, 0, 0, 0, 0, 0,
  // 0x40 - 0x4F (Vowel signs & virama)
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  // 0x50 - 0x5F (Nukta extensions: qa, khha, ghha, za, dddha, rha, fa, yya)
  0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 3, 4, 4, 6, 8,
  // 0x60 - 0x7F
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
];

// Latin phonetic map harmonized to comparable articulatory groups (1..9)
const LATIN_SOUNDEX_MAP: Record<string, string> = {
  b: '6',
  f: '6',
  p: '6',
  v: '9',
  w: '9',
  c: '3',
  g: '1',
  j: '3',
  k: '1',
  q: '1',
  s: '9',
  x: '3',
  z: '3',
  d: '5',
  t: '5',
  l: '8',
  m: '7',
  n: '2',
  r: '8',
  h: '0'
};

export function detectIndicScript(text: string): IndicScript {
  const counts: Record<IndicScript, number> = {
    Devanagari: 0,
    Bengali: 0,
    Gurmukhi: 0,
    Gujarati: 0,
    Odia: 0,
    Tamil: 0,
    Telugu: 0,
    Kannada: 0,
    Malayalam: 0,
    Latin: 0
  };

  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    let matched = false;
    for (const r of SCRIPT_RANGES) {
      if (code >= r.start && code <= r.end) {
        counts[r.script] += 1;
        matched = true;
        break;
      }
    }
    if (!matched && /[a-zA-Z]/.test(text[i])) {
      counts.Latin += 1;
    }
  }

  let best: IndicScript = 'Latin';
  let maxCount = 0;
  for (const [script, count] of Object.entries(counts) as [IndicScript, number][]) {
    if (count > maxCount) {
      maxCount = count;
      best = script;
    }
  }
  return best;
}

function getIndicOffset(code: number): { script: IndicScript; offset: number } | null {
  for (const r of SCRIPT_RANGES) {
    if (code >= r.start && code <= r.end) {
      return { script: r.script, offset: code - r.start };
    }
  }
  return null;
}

/**
 * Generates an 8-character phonetic Soundex key for an Indic or Latin word.
 */
export function indicSoundex(word: string, maxLength = 8): string {
  const clean = word.trim();
  if (!clean) return '';

  const script = detectIndicScript(clean);
  if (script === 'Latin') {
    return latinSoundex(clean, maxLength);
  }

  let firstChar = clean[0];
  let prevCode = 0;
  let result = '';

  for (let i = 0; i < clean.length; i++) {
    const info = getIndicOffset(clean.charCodeAt(i));
    if (!info) continue;
    const code = INDIC_CHAR_MAP[info.offset] ?? 0;

    if (i === 0) {
      firstChar = clean[i];
      prevCode = code;
      continue;
    }

    if (code !== 0 && code !== prevCode) {
      result += String(code);
    }
    if (code !== 0) {
      prevCode = code;
    }
  }

  const padded = (firstChar + result + '0000000').slice(0, maxLength);
  return padded;
}

function latinSoundex(word: string, maxLength = 8): string {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return '';

  // Harmonize aspirate digraphs (bh->p/b, th->t, dh->d, kh->k, gh->g, ph->p, ch->c, sh->s)
  const normalized = clean
    .replace(/([bkpdgtcs])h/g, '$1')
    .replace(/aa+/g, 'a')
    .replace(/ee+/g, 'i')
    .replace(/oo+/g, 'u')
    .replace(/^v/, 'b'); // harmonizes Vaisakhi <-> Baisakhi opening bilabial/labiodental

  const first = normalized[0].toUpperCase();
  let codeStr = '';
  let prev = LATIN_SOUNDEX_MAP[normalized[0]] || '0';

  for (let i = 1; i < normalized.length; i++) {
    const mapped = LATIN_SOUNDEX_MAP[normalized[i]] || '0';
    if (mapped !== '0' && mapped !== prev) {
      codeStr += mapped;
    }
    if (mapped !== '0') {
      prev = mapped;
    }
  }

  return (first + codeStr + '0000000').slice(0, maxLength);
}

/**
 * LibIndic Soundex compare contract:
 *  0 = exact match
 *  1 = phonetically identical in the same script/language
 *  2 = phonetically identical across different Indic scripts (or Indic vs Latin)
 * -1 = phonetically distinct
 */
export function compareIndicSoundex(word1: string, word2: string): 0 | 1 | 2 | -1 {
  const a = word1.trim();
  const b = word2.trim();
  if (!a || !b) return -1;
  if (a.toLowerCase() === b.toLowerCase()) return 0;

  const s1 = detectIndicScript(a);
  const s2 = detectIndicScript(b);
  const code1 = indicSoundex(a);
  const code2 = indicSoundex(b);

  if (!code1 || !code2) return -1;

  // Tail-match compares articulatory consonant skeleton independent of opening script glyph
  const tail1 = code1.slice(1).replace(/0+$/, '');
  const tail2 = code2.slice(1).replace(/0+$/, '');

  if (s1 === s2) {
    return code1 === code2 ? 1 : -1;
  }

  if (tail1.length > 0 && tail1 === tail2) {
    return 2;
  }

  return -1;
}
