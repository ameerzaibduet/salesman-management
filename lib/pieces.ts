// Works out the product and number of pieces in a booked parcel, and compares them with the salesman's entries.

export const PARCEL_TYPES = {
  rain_suit: "Rain Suit",
  cover: "Cover (with a rain suit)",
  "4p": "4P (only a colour is written)",
  japani: "Japani Rexine",
  rexine: "Rexine",
  ld: "LD",
} as const;
export type ParcelType = keyof typeof PARCEL_TYPES;
export const isParcelType = (v: string): v is ParcelType => Object.hasOwn(PARCEL_TYPES, v);

const COLOURS =
  "black|white|red|blue|green|yellow|brown|gr[ae]y|silver|golden|gold|orange|pink|purple|maroon|navy|beige|cream|skin|camel|mustard|khaki|olive|sky|royal|mehroon|mehndi|ferozi|zinc|copper|chocolate|coffee|off|" +
  "kala|kali|safaid|safed|sufaid|lal|laal|neela|neeli|hara|hari|peela|peeli|bhura|gulabi|jamni|surmai|badami";
const COLOUR = new RegExp(`\\b(${COLOURS})\\b`);
// Words that may stand beside a colour without naming another product.
const FILLER = new RegExp(`\\b(${COLOURS}|dark|light|colou?rs?|and|aur|or|with|x{0,3}l|s|m|small|medium|large|size|pcs?|pieces?|qty)\\b`, "g");

/** The product named in an order's detail text, or null when it is not clear. */
export function detectProduct(detail: string | null | undefined): { type: ParcelType; cover: boolean } | null {
  const text = String(detail ?? "").toLowerCase();
  const is = (type: ParcelType, cover = false) => ({ type, cover });
  if (/rain[\s_-]*(suit|suite|siut|sut)/.test(text)) return is("rain_suit", /\bcovers?\b/.test(text));
  if (/\bjap+a?ni\b|\bjapanese\b/.test(text)) return is("japani");
  if (/\bl\.?d\b/.test(text)) return is("ld");
  if (/\br[ea](x|gz|ks|t)[ie]+ne?\b/.test(text)) return is("rexine");
  if (/\b4[\s-]*p(c|cs|iece|ieces)?\b/.test(text)) return is("4p");
  if (COLOUR.test(text) && !/[a-z\u0600-\u06ff]/.test(text.replace(FILLER, " "))) return is("4p");
  return null;
}

/** COD up to 1x the price is 1 piece, up to 2x is 2 pieces, and so on. */
export const piecesFor = (cod: number, price: number) => Math.max(1, Math.ceil(cod / price - 1e-9));

export type Product = { id: string; name: string; parcel_type: string | null };
export type Price = { product_id: string; price: number | string; effective_from: string };
export type Order = { user_id: string; order_ref: string; created_at: string; cod_amount: number | string; order_detail: string | null };
export type Entry = { salesman_id: string; entry_date: string; product_name: string; quantity: number | string };

/** Price on a day. Days before the first price use the first price. */
export function priceOn(prices: Price[], productId: string | undefined, day: string) {
  const own = prices
    .filter((p) => p.product_id === productId)
    .sort((a, b) => a.effective_from.localeCompare(b.effective_from));
  const hit = own.filter((p) => p.effective_from <= day).pop() ?? own[0];
  return hit ? Number(hit.price) : null;
}

export const pakistanDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });

export type CheckRow = {
  salesmanId: string;
  day: string;
  product: string;
  parcels: number;
  pieces: number;
  entered: number;
  /** The salesman has made an entry for this day, for any product. */
  hasEntry: boolean;
  /** Pieces missing from the entry. 0 until the salesman has made an entry for the day. */
  short: number;
};
export type Uncounted = Order & { reason: string };

export function checkEntries(products: Product[], prices: Price[], orders: Order[], entries: Entry[]) {
  const byType = new Map(products.filter((p) => p.parcel_type).map((p) => [p.parcel_type as string, p]));
  const same = (s: string) => s.trim().toLowerCase();
  const entered = new Map<string, number>();
  const daysEntered = new Set<string>();
  for (const e of entries) {
    const k = `${e.salesman_id}|${e.entry_date}`;
    daysEntered.add(k);
    const pk = `${k}|${same(e.product_name)}`;
    entered.set(pk, (entered.get(pk) ?? 0) + Number(e.quantity));
  }

  const rows = new Map<string, CheckRow>();
  const uncounted: Uncounted[] = [];
  for (const o of orders) {
    const day = pakistanDay(o.created_at);
    const found = detectProduct(o.order_detail);
    if (!found) {
      uncounted.push({ ...o, reason: o.order_detail ? "Product not recognised" : "No product written" });
      continue;
    }
    const product = byType.get(found.type);
    const price = priceOn(prices, product?.id, day);
    if (!product || !price) {
      uncounted.push({ ...o, reason: `No selling price set for ${PARCEL_TYPES[found.type]}` });
      continue;
    }
    // A cover sold with the suit raises the price of each set; it is not an extra suit.
    const unit = price + (found.cover ? priceOn(prices, byType.get("cover")?.id, day) ?? 0 : 0);
    const dayKey = `${o.user_id}|${day}`;
    const key = `${dayKey}|${same(product.name)}`;
    const row = rows.get(key) ?? {
      salesmanId: o.user_id, day, product: product.name, parcels: 0, pieces: 0,
      entered: entered.get(key) ?? 0, hasEntry: daysEntered.has(dayKey), short: 0,
    };
    row.parcels += 1;
    row.pieces += piecesFor(Number(o.cod_amount), unit);
    row.short = row.hasEntry ? Math.max(0, row.pieces - row.entered) : 0;
    rows.set(key, row);
  }
  return {
    rows: [...rows.values()].sort((a, b) => b.day.localeCompare(a.day) || b.short - a.short),
    uncounted,
  };
}
