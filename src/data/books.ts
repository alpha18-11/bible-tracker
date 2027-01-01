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

export const bookForDay = (day: number) => books.find(b => b.days.includes(day)) ?? books[0];
