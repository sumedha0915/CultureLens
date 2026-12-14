/**
 * Indian Language NLP & Text Processing Utilities
 * Combines capabilities inspired by AI4Bharat IndicNLP Library and iNLTK:
 * - Script-aware Unicode NFC normalization & Indic punctuation standardization
 * - Indic sentence splitting & tokenization
 * - Native + Code-Mixed Language Identification (Hinglish, Tanglish, Manglish)
 * - Cross-script Indic-to-Latin Phonetic Romanization
 */

import { detectIndicScript, IndicScript } from './indicSoundex';

export interface IndicLanguageDetection {
  languageCode: string;
  script: IndicScript;
  label: string;
  isCodeMixed: boolean;
  codeMixTag?: 'hi-en' | 'ta-en' | 'ml-en' | 'bn-en';
}

const CODE_MIX_MARKERS: Record<'hi-en' | 'ta-en' | 'ml-en' | 'bn-en', string[]> = {
  'hi-en': ['hai', 'hain', 'ka', 'ki', 'ke', 'mein', 'aur', 'utsav', 'mela', 'puja', 'mahotsav', 'diwali', 'tyohar'],
  'ta-en': ['thiruvizha', 'pongal', 'kovil', 'vanakkam', 'thamizh', 'nalla', 'paatu'],
  'ml-en': ['theyyam', 'kavu', 'utsavam', 'sadya', 'onam', 'vallam', 'nalla'],
  'bn-en': ['pujo', 'utsab', 'subhechha', 'bhalo', 'gaan', 'durga']
};

const SCRIPT_TO_LANG: Record<IndicScript, { code: string; label: string }> = {
  Devanagari: { code: 'hi-IN', label: 'Hindi / Devanagari' },
  Bengali: { code: 'bn-IN', label: 'Bengali / Assamese' },
  Gurmukhi: { code: 'pa-IN', label: 'Punjabi (Gurmukhi)' },
  Gujarati: { code: 'gu-IN', label: 'Gujarati' },
  Odia: { code: 'or-IN', label: 'Odia' },
  Tamil: { code: 'ta-IN', label: 'Tamil' },
  Telugu: { code: 'te-IN', label: 'Telugu' },
  Kannada: { code: 'kn-IN', label: 'Kannada' },
  Malayalam: { code: 'ml-IN', label: 'Malayalam' },
  Latin: { code: 'en-IN', label: 'English / Romanized' }
};

/**
 * IndicNLP-inspired text normalizer:
 * - Applies NFC normalization
 * - Cleans stray zero-width characters except legitimate conjunct ZWNJ/ZWJ
 * - Normalizes Indic danda (। / ॥) spacing & repeated whitespace
 */
export function normalizeIndicText(text: string): string {
  if (!text) return '';
  return text
    .normalize('NFC')
    .replace(/\uFEFF/g, '')
    .replace(/\u200B+/g, '')
    .replace(/\s*([।॥|.!?])\s*/g, '$1 ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/**
 * Splits multilingual Indic & English prose cleanly along danda (।/॥) and standard terminators.
 */
export function splitIndicSentences(text: string): string[] {
  const normalized = normalizeIndicText(text);
  if (!normalized) return [];
  return normalized
    .split(/(?<=[।॥.!?])\s+/u)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Grapheme-safe tokenizer supporting Devanagari, Dravidian, Eastern Indic, and Latin tokens.
 */
export function tokenizeIndicText(text: string): string[] {
  const normalized = normalizeIndicText(text);
  if (!normalized) return [];
  const matches = normalized.match(/[\u0900-\u0D7Fa-zA-Z0-9]+/gu);
  return matches ? matches.filter((t) => t.length > 0) : [];
}

/**
 * Identifies primary Indic language & detects iNLTK-style code-mixed registers.
 */
export function identifyIndicLanguage(text: string): IndicLanguageDetection {
  const clean = normalizeIndicText(text);
  const script = detectIndicScript(clean);
  const meta = SCRIPT_TO_LANG[script];

  const hasLatinWords = /[a-zA-Z]{2,}/.test(clean);
  const hasIndicChars = /[\u0900-\u0D7F]/.test(clean);

  if (hasIndicChars && hasLatinWords) {
    const codeMixTag =
      script === 'Tamil'
        ? 'ta-en'
        : script === 'Malayalam'
        ? 'ml-en'
        : script === 'Bengali'
        ? 'bn-en'
        : 'hi-en';
    return {
      languageCode: meta.code,
      script,
      label: `${meta.label} + English Code-Mixed`,
      isCodeMixed: true,
      codeMixTag
    };
  }

  if (script === 'Latin') {
    const lowerWords = clean.toLowerCase().split(/\W+/);
    for (const [tag, markers] of Object.entries(CODE_MIX_MARKERS) as [
      'hi-en' | 'ta-en' | 'ml-en' | 'bn-en',
      string[]
    ][]) {
      const hits = markers.filter((m) => lowerWords.includes(m));
      if (hits.length >= 2) {
        return {
          languageCode: 'en-IN',
          script: 'Latin',
          label: `Code-Mixed (${tag})`,
          isCodeMixed: true,
          codeMixTag: tag
        };
      }
    }
  }

  return {
    languageCode: meta.code,
    script,
    label: meta.label,
    isCodeMixed: false
  };
}

// Offset phonetic transliteration map shared across ISCII-aligned Indic blocks (0x0900..0x0D00)
const OFFSET_LATIN_MAP: Record<number, string> = {
  0x02: 'n',
  0x03: 'h',
  0x05: 'a',
  0x06: 'aa',
  0x07: 'i',
  0x08: 'ee',
  0x09: 'u',
  0x0a: 'oo',
  0x0b: 'ri',
  0x0e: 'e',
  0x0f: 'e',
  0x10: 'ai',
  0x12: 'o',
  0x13: 'o',
  0x14: 'au',
  0x15: 'ka',
  0x16: 'kha',
  0x17: 'ga',
  0x18: 'gha',
  0x19: 'nga',
  0x1a: 'cha',
  0x1b: 'chha',
  0x1c: 'ja',
  0x1d: 'jha',
  0x1e: 'nya',
  0x1f: 'ta',
  0x20: 'tha',
  0x21: 'da',
  0x22: 'dha',
  0x23: 'na',
  0x24: 'ta',
  0x25: 'tha',
  0x26: 'da',
  0x27: 'dha',
  0x28: 'na',
  0x2a: 'pa',
  0x2b: 'pha',
  0x2c: 'ba',
  0x2d: 'bha',
  0x2e: 'ma',
  0x2f: 'ya',
  0x30: 'ra',
  0x31: 'ra',
  0x32: 'la',
  0x33: 'la',
  0x35: 'va',
  0x36: 'sha',
  0x37: 'sha',
  0x38: 'sa',
  0x39: 'ha',
  // Vowel matras replace inherent 'a'
  0x3e: 'a',
  0x3f: 'i',
  0x40: 'i',
  0x41: 'u',
  0x42: 'u',
  0x43: 'ri',
  0x46: 'e',
  0x47: 'e',
  0x48: 'ai',
  0x4a: 'o',
  0x4b: 'o',
  0x4c: 'au',
  // Virama suppresses inherent 'a'
  0x4d: ''
};

const BLOCK_BASES = [0x0900, 0x0980, 0x0a00, 0x0a80, 0x0b00, 0x0b80, 0x0c00, 0x0c80, 0x0d00];

/**
 * Transliterates any of 9 Indic scripts into phonetic Latin text for unified search & indexing.
 */
export function romanizeIndicText(text: string): string {
  if (!text) return '';
  const out: string[] = [];

  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    let handled = false;

    for (const base of BLOCK_BASES) {
      if (code >= base && code <= base + 0x7f) {
        const offset = code - base;
        const nextCode = i + 1 < text.length ? text.charCodeAt(i + 1) : -1;
        const nextOffset = nextCode >= base && nextCode <= base + 0x7f ? nextCode - base : -1;

        const isMatraOrVirama =
          offset >= 0x3e && offset <= 0x4d;

        const mapped = OFFSET_LATIN_MAP[offset];
        if (mapped !== undefined) {
          // If this is a consonant ending in inherent 'a' and followed by a vowel sign or virama, strip trailing 'a'
          const nextIsModifier = nextOffset >= 0x3e && nextOffset <= 0x4d;
          if (!isMatraOrVirama && mapped.endsWith('a') && nextIsModifier) {
            out.push(mapped.slice(0, -1));
          } else {
            out.push(mapped);
          }
        }
        handled = true;
        break;
      }
    }

    if (!handled) {
      out.push(text[i]);
    }
  }

  return out
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}
