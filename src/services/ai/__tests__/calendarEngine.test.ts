import { describe, it, expect } from 'vitest';
import { mockFestivals } from '../../../data/mockData';
import {
  getYearMonthThemes,
  getTodayPanchangSnapshot,
  findEasterSunday,
  predictFestivalOccurrence,
  buildGoogleCalendarUrl,
  generateIcsContent
} from '../../../utils/calendarEngine';

describe('Astronomical Calendar & Multi-Year Festival Date Predictor', () => {
  it('computes accurate Gregorian geometry including leap years', () => {
    const themes2026 = getYearMonthThemes(2026);
    const themes2028 = getYearMonthThemes(2028);

    expect(themes2026[1].daysInMonth).toBe(28);
    expect(themes2026[1].startWeekday).toBe(0); // Feb 1, 2026 is Sunday

    expect(themes2028[1].daysInMonth).toBe(29); // 2028 leap year
    expect(themes2028[1].startWeekday).toBe(2); // Feb 1, 2028 is Tuesday
  });

  it('computes astronomical Purnima & Amavasya phases across years', () => {
    const nov2025 = getYearMonthThemes(2025)[10];
    const nov2026 = getYearMonthThemes(2026)[10];
    const nov2027 = getYearMonthThemes(2027)[10];

    // Kartik Purnima: Nov 5 2025, Nov 24 2026, Nov 14 2027 (±1 day for IST vs UTC)
    expect(Math.abs(nov2025.purnimaDay - 5)).toBeLessThanOrEqual(1);
    expect(Math.abs(nov2026.purnimaDay - 24)).toBeLessThanOrEqual(1);
    expect(Math.abs(nov2027.purnimaDay - 14)).toBeLessThanOrEqual(1);
  });

  it('computes exact Easter Sunday and Goa Carnival via Gregorian Computus', () => {
    const easter2026 = findEasterSunday(2026);
    expect(easter2026.getMonth()).toBe(3); // April
    expect(easter2026.getDate()).toBe(5);

    const goa = mockFestivals.find((f) => f.id === '18')!;
    const goa2026 = predictFestivalOccurrence(goa, 2026, new Date(2026, 0, 1));
    const goa2027 = predictFestivalOccurrence(goa, 2027, new Date(2026, 0, 1));

    expect(goa2026.monthIndex).toBe(1);
    expect(goa2026.startDay).toBe(14);
    expect(goa2026.endDay).toBe(17);

    expect(goa2027.monthIndex).toBe(1);
    expect(goa2027.startDay).toBe(6);
    expect(goa2027.endDay).toBe(9);
  });

  it('keeps fixed solar/regional festivals anchored across years', () => {
    const bihu = mockFestivals.find((f) => f.id === '1')!;
    const pongal = mockFestivals.find((f) => f.id === '21')!;
    const hornbill = mockFestivals.find((f) => f.id === '2')!;

    for (const yr of [2026, 2027, 2028]) {
      const b = predictFestivalOccurrence(bihu, yr);
      expect(b.monthIndex).toBe(3);
      expect(b.startDay).toBe(14);

      const p = predictFestivalOccurrence(pongal, yr);
      expect(p.monthIndex).toBe(0);
      expect(p.startDay).toBe(14);

      const h = predictFestivalOccurrence(hornbill, yr);
      expect(h.monthIndex).toBe(11);
      expect(h.startDay).toBe(1);
      expect(h.endDay).toBe(10);
    }
  });

  it('predicts lunisolar shifts accurately across 2026 Adhika Jyeshtha and 2027', () => {
    const rathYatra = mockFestivals.find((f) => f.id === '22')!;
    const ganesh = mockFestivals.find((f) => f.id === '16')!;
    const durga = mockFestivals.find((f) => f.id === '7')!;
    const pushkar = mockFestivals.find((f) => f.id === '8')!;
    const onam = mockFestivals.find((f) => f.id === '14')!;

    const r26 = predictFestivalOccurrence(rathYatra, 2026);
    const r27 = predictFestivalOccurrence(rathYatra, 2027);
    expect(r26.monthIndex).toBe(6); // July 2026
    expect(Math.abs(r26.startDay - 16)).toBeLessThanOrEqual(1);
    expect(r27.monthIndex).toBe(6); // July 2027
    expect(Math.abs(r27.startDay - 6)).toBeLessThanOrEqual(1);

    const g26 = predictFestivalOccurrence(ganesh, 2026);
    const g27 = predictFestivalOccurrence(ganesh, 2027);
    expect(g26.monthIndex).toBe(8); // Sep 2026
    expect(Math.abs(g26.startDay - 14)).toBeLessThanOrEqual(1);
    expect(g27.monthIndex).toBe(8); // Sep 2027
    expect(Math.abs(g27.startDay - 4)).toBeLessThanOrEqual(1);

    const d26 = predictFestivalOccurrence(durga, 2026);
    const d27 = predictFestivalOccurrence(durga, 2027);
    expect(d26.monthIndex).toBe(9); // Oct 2026
    expect(d27.monthIndex).toBe(9); // Oct 2027
    expect(d27.startDay).toBeLessThan(d26.startDay);

    const pk26 = predictFestivalOccurrence(pushkar, 2026);
    const pk27 = predictFestivalOccurrence(pushkar, 2027);
    expect(pk26.monthIndex).toBe(10); // Nov 2026
    expect(Math.abs(pk26.endDay - 24)).toBeLessThanOrEqual(1);
    expect(pk27.monthIndex).toBe(10); // Nov 2027
    expect(Math.abs(pk27.endDay - 14)).toBeLessThanOrEqual(1);

    const onam26 = predictFestivalOccurrence(onam, 2026);
    const onam27 = predictFestivalOccurrence(onam, 2027);
    expect([7, 8]).toContain(onam26.monthIndex); // Aug/Sep
    expect([7, 8]).toContain(onam27.monthIndex);
    expect(onam26.upcomingYears).toHaveLength(3);
  });

  it('generates valid Google Calendar deep-links, RFC 5545 .ics files, and today Panchang snapshot', () => {
    const durga = mockFestivals.find((f) => f.id === '7')!;
    const pred = predictFestivalOccurrence(durga, 2027, new Date(2026, 11, 14));

    const gcalUrl = buildGoogleCalendarUrl(durga, pred);
    expect(gcalUrl).toContain('https://calendar.google.com/calendar/render?action=TEMPLATE');
    expect(gcalUrl).toContain('Durga+Puja');

    const ics = generateIcsContent([
      {
        festival: durga,
        startDate: pred.startDate,
        endDate: pred.endDate,
        predictionMethod: pred.predictionMethod,
        dateStatus: pred.dateStatus,
        tithiName: pred.tithiName
      }
    ]);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('DTSTART;VALUE=DATE:2027');
    expect(ics).toContain('END:VCALENDAR');

    const snap = getTodayPanchangSnapshot(new Date(2026, 11, 14));
    expect(snap.tithiNumber).toBeGreaterThanOrEqual(1);
    expect(snap.tithiNumber).toBeLessThanOrEqual(30);
    expect(snap.illuminationPct).toBeGreaterThanOrEqual(0);
    expect(snap.illuminationPct).toBeLessThanOrEqual(100);
  });
});
