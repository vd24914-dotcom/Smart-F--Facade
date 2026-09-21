/**
 * Проверка полей заявки. Один и тот же файл подключают и форма в браузере,
 * и сервер, и телеграм-бот — чтобы «1» в телефоне нельзя было протолкнуть
 * в обход страницы.
 */

/** Только цифры: «+998 (90) 123-45-67» → «998901234567». */
export function phoneDigits(value: string) {
  return (value ?? "").replace(/\D/g, "");
}

/** Буквы имени без пробелов и знаков — по ним считаем длину. */
function nameLetters(value: string) {
  return (value ?? "")
    .replace(/[^A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ]/g, "");
}

/** Имя: минимум две буквы. «1», «...», «12345» не проходят. */
export function isValidName(value: string) {
  return nameLetters(value).length >= 2;
}

/**
 * Узбекский номер без кода страны: ровно девять цифр, первые две — код
 * оператора или города. В Узбекистане все коды начинаются с цифры 2–9,
 * поэтому «123456789» и «111222333» сразу отсекаются, а настоящие
 * «90 123-45-67», «71 200-00-00», «33 …» проходят.
 */
function isValidUzbekNumber(digits: string) {
  if (digits.length !== 9) return false;
  const code = Number(digits.slice(0, 2));
  if (!(code >= 20 && code <= 99)) return false;
  // «999999999» и прочие одинаковые цифры — не номер
  if (/^(\d)\1+$/.test(digits)) return false;
  return true;
}

/**
 * Телефон.
 *
 * Узбекские номера проверяем строго: код страны 998 (или сразу местные
 * девять цифр) плюс живой код оператора. Зарубежные принимаем — заказчик
 * работает и с поставщиками из других стран, — но тоже с проверкой: 10–15
 * цифр, код страны не с нуля, без одинаковых цифр подряд и без «1234567890».
 */
export function isValidPhone(value: string) {
  const digits = phoneDigits(value);
  if (!digits) return false;

  // Узбекистан: «+998 90 123-45-67» и просто «90 123-45-67».
  // Девять цифр проверяем раньше кода страны: «99 812-34-56» — настоящий
  // номер с кодом оператора 99, и принять его за «+998 12-34-56» нельзя.
  if (digits.length === 9) return isValidUzbekNumber(digits);
  if (digits.startsWith("998")) return isValidUzbekNumber(digits.slice(3));

  // Зарубежный номер
  if (digits.length < 10 || digits.length > 15) return false;
  if (digits.startsWith("0")) return false;
  if (/^(\d)\1+$/.test(digits)) return false;

  const straight = "01234567890123456789";
  const reversed = "98765432109876543210";
  if (straight.includes(digits) || reversed.includes(digits)) return false;

  return true;
}

/**
 * Площадь фасада: поле необязательное, но если заполнено — число от 1 до
 * 100 000 м². Верхняя граница взята с запасом: самый большой объект в
 * Ташкенте в неё укладывается, а «99999999» и «0,0001» уже нет.
 */
export function isValidArea(value: string) {
  const raw = (value ?? "").trim();
  if (!raw) return true;
  const number = Number(raw.replace(/[\s ]/g, "").replace(",", "."));
  return Number.isFinite(number) && number >= 1 && number <= 100_000;
}

/** Приводит местный номер к международному виду: 901234567 → +998901234567. */
export function normalizePhone(value: string) {
  const digits = phoneDigits(value);
  if (!digits) return "";
  if (digits.length === 9) return `+998${digits}`;
  return `+${digits}`;
}

/** Девять цифр в привычные группы: «901234567» → «90 123-45-67». */
function groupUzbek(digits: string) {
  const parts = [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)];
  let out = parts[0];
  if (parts[1]) out += ` ${parts[1]}`;
  if (parts[2]) out += `-${parts[2]}`;
  if (parts[3]) out += `-${parts[3]}`;
  return out;
}

/**
 * Приводит номер к читаемому виду прямо во время набора.
 *
 * Без «+» номер считается местным: человек набирает «901234567», поле
 * показывает «90 123-45-67», а код страны сервер подставит сам. Начали с
 * «+» — номер зарубежный, тогда трогаем только пробелы; узбекский «+998 …»
 * при этом тоже собирается в привычные группы.
 *
 * Важно: код страны никогда не дописывается сам. Иначе «99 812-34-56»
 * (код оператора 99) и «+998 12-34-56» выглядели бы одинаково, и настоящий
 * номер превращался бы в чужой.
 */
export function formatPhone(value: string) {
  const raw = (value ?? "").trim();
  const digits = phoneDigits(raw);
  if (!digits) return raw.startsWith("+") ? "+" : "";

  if (raw.startsWith("+")) {
    if (digits.startsWith("998")) {
      const rest = digits.slice(3, 12);
      return rest ? `+998 ${groupUzbek(rest)}` : "+998";
    }
    return `+${digits}`;
  }

  return groupUzbek(digits.slice(0, 9));
}
