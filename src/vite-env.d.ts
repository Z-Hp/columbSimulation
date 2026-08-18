/// <reference types="vite/client" />

/* متغیرهای محیطی این پروژه — فقط برای توسعه‌ی محلی استفاده می‌شوند */
interface ImportMetaEnv {
  /** نمایش نسخه‌ی کامل بدون سایت. هرگز در بیلد تولید ست نشود. */
  readonly VITE_FORCE_PRO?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
