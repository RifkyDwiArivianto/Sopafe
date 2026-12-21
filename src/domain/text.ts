/**
 * Kelonggaran untuk kata yang sedikit lebih panjang dari lebar baris (dipakai label simbol flowchart).
 * Lebar huruf hanya perkiraan, jadi kata sampai 20% lebih panjang dari `maxChars` dibiarkan utuh di satu baris
 * daripada dipotong menjadi sisa satu huruf ("Kesekretariata" + "n").
 */
export const WORD_OVERFLOW = 1.2;

/**
 * Memecah teks menjadi baris (maks. `maxChars` per baris, maks. `maxLines` baris); kelebihan dipotong dengan "…".
 * Kata yang lebih panjang dari `maxChars * wordOverflow` dipotong per `maxChars` huruf. Bawaan 1: setiap kata
 * yang melebihi lebar baris dipotong.
 */
export function wrapLines(text: string, maxChars: number, maxLines: number, wordOverflow = 1): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  const push = () => {
    if (cur) lines.push(cur);
    cur = "";
  };
  for (let word of words) {
    while (word.length > Math.floor(maxChars * wordOverflow)) {
      push();
      lines.push(word.slice(0, maxChars));
      word = word.slice(maxChars);
    }
    if (!cur) cur = word;
    else if (cur.length + 1 + word.length <= maxChars) cur += ` ${word}`;
    else {
      push();
      cur = word;
    }
  }
  push();
  if (lines.length <= maxLines) return lines;
  const cut = lines.slice(0, maxLines);
  const last = cut[maxLines - 1];
  cut[maxLines - 1] = (last.length >= maxChars ? last.slice(0, maxChars - 1) : last) + "…";
  return cut;
}

export const truncate = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
