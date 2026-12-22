const WORDISH = /[\p{L}\p{N}]/u;

/** Where `word` stands as a whole word in `text`; letters or digits on either side mean it is part of another word. */
export function* wholeWords(text: string, word: string): Generator<[number, number]> {
  for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) {
    const end = i + word.length;
    if (!WORDISH.test(text[i - 1] ?? "") && !WORDISH.test(text[end] ?? "")) yield [i, end];
  }
}
