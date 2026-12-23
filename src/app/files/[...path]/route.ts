import path from "node:path";
import { cloudEnabled } from "@/content/storage";
import { isServedPath } from "@/lib/file-url";

/** Тип определяем по расширению сами, чтобы файл не выдал себя за страницу сайта. */
const types: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
};

const notFound = () => new Response("Not found", { status: 404 });

/** Отдаёт картинки, документы и чертежи из закрытого хранилища. */
export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const pathname = (await params).path.join("/");
  if (!isServedPath(pathname) || !cloudEnabled()) return notFound();

  let result;
  try {
    const { get } = await import("@vercel/blob");
    result = await get(pathname, { access: "private" });
  } catch (error) {
    console.error("Файл не удалось прочитать из хранилища:", error);
    return new Response("Storage error", { status: 502 });
  }
  if (!result || result.statusCode !== 200) return notFound();

  const type = types[path.extname(pathname).toLowerCase()];
  const isLead = pathname.startsWith("leads/");
  const inline = Boolean(type) && !isLead;

  const headers = new Headers({
    "Content-Type": type ?? "application/octet-stream",
    "Content-Disposition": inline ? "inline" : "attachment",
    "X-Content-Type-Options": "nosniff",
    // имена файлов не повторяются, поэтому картинки можно держать в кэше долго;
    // чертежи клиентов не кэшируем и прячем от поисковиков
    "Cache-Control": isLead ? "private, no-store" : "public, max-age=31536000, immutable",
  });
  if (isLead) {
    headers.set("X-Robots-Tag", "noindex, nofollow");
    headers.set("Referrer-Policy", "no-referrer");
  }
  // SVG умеет выполнять скрипты — при открытии по прямой ссылке запрещаем
  if (type === "image/svg+xml") {
    headers.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox");
  }

  return new Response(result.stream, { headers });
}
