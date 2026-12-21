import { formatPanchang, MONTHS_HI, tithiName } from "./panchang";
import { waLink } from "./site";

export const REMINDER_LABEL: Record<string, string> = {
  terahvi: "Terahvi (13th day)",
  masik: "Masik shraddh",
  barsi: "Barsi (1st anniversary)",
  shraddh: "Pitru Paksha shraddh",
};
export const REMINDER_HI: Record<string, string> = {
  terahvi: "तेरहवीं",
  masik: "मासिक श्राद्ध",
  barsi: "बरसी",
  shraddh: "पितृ पक्ष श्राद्ध",
};
export const BOOKING_TYPES = ["antim_yatra", "terahvi", "barsi", "shraddh", "puja"] as const;
export const VENDOR_TYPES = ["pandit", "transport", "flowers", "photo", "other"] as const;

export function date(d: string | null | undefined) {
  if (!d) return "—";
  return new Date(d.length === 10 ? d + "T00:00:00" : d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function dateTime(d: string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
}

export function deathTithiLabel(tithi: number | null, month: number | null) {
  if (!tithi || month == null) return "—";
  const paksha = tithi <= 15 ? "shukla" : "krishna";
  const purnimantaMonth = paksha === "krishna" ? (month + 1) % 12 : month;
  return formatPanchang({ tithi, paksha, purnimantaMonth, adhik: false }, "en");
}

/** Prefilled Hindi WhatsApp reminder to the family. */
export function reminderWhatsApp(phone: string, contact: string, deceased: string, kind: string, due: string, tithi: number | null, month: number | null) {
  const when = new Date(due + "T00:00:00").toLocaleDateString("hi-IN", { day: "numeric", month: "long", year: "numeric" });
  let tithiText = "";
  if (tithi && month != null) {
    const pm = tithi > 15 ? (month + 1) % 12 : month;
    tithiText = ` (${MONTHS_HI[pm]} ${tithi <= 15 ? "शुक्ल" : "कृष्ण"} ${tithiName(tithi, "hi")})`;
  }
  const text = `नमस्ते ${contact} जी,\nस्वर्गीय ${deceased} की ${REMINDER_HI[kind] ?? kind} ${when}${kind === "terahvi" ? "" : tithiText} को है। पंडित जी, सामग्री या पूरी व्यवस्था के लिए हमें बताइए।\n– दिव्य सेवा`;
  const digits = phone.replace(/\D/g, "");
  return waLink(text, digits.length === 10 ? "91" + digits : digits);
}

export function todayIST() {
  return new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
}
