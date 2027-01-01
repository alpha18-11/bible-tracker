import { readingPlan } from "./readingPlan";

/** Chapters per book, in Bible order, grouped the way a shelf would be. */
const SECTIONS: [string, string, [string, number][]][] = [
  ["Old Testament", "Law", [["Genesis", 50], ["Exodus", 40], ["Leviticus", 27], ["Numbers", 36], ["Deuteronomy", 34]]],
  ["Old Testament", "History", [["Joshua", 24], ["Judges", 21], ["Ruth", 4], ["1 Samuel", 31], ["2 Samuel", 24], ["1 Kings", 22], ["2 Kings", 25], ["1 Chronicles", 29], ["2 Chronicles", 36], ["Ezra", 10], ["Nehemiah", 13], ["Esther", 10]]],
  ["Old Testament", "Poetry", [["Job", 42], ["Psalm", 150], ["Proverbs", 31], ["Ecclesiastes", 12], ["Song of Solomon", 8]]],
  ["Old Testament", "Prophets", [["Isaiah", 66], ["Jeremiah", 52], ["Lamentations", 5], ["Ezekiel", 48], ["Daniel", 12], ["Hosea", 14], ["Joel", 3], ["Amos", 9], ["Obadiah", 1], ["Jonah", 4], ["Micah", 7], ["Nahum", 3], ["Habakkuk", 3], ["Zephaniah", 3], ["Haggai", 2], ["Zechariah", 14], ["Malachi", 4]]],
  ["New Testament", "Gospels", [["Matthew", 28], ["Mark", 16], ["Luke", 24], ["John", 21]]],
  ["New Testament", "Acts", [["Acts", 28]]],
  ["New Testament", "Letters", [["Romans", 16], ["1 Corinthians", 16], ["2 Corinthians", 13], ["Galatians", 6], ["Ephesians", 6], ["Philippians", 4], ["Colossians", 4], ["1 Thessalonians", 5], ["2 Thessalonians", 3], ["1 Timothy", 6], ["2 Timothy", 4], ["Titus", 3], ["Philemon", 1], ["Hebrews", 13], ["James", 5], ["1 Peter", 5], ["2 Peter", 3], ["1 John", 5], ["2 John", 1], ["3 John", 1], ["Jude", 1]]],
  ["New Testament", "Prophecy", [["Revelation", 22]]],
];

export interface Book {
  name: string;
  telugu: string;
  testament: string;
  section: string;
  chapters: number;
  /** Plan days that include this book */
  days: number[];
}

/** "1 Samuel 18-20" -> "1 Samuel" */
const bookName = (part: string) => part.trim().replace(/\s+\d[\d:,\s-]*$/, "");

const found = new Map<string, { telugu: string; days: number[] }>();
for (const day of readingPlan) {
  const telugu = day.telugu.split(";");
  day.english.split(";").forEach((part, i) => {
    const name = bookName(part);
    const entry = found.get(name) ?? { telugu: bookName(telugu[i] ?? ""), days: [] };
    if (!entry.days.includes(day.dayNumber)) entry.days.push(day.dayNumber);
    found.set(name, entry);
  });
}

export const books: Book[] = SECTIONS.flatMap(([testament, section, list]) =>
  list.map(([name, chapters]) => ({
    name: name === "Psalm" ? "Psalms" : name,
    telugu: found.get(name)?.telugu ?? "",
    testament,
    section,
    chapters,
    days: found.get(name)?.days ?? [],
  })),
);

/** Which plan days cover each chapter: whole, or in parts spread over several days */
type Coverage = { whole: number[]; parts: number[] };
const coverage = new Map<string, Coverage[]>();
for (const b of books) coverage.set(b.name, Array.from({ length: b.chapters }, () => ({ whole: [], parts: [] })));

for (const day of readingPlan) {
  for (const text of day.english.split(";")) {
    const name = bookName(text);
    const chapters = coverage.get(name === "Psalm" ? "Psalms" : name);
    const refs = text.trim().slice(name.length).trim();
    if (!chapters) continue;
    if (!refs) {
      chapters[0].whole.push(day.dayNumber);
      continue;
    }
    for (const ref of refs.split(",")) {
      // 4 | 4-7 | 5:1-10 | 16-17:10
      const [from, to] = ref.trim().split("-").map(end => end.split(":").map(Number));
      if (from.length > 1) {
        chapters[from[0] - 1].parts.push(day.dayNumber);
        continue;
      }
      const last = to ? to[0] : from[0];
      const split = to !== undefined && to.length > 1;
      for (let c = from[0]; c <= last; c++) {
        (split && c === last ? chapters[c - 1].parts : chapters[c - 1].whole).push(day.dayNumber);
      }
    }
  }
}

/** Chapters finished in a book. A chapter split over several days counts once every part is read. */
export const chaptersRead = (book: Book, isRead: (day: number) => boolean) =>
  coverage.get(book.name)!.filter(c => c.whole.some(isRead) || (c.parts.length > 0 && c.parts.every(isRead))).length;

/** Whole per cent, never showing 0% for a book that's begun or 100% for one that isn't finished */
export const percentRead = (read: number, total: number) =>
  read === 0 ? 0 : Math.max(1, Math.floor((read / total) * 100));

export const bookForDay = (day: number) => books.find(b => b.days.includes(day)) ?? books[0];
