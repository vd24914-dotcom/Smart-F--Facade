/**
 * Хранилище закрытое, поэтому прямые ссылки на файлы снаружи не работают.
 * Сайт отдаёт их сам по адресу /files/… — и только из этих трёх папок.
 * Папка content/ (заявки, токен бота, настройки) сюда не входит намеренно.
 */
const SERVED = /^(uploads|docs|leads)\/[A-Za-z0-9_-][A-Za-z0-9._-]*$/;

export function isServedPath(pathname: string) {
  return SERVED.test(pathname) && !pathname.includes("..");
}

/** Адрес файла для сайта: у закрытого хранилища — через /files, у открытого — прямой. */
export function publicFileUrl(blob: { url: string; pathname: string }, access: "public" | "private") {
  return access === "private" ? `/files/${blob.pathname}` : blob.url;
}
