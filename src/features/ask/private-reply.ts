const replies = {
  yes: ["yes", "y", "हो", "होय", "हाँ", "हां", "ho", "haan", "han", "ji haan"],
  no: ["no", "n", "नाही", "नहीं", "nahi", "nahin"],
  unsure: ["not sure", "unsure", "i don’t know", "i don't know", "माहीत नाही", "माहित नाही", "पता नहीं", "pata nahi", "mahit nahi"],
  skip: ["skip", "skip this", "वगळा", "छोड़ें"],
} as const;

// Never infer a threshold comparison from a number or a longer message.
export function privateReply(input: string) {
  const text = input.normalize("NFC").trim().toLowerCase().replace(/[.!।]+$/u, "").trim();
  return (Object.keys(replies) as (keyof typeof replies)[]).find(key =>
    replies[key].some(value => value.normalize("NFC") === text));
}
