import { describe, expect, it } from "vitest";
import { MONTHS_EN, formatPanchang, panchangFor, pitruPakshaDate, remindersForDeath, terahviDate, barsiDate } from "./panchang";

// Reference festival dates (sunrise tithi, published panchangs for North India).
const cases: Array<[string, string, number, string, boolean?]> = [
  // date, label, tithi (1–30, -1 = not checked), amanta month, adhik
  // 2026 has Adhik Jyeshtha, so Pitru Paksha 2026 runs 26 Sep – 10 Oct.
  ["2024-04-17", "Ram Navami", 9, "Chaitra"],
  ["2024-07-21", "Guru Purnima", 15, "Ashadha"],
  ["2024-08-26", "Janmashtami (amanta Shravana)", 23, "Shravana"],
  ["2024-09-07", "Ganesh Chaturthi", 4, "Bhadrapada"],
  ["2024-10-02", "Sarva Pitru Amavasya", 30, "Bhadrapada"],
  ["2024-11-01", "Diwali (amavasya)", 30, "Ashvin"],
  ["2025-09-21", "Sarva Pitru Amavasya", 30, "Bhadrapada"],
  ["2025-10-21", "Diwali (amavasya)", 30, "Ashvin"],
  ["2023-07-25", "Adhik Shravana", -1, "Shravana", true],
  ["2024-03-25", "Holi (Phalguna Purnima)", 15, "Phalguna"],
];

describe("panchangFor", () => {
  for (const [date, label, tithi, month, adhik = false] of cases) {
    it(`${date} ${label}`, () => {
      const p = panchangFor(date);
      if (tithi > 0) expect(p.tithi).toBe(tithi);
      expect(MONTHS_EN[p.amantaMonth]).toBe(month);
      expect(p.adhik).toBe(adhik);
    });
  }
});

describe("purnimanta names", () => {
  it("krishna paksha takes the next month's name", () => {
    expect(formatPanchang(panchangFor("2024-08-26"))).toBe("Bhadrapada Krishna Paksha, Ashtami");
  });
  it("an adhik month keeps its name through krishna paksha (Adhik Jyeshtha 2026)", () => {
    const p = panchangFor("2026-06-01");
    expect(p.adhik).toBe(true);
    expect(formatPanchang(p)).toBe("Adhik Jyeshtha Krishna Paksha, Pratipada");
  });
});

describe("reminders", () => {
  it("terahvi is the 13th day counting the death day", () => {
    expect(terahviDate("2025-01-30")).toBe("2025-02-11");
  });

  it("amavasya death maps to Sarva Pitru Amavasya", () => {
    expect(pitruPakshaDate(30, "2025-06-01")).toBe("2025-09-21");
  });

  it("barsi of a Diwali 2024 death falls on Diwali 2025", () => {
    expect(barsiDate("2024-11-01")).toBe("2025-10-21");
  });

  it("creates terahvi, barsi and shraddh reminders", () => {
    const { reminders } = remindersForDeath("2024-11-01");
    expect(reminders.map((r) => r.kind)).toEqual(["terahvi", "barsi", "shraddh"]);
    expect(reminders[2].due_date).toBe("2026-10-10");
  });
});
