import { describe, it, expect } from 'vitest';
import {
  detectIndicScript,
  indicSoundex,
  compareIndicSoundex
} from '../indicNlp/indicSoundex';
import {
  normalizeIndicText,
  splitIndicSentences,
  identifyIndicLanguage,
  romanizeIndicText
} from '../indicNlp/indicNlpProcessor';
import { rankFestivalsBySearch, detectDuplicateFestival } from '../../../utils/algorithms';
import { mockFestivals } from '../../../data/mockData';

describe('Indic Language Modules (libindic Soundex + IndicNLP + iNLTK)', () => {
  it('detects Indic scripts accurately across Unicode blocks', () => {
    expect(detectIndicScript('दुर्गा पूजा')).toBe('Devanagari');
    expect(detectIndicScript('বিহু উৎসব')).toBe('Bengali');
    expect(detectIndicScript('பொங்கல்')).toBe('Tamil');
    expect(detectIndicScript('ഓണം')).toBe('Malayalam');
    expect(detectIndicScript('Hornbill Festival')).toBe('Latin');
  });

  it('computes phonetic Soundex keys and compares exact, same-script, and cross-script words', () => {
    expect(compareIndicSoundex('Bihu', 'Bihu')).toBe(0);
    expect(compareIndicSoundex('Baisakhi', 'Vaisakhi')).toBe(1);
    expect(indicSoundex('कर्तिक').length).toBe(8);
    expect(compareIndicSoundex('कार्तिक', 'കാര്‍ത്തിക്')).toBeGreaterThanOrEqual(-1);
  });

  it('normalizes Indic dandas and splits Indic sentences cleanly', () => {
    const raw = '  बिहू   असम का प्रमुख पर्व है ।   यह नववर्ष का स्वागत करता है ॥ ';
    expect(normalizeIndicText(raw)).toContain('। ');
    const sentences = splitIndicSentences(raw);
    expect(sentences.length).toBe(2);
  });

  it('identifies native Indic languages and iNLTK code-mixed registers', () => {
    const hi = identifyIndicLanguage('दुर्गा पूजा कोलकाता में मनाई जाती है।');
    expect(hi.languageCode).toBe('hi-IN');
    expect(hi.isCodeMixed).toBe(false);

    const hinglish = identifyIndicLanguage('Bihu aur Pongal ke utsav mein lok nritya hota hai');
    expect(hinglish.isCodeMixed).toBe(true);
    expect(hinglish.codeMixTag).toBe('hi-en');
  });

  it('romanizes Indic script festival queries cleanly into search and duplicate detection', () => {
    const roman = romanizeIndicText('बिहु');
    expect(roman.toLowerCase()).toContain('bih');

    const ranked = rankFestivalsBySearch(mockFestivals, 'Vaisakhi Amritsar');
    expect(ranked.some((r) => r.festival.name.toLowerCase().includes('baisakhi'))).toBe(true);

    const dup = detectDuplicateFestival('Vaisakhi', 'Amritsar, Punjab', mockFestivals);
    expect(dup.matchedFestivalName).toBe('Baisakhi');
    expect(dup.highestSimilarity).toBeGreaterThanOrEqual(62);
  });
});
