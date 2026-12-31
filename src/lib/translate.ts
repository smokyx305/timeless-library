// خدمة الترجمة المجانية تقبل نصاً قصيراً، فنقسمه
export async function translateLong(text: string) {
  const from = /[\u0600-\u06FF]/.test(text) ? "ar" : "en";
  const to = from === "ar" ? "en" : "ar";
  const parts: string[] = [""];
  for (const word of text.split(/\s+/)) {
    const next = `${parts[parts.length - 1]} ${word}`.trim();
    if (new TextEncoder().encode(next).length > 450) parts.push(word);
    else parts[parts.length - 1] = next;
  }

  const results: string[] = [];
  for (const q of parts) {
    const res = await fetch(
      "https://api.mymemory.translated.net/get?" +
        new URLSearchParams({ q, langpair: `${from}|${to}` })
    );
    const data = await res.json();
    if (Number(data.responseStatus) !== 200) throw new Error("translate");
    results.push(data.responseData.translatedText);
  }
  return results.join(" ");
}
