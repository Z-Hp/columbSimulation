import { useEffect, useState } from "react";

/* =========================================================
   مجوز دسترسی — نسخه‌ی رایگان در برابر نسخه‌ی کامل

   ⚠️ تصمیمِ «این کاربر حق دارد یا نه» اینجا گرفته نمی‌شود. این
   فایل فقط جواب سایت را می‌گیرد. خودِ شبیه‌ساز نباید هیچ قاعده‌ای
   درباره‌ی اشتراک، قیمت یا مدت بداند — وگرنه با هر تغییر در طرح
   فروش، همه‌ی مخزن‌های شبیه‌ساز باید دوباره بیلد شوند.

   ⚠️ این یک «قفل نرم» است: کد بخش پیشرفته همچنان به مرورگر
   فرستاده می‌شود و با devtools قابل دور زدن است. برای مخاطب
   مدرسه‌ای کافی است.
   ========================================================= */

/** دسته‌ی فروشِ این شبیه‌ساز در سایت — باید با sim-categories.ts یکی باشد */
export const SIM_CATEGORY = "physics-11";

/** مجوز «همه‌ی دسته‌ها» — برای قراردادهای مدارس */
const ALL_CATEGORIES_GRANT = "all";

/* نشانی نسبی است چون شبیه‌ساز زیر همان دامنه‌ی سایت
   (`/sim/coulomb/`) سرو می‌شود و کوکی ورود خودبه‌خود می‌رود. */
const ENTITLEMENT_URL = "/api/sim/entitlement";

/**
 * صفحه‌ی خرید اشتراک — دکمه‌های «تهیه اشتراک» به اینجا می‌روند.
 *
 * ⚠️ نشانی عمداً نسبی است و نه دامنه‌ی کامل. شبیه‌ساز زیر همان
 * دامنه‌ای سرو می‌شود که کاربر رویش است؛ با نشانی مطلق، کسی که
 * سایت را روی localhost بالا آورده بود با یک کلیک به دامنه‌ی
 * تولید پرت می‌شد و نشستِ محلی‌اش را از دست می‌داد.
 */
export const UPGRADE_URL = `/dashboard/subscription?locked=${SIM_CATEGORY}`;

/** فقط برای توسعه‌ی محلی — هرگز در بیلد تولید ست نشود */
const FORCE_PRO = import.meta.env.VITE_FORCE_PRO === "true";

const REQUEST_TIMEOUT_MS = 4000;

export interface Entitlement {
  isPro: boolean;
  /** تا وقتی false است، هنوز جواب سایت نرسیده */
  resolved: boolean;
}

/* ⚠️ درخواست یک‌بار برای کل صفحه انجام می‌شود و نتیجه‌اش بین همه‌ی
   مصرف‌کننده‌ها به اشتراک گذاشته می‌شود. اگر هر کامپوننت خودش
   می‌پرسید، یک کلاس سی‌نفره در چند ثانیه صدها درخواست می‌زد. */
let cached: Promise<Entitlement> | null = null;

function requestEntitlement(): Promise<Entitlement> {
  if (FORCE_PRO) return Promise.resolve({ isPro: true, resolved: true });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  return fetch(ENTITLEMENT_URL, {
    credentials: "include",
    cache: "no-store",
    signal: controller.signal,
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => ({ isPro: grantsAccess(data), resolved: true }))
    /* ⚠️ در هر خطایی نسخه‌ی رایگان: قطعی شبکه نباید در عمل
       نسخه‌ی کامل را رایگان کند. */
    .catch(() => ({ isPro: false, resolved: true }))
    .finally(() => clearTimeout(timer));
}

/** قرارداد پاسخ: `{ categories: string[] }` — `"all"` همه را باز می‌کند */
function grantsAccess(data: unknown): boolean {
  if (!data || typeof data !== "object") return false;
  const categories = (data as { categories?: unknown }).categories;
  if (!Array.isArray(categories)) return false;
  return categories.some(
    (c) => c === SIM_CATEGORY || c === ALL_CATEGORIES_GRANT
  );
}

export function useEntitlement(): Entitlement {
  /* مقدار اولیه عمداً «رایگان» است و نه «در حال بررسی → باز»:
     قابلیت پیشرفته نباید حتی یک لحظه باز دیده شود. */
  const [entitlement, setEntitlement] = useState<Entitlement>({
    isPro: false,
    resolved: false,
  });

  useEffect(() => {
    let cancelled = false;
    if (!cached) cached = requestEntitlement();
    cached.then((result) => {
      if (!cancelled) setEntitlement(result);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return entitlement;
}
