import * as Astronomy from "astronomy-engine";

/**
 * Hindu calendar helpers for Divya Seva.
 * Tithi is taken at local sunrise (udaya tithi) for Chittorgarh.
 * Months are calculated amanta (new moon to new moon) and shown purnimanta,
 * the convention followed in Rajasthan.
 */

export const CHITTORGARH = { lat: 24.8887, lon: 74.6269, elevation: 400 };
const IST_OFFSET_MIN = 330;
const DAY_MS = 86_400_000;

export const MONTHS_EN = [
  "Chaitra", "Vaishakha", "Jyeshtha", "Ashadha", "Shravana", "Bhadrapada",
  "Ashvin", "Kartika", "Margashirsha", "Pausha", "Magha", "Phalguna",
] as const;
export const MONTHS_HI = [
  "चैत्र", "वैशाख", "ज्येष्ठ", "आषाढ़", "श्रावण", "भाद्रपद",
  "आश्विन", "कार्तिक", "मार्गशीर्ष", "पौष", "माघ", "फाल्गुन",
] as const;
export const TITHI_EN = [
  "Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami",
  "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi",
] as const;
export const TITHI_HI = [
  "प्रतिपदा", "द्वितीया", "तृतीया", "चतुर्थी", "पंचमी", "षष्ठी", "सप्तमी",
  "अष्टमी", "नवमी", "दशमी", "एकादशी", "द्वादशी", "त्रयोदशी", "चतुर्दशी",
] as const;

export type Paksha = "shukla" | "krishna";

export interface Panchang {
  /** Calendar date in IST, YYYY-MM-DD */
  date: string;
  /** 1–30: 1–15 shukla (15 = purnima), 16–30 krishna (30 = amavasya) */
  tithi: number;
  paksha: Paksha;
  /** Amanta month index, 0 = Chaitra */
  amantaMonth: number;
  /** Purnimanta month index (differs from amanta in krishna paksha) */
  purnimantaMonth: number;
  adhik: boolean;
  sunrise: Date;
}

/** Midnight IST of a YYYY-MM-DD date, as a UTC Date. */
function istMidnight(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) - IST_OFFSET_MIN * 60_000);
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) + days * DAY_MS).toISOString().slice(0, 10);
}

function elongation(t: Date): number {
  // Moon minus Sun ecliptic longitude, 0–360 (tropical; ayanamsa cancels out).
  return Astronomy.MoonPhase(t);
}

export function tithiAt(t: Date): number {
  return Math.floor(elongation(t) / 12) + 1;
}

/** Lahiri ayanamsa, linear approximation (accurate to a few arc-minutes this century). */
function ayanamsa(t: Date): number {
  const years = (t.getTime() - Date.UTC(2000, 0, 1, 12)) / (365.25 * DAY_MS);
  return 23.853 + years * 0.0139694;
}

/** Sidereal (nirayana) rashi of the Sun, 0 = Mesha. */
function sunRashi(t: Date): number {
  const tropical = Astronomy.SunPosition(t).elon;
  const sidereal = (((tropical - ayanamsa(t)) % 360) + 360) % 360;
  return Math.floor(sidereal / 30);
}

function newMoonBefore(t: Date): Date {
  const daysSince = elongation(t) / 12.19;
  const start = new Date(t.getTime() - (daysSince + 2) * DAY_MS);
  const nm = Astronomy.SearchMoonPhase(0, start, 5);
  if (!nm) throw new Error("New moon search failed");
  return nm.date;
}

function newMoonAfter(t: Date): Date {
  const nm = Astronomy.SearchMoonPhase(0, t, 32);
  if (!nm) throw new Error("New moon search failed");
  return nm.date;
}

/** Amanta month of the lunation containing t, and whether it is adhik. */
export function lunarMonthAt(t: Date): { month: number; adhik: boolean } {
  const start = newMoonBefore(t);
  const end = newMoonAfter(new Date(start.getTime() + DAY_MS));
  const r1 = sunRashi(start);
  const r2 = sunRashi(end);
  // A month is named after the rashi the Sun is in at its new moon: Meena → Chaitra.
  return { month: (r1 + 1) % 12, adhik: r1 === r2 };
}

export function sunriseOn(date: string, place = CHITTORGARH): Date {
  const obs = new Astronomy.Observer(place.lat, place.lon, place.elevation);
  const r = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, +1, istMidnight(date), 1);
  if (!r) throw new Error(`No sunrise found for ${date}`);
  return r.date;
}

export function panchangFor(date: string, place = CHITTORGARH): Panchang {
  const sunrise = sunriseOn(date, place);
  const tithi = tithiAt(sunrise);
  const paksha: Paksha = tithi <= 15 ? "shukla" : "krishna";
  const { month, adhik } = lunarMonthAt(sunrise);
  // Purnimanta months start at full moon, so krishna paksha belongs to the next month.
  // An adhik month spans new moon to new moon in both systems, so its name never shifts.
  const purnimantaMonth = paksha === "krishna" && !adhik ? (month + 1) % 12 : month;
  return { date, tithi, paksha, amantaMonth: month, purnimantaMonth, adhik, sunrise };
}

/** Tithi within its paksha, 1–15. */
export function tithiInPaksha(tithi: number): number {
  return ((tithi - 1) % 15) + 1;
}

export function tithiName(tithi: number, lang: "hi" | "en" = "en"): string {
  if (tithi === 15) return lang === "hi" ? "पूर्णिमा" : "Purnima";
  if (tithi === 30) return lang === "hi" ? "अमावस्या" : "Amavasya";
  const n = tithiInPaksha(tithi) - 1;
  return (lang === "hi" ? TITHI_HI : TITHI_EN)[n];
}

export function formatPanchang(p: Pick<Panchang, "tithi" | "paksha" | "purnimantaMonth" | "adhik">, lang: "hi" | "en" = "en"): string {
  const month = (lang === "hi" ? MONTHS_HI : MONTHS_EN)[p.purnimantaMonth];
  const adhik = p.adhik ? (lang === "hi" ? "अधिक " : "Adhik ") : "";
  const paksha = lang === "hi"
    ? (p.paksha === "shukla" ? "शुक्ल पक्ष" : "कृष्ण पक्ष")
    : (p.paksha === "shukla" ? "Shukla Paksha" : "Krishna Paksha");
  return `${adhik}${month} ${paksha}, ${tithiName(p.tithi, lang)}`;
}

/**
 * First date from `from` (inclusive) within `windowDays` whose sunrise tithi and
 * (non-adhik) amanta month match. If the tithi is skipped (kshaya) in that month,
 * returns the day on which it begins and ends between two sunrises.
 */
export function findTithiDate(
  amantaMonth: number,
  tithi: number,
  from: string,
  windowDays = 420,
  place = CHITTORGARH,
): string | null {
  let prev: Panchang | null = null;
  for (let i = 0; i < windowDays; i++) {
    const date = addDays(from, i);
    const p = panchangFor(date, place);
    if (!p.adhik && p.amantaMonth === amantaMonth) {
      if (p.tithi === tithi) return date;
      // Kshaya tithi: sunrise jumped over the target tithi between yesterday and today.
      if (prev && !prev.adhik && prev.amantaMonth === amantaMonth && prev.tithi < tithi && p.tithi > tithi) {
        return prev.date;
      }
    }
    prev = p;
  }
  return null;
}

/** Death anniversary (barsi): same tithi in the same lunar month, roughly a year later. */
export function barsiDate(deathDate: string, death?: Panchang): string | null {
  const p = death ?? panchangFor(deathDate);
  return findTithiDate(p.amantaMonth, p.tithi, addDays(deathDate, 320), 90);
}

/** Terahvi: 13th day, counting the day of death as day 1. */
export function terahviDate(deathDate: string): string {
  return addDays(deathDate, 12);
}

/**
 * Pitru Paksha shraddh date for a death tithi, in the first Pitru Paksha after `after`.
 * Pitru Paksha = krishna paksha of amanta Bhadrapada (purnimanta Ashvin).
 * A death on Purnima is remembered on Bhadrapada Purnima.
 */
export function pitruPakshaDate(deathTithi: number, after: string): string | null {
  const BHADRAPADA = 5;
  const target = deathTithi === 15 ? 15 : 15 + tithiInPaksha(deathTithi);
  return findTithiDate(BHADRAPADA, target, after, 400);
}

export interface RitualReminder {
  kind: "terahvi" | "barsi" | "shraddh";
  due_date: string;
}

/** All reminders to create when a death is recorded. */
export function remindersForDeath(deathDate: string): { panchang: Panchang; reminders: RitualReminder[] } {
  const panchang = panchangFor(deathDate);
  const reminders: RitualReminder[] = [{ kind: "terahvi", due_date: terahviDate(deathDate) }];
  const barsi = barsiDate(deathDate, panchang);
  if (barsi) reminders.push({ kind: "barsi", due_date: barsi });
  // First Pitru Paksha after the barsi: Shraddh begins after the first year.
  const shraddh = pitruPakshaDate(panchang.tithi, barsi ?? addDays(deathDate, 330));
  if (shraddh) reminders.push({ kind: "shraddh", due_date: shraddh });
  return { panchang, reminders };
}
