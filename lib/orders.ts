// Shared by the browser and the server: order fields, validation and CSV parsing.

export type OrderInput = {
  orderRef: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  cityName: string;
  // Kept as typed so a bad value can be shown and corrected.
  codAmount: string;
  items: string;
  weight: string;
  orderDetail: string;
};

export type OrderStatus = "booking" | "booked" | "failed" | "unknown";

export const EMPTY_ORDER: OrderInput = {
  orderRef: "",
  customerName: "",
  customerPhone: "",
  deliveryAddress: "",
  cityName: "",
  codAmount: "",
  items: "1",
  weight: "1",
  orderDetail: "",
};

export const ORDER_KEYS = Object.keys(EMPTY_ORDER) as (keyof OrderInput)[];

const REQUIRED: [keyof OrderInput, string][] = [
  ["orderRef", "order reference"],
  ["customerName", "customer name"],
  ["customerPhone", "customer phone"],
  ["deliveryAddress", "delivery address"],
  ["cityName", "city"],
  ["codAmount", "COD amount"],
];

export const refKey = (ref: string) => ref.trim().toLowerCase();

/** Trims every field; fixes phones Excel shortened (3001234567) and amounts like "Rs. 2,500". */
export function cleanOrder(raw: Partial<Record<keyof OrderInput, unknown>>): OrderInput {
  const o = Object.fromEntries(
    ORDER_KEYS.map((k) => [k, String(raw[k] ?? "").trim()])
  ) as OrderInput;
  const digits = o.customerPhone.replace(/[\s()+-]/g, "");
  if (/^3\d{9}$/.test(digits)) o.customerPhone = "0" + digits;
  else if (/^(00)?92\d{10}$/.test(digits)) o.customerPhone = "0" + digits.slice(-10);
  else if (/^\d+$/.test(digits)) o.customerPhone = digits;
  o.codAmount = o.codAmount.replace(/^rs\.?\s*/i, "").replace(/,/g, "");
  o.items ||= "1";
  o.weight ||= "1";
  return o;
}

export function orderProblems(o: OrderInput) {
  const problems = REQUIRED.filter(([k]) => !o[k]).map(([, label]) => `Missing ${label}`);
  const amount = Number(o.codAmount);
  const items = Number(o.items);
  const weight = Number(o.weight);
  if (o.orderRef && !/^[A-Za-z0-9 _./#-]{1,50}$/.test(o.orderRef))
    problems.push("Reference can only use letters, numbers, spaces and - _ . / # (max 50)");
  if (o.customerPhone && !/^03\d{9}$/.test(o.customerPhone)) problems.push("Phone must look like 03001234567");
  if (o.codAmount && (!Number.isFinite(amount) || amount < 0)) problems.push(`Invalid COD amount: ${o.codAmount}`);
  if (!Number.isInteger(items) || items < 1) problems.push("Items must be a whole number, 1 or more");
  if (!Number.isFinite(weight) || weight <= 0) problems.push("Weight must be more than 0");
  if (ORDER_KEYS.some((k) => o[k].length > 500)) problems.push("A field is longer than 500 characters");
  return problems;
}

function parseCsv(text: string): string[][] {
  // Excel can save with ; or tab instead of a comma.
  const head = text.split(/\r?\n/, 1)[0];
  const sep = [",", ";", "\t"].reduce((a, b) => (head.split(b).length > head.split(a).length ? b : a));
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endRow = () => {
    row.push(cell.trim());
    cell = "";
    rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"' && quoted && text[i + 1] === '"') {
      cell += '"';
      i++;
    } else if (c === '"') quoted = !quoted;
    else if (c === sep && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      endRow();
    } else cell += c;
  }
  endRow();
  return rows;
}

const ALIASES: Record<keyof OrderInput, string[]> = {
  orderRef: ["order_ref_number", "reference_id", "reference", "order_reference", "order_id"],
  customerName: ["customer_name", "name", "customer"],
  customerPhone: ["customer_phone", "phone", "mobile"],
  deliveryAddress: ["delivery_address", "address"],
  cityName: ["city_name", "city"],
  codAmount: ["invoice_payment", "amount", "cod_amount", "cod"],
  items: ["items", "quantity"],
  weight: ["weight", "weight_kg"],
  orderDetail: ["order_detail", "details", "product"],
};

const HEADERS = ORDER_KEYS.map((k) => ALIASES[k][0]);

export const CSV_TEMPLATE =
  HEADERS.join(",") + "\nORD-1001,Ali Khan,03001234567,House 1 Street 2,Karachi,2500,1,1,Rain suit black\n";

/** Returns each order with its row number in the file. Throws a readable message on a bad file. */
export function readOrdersCsv(text: string): { line: number; order: OrderInput }[] {
  const raw = parseCsv(text.replace(/^\uFEFF/, ""));
  const headers = raw[0].map((h) => h.toLowerCase().replace(/[\s-]+/g, "_"));
  const index = Object.fromEntries(
    ORDER_KEYS.map((k) => [k, headers.findIndex((h) => ALIASES[k].includes(h))])
  ) as Record<keyof OrderInput, number>;
  const missing = REQUIRED.filter(([k]) => index[k] < 0).map(([k]) => ALIASES[k][0]);
  if (missing.length) throw new Error(`Missing required column(s): ${missing.join(", ")}`);

  const orders = raw
    .map((values, i) => ({ line: i + 1, values }))
    .slice(1)
    .filter(({ values }) => values.some(Boolean))
    .map(({ line, values }) => ({
      line,
      order: cleanOrder(Object.fromEntries(ORDER_KEYS.map((k) => [k, values[index[k]]]))),
    }));
  if (!orders.length) throw new Error("No orders found in the CSV.");
  return orders;
}

export function resultsCsv(rows: (OrderInput & { result: string; tracking?: string; message: string })[]) {
  const q = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;
  return [
    [...HEADERS, "result", "tracking_number", "message"].join(","),
    ...rows.map((r) => [...ORDER_KEYS.map((k) => r[k]), r.result, r.tracking, r.message].map(q).join(",")),
  ].join("\n");
}
