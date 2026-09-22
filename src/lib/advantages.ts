import type { SiteContent } from "@/content/store";
import type { Certificate } from "@/components/ui/certificate-gallery";

/**
 * Карточки преимуществ для блока с иконками.
 *
 * Преимущества показываются в двух местах — на главной и на странице «О нас», —
 * и собираются одинаково: текст из словаря, иконка и сертификат из site по
 * тому же индексу. Отдельная функция нужна, чтобы эти два места не разъехались.
 */
export function advantageCards(
  items: { title: string; text: string }[],
  site: SiteContent
) {
  return items.map((item, index) => ({
    ...item,
    icon: site.icons.advantages[index],
    // пустой сертификат карточка не покажет — проверка внутри CertificateBadge
    certificate: {
      title: item.title,
      text: "",
      images: [site.icons.advantageScan[index] ?? ""],
      file: site.files.advantages[index] ?? "",
    } satisfies Certificate,
  }));
}
