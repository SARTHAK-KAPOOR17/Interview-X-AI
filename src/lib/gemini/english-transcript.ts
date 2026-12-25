export const NOT_ENGLISH_NOTE = "(Answer was not in English)";

/** Interviews are in English, so speech recognised as another language is shown as a note. */
export function englishOnly(text: string) {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  const foreign = text.match(/(?!\p{Script=Latin})\p{L}/gu)?.length ?? 0;
  return /[¿¡]/.test(text) || (letters > 0 && foreign / letters > 0.3) ? NOT_ENGLISH_NOTE : text;
}
