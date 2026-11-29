const CONSONANTS: Record<string, string> = {
  क: "k", ख: "k", ग: "g", घ: "g", ङ: "n", च: "c", छ: "c", ज: "j", झ: "j", ञ: "n", ट: "t", ठ: "t", ड: "d", ढ: "d", ण: "n",
  त: "t", थ: "t", द: "d", ध: "d", न: "n", प: "p", फ: "f", ब: "b", भ: "b", म: "m", य: "y", र: "r", ल: "l", व: "v",
  श: "s", ष: "s", स: "s", ह: "h", "ं": "n", "ँ": "n",
};

/** Consonant outline of a word in either script. Used only to match product names, never to write data. */
export function skeleton(word: string): string {
  if (/\p{Script=Devanagari}/u.test(word)) return [...word.normalize("NFD")].map((ch) => CONSONANTS[ch] ?? "").join("");
  const latin = word.toLowerCase().replace(/ph/g, "f").replace(/([kgcjtdpbs])h/g, "$1").replace(/w/g, "v").replace(/z/g, "j").replace(/q/g, "k");
  return latin.replace(/[aeiou]/g, "").replace(/(.)\1+/g, "$1");
}
