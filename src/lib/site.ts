export const SITE = {
  name: "Divya Seva",
  nameHi: "दिव्य सेवा",
  phone: process.env.NEXT_PUBLIC_PHONE ?? "+919999999999",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP ?? "919999999999",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

export function waLink(text: string, number = SITE.whatsapp) {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

export function inr(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

export function photoUrl(path: string | null | undefined) {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/photos/${path}`;
}
