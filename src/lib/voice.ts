// النطق الصوتي: أي تطوير للصوت يكون هنا
export function speak(text: string) {
  const voice = new SpeechSynthesisUtterance(text);
  voice.lang = /[\u0600-\u06FF]/.test(text) ? "ar-SA" : "en-US";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(voice);
}
