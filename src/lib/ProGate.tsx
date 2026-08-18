import { Lock, Sparkles, ArrowLeft } from "lucide-react";
import { UPGRADE_URL } from "./entitlement";

/* =========================================================
   ظاهرِ یکسانِ قفل

   ⚠️ هر قابلیت قفل‌شده باید همین ظاهر را داشته باشد. اگر هر بخش
   پیام و دکمه‌ی خودش را بسازد، کاربر با چند «قفل» متفاوت روبه‌رو
   می‌شود و پیام فروش تکه‌تکه می‌شود.

   ⚠️ متن‌ها از جنس «چه چیزی به دست می‌آوری» است و نه «حق نداری».
   ========================================================= */

export function ProBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800 ${className}`}
    >
      <Lock className="h-3 w-3" />
      ویژه اشتراک
    </span>
  );
}

export function UpgradeButton({
  label = "تهیه اشتراک",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <a
      href={UPGRADE_URL}
      /* شبیه‌ساز اغلب وسط کلاس باز است؛ بردن معلم از روی آن به
         صفحه‌ی خرید یعنی از دست رفتن کارِ نیمه‌تمام دانش‌آموز. */
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 px-4 py-2 text-sm font-black text-white shadow-lg transition-transform hover:scale-[1.03] ${className}`}
    >
      <Sparkles className="h-4 w-4" />
      {label}
      <ArrowLeft className="h-4 w-4" />
    </a>
  );
}

/** نوار معرفی — بالای شبیه‌ساز، فقط وقتی اشتراک نیست */
export function ProBanner({ features }: { features: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-dashed border-amber-400 bg-amber-50/95 px-4 py-3">
      <div className="flex items-start gap-2">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p className="text-xs font-bold text-amber-900">
          نسخه‌ی رایگان — {features}
        </p>
      </div>
      <UpgradeButton label="باز کردن همه" />
    </div>
  );
}
