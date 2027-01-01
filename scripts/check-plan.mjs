// Checks the 365 reading portions. Runs before every build: if anything is wrong, the site isn't published.
//   npm run check:plan              check the plan
//   npm run check:plan -- --approve accept a deliberate change, after every rule has passed
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { build } from "esbuild";

const APPROVED = new URL("./approved-plan.json", import.meta.url);
const load = async entry => {
  const out = await build({ entryPoints: [entry], bundle: true, write: false, format: "esm", logLevel: "error" });
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`);
};
const { readingPlan } = await load("src/data/readingPlan.ts");
const { books, chaptersRead, percentRead } = await load("src/data/books.ts");
const { dayForDate, range } = await load("src/data/calendar.ts");

const problems = [];
const fail = text => problems.push(text);

// Kept apart from the app's own list on purpose, so one typo can't hide in both.
const CHAPTERS = {
  Genesis: 50, Exodus: 40, Leviticus: 27, Numbers: 36, Deuteronomy: 34, Joshua: 24, Judges: 21, Ruth: 4,
  "1 Samuel": 31, "2 Samuel": 24, "1 Kings": 22, "2 Kings": 25, "1 Chronicles": 29, "2 Chronicles": 36,
  Ezra: 10, Nehemiah: 13, Esther: 10, Job: 42, Psalm: 150, Proverbs: 31, Ecclesiastes: 12, "Song of Solomon": 8,
  Isaiah: 66, Jeremiah: 52, Lamentations: 5, Ezekiel: 48, Daniel: 12, Hosea: 14, Joel: 3, Amos: 9, Obadiah: 1,
  Jonah: 4, Micah: 7, Nahum: 3, Habakkuk: 3, Zephaniah: 3, Haggai: 2, Zechariah: 14, Malachi: 4,
  Matthew: 28, Mark: 16, Luke: 24, John: 21, Acts: 28, Romans: 16, "1 Corinthians": 16, "2 Corinthians": 13,
  Galatians: 6, Ephesians: 6, Philippians: 4, Colossians: 4, "1 Thessalonians": 5, "2 Thessalonians": 3,
  "1 Timothy": 6, "2 Timothy": 4, Titus: 3, Philemon: 1, Hebrews: 13, James: 5, "1 Peter": 5, "2 Peter": 3,
  "1 John": 5, "2 John": 1, "3 John": 1, Jude: 1, Revelation: 22,
};
// Last verse of every chapter the plan splits across days
const LAST_VERSE = {
  "2 Samuel 5": 25, "2 Samuel 6": 23, "1 Kings 15": 34, "1 Kings 16": 34, "2 Kings 18": 37, "2 Kings 19": 37,
  "Psalm 119": 176, "Lamentations 3": 66, "Matthew 8": 34, "Matthew 12": 50, "Luke 2": 52, "Luke 9": 62,
  "Luke 17": 37, "Luke 18": 43, "Luke 19": 48, "John 1": 51, "John 9": 41, "John 10": 42, "Acts 18": 28,
  "Acts 19": 41, "Acts 20": 38, "Acts 21": 40, "Acts 22": 30, "Acts 23": 35,
};
// Chapters the church's plan reads more than once on purpose
const REPEATED = { "Luke 13": 2 };

if (Object.values(CHAPTERS).reduce((a, b) => a + b) !== 1189) fail("The chapter list in this script is damaged");

// 1. One entry per day, in order, on the right date
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
if (readingPlan.length !== 365) fail(`There are ${readingPlan.length} days instead of 365`);
readingPlan.forEach((d, i) => {
  const date = new Date(Date.UTC(2027, 0, i + 1));
  const expected = `${String(date.getUTCDate()).padStart(2, "0")}-${MON[date.getUTCMonth()]}`;
  if (d.dayNumber !== i + 1) fail(`Entry ${i + 1} is numbered ${d.dayNumber}`);
  if (d.date !== expected) fail(`Day ${i + 1} is dated ${d.date}, not ${expected}`);
});

// 2. Real books and chapters, and the same portion in English and Telugu
const whole = {}, part = {}, partDays = {}, telugu = {};
const REF = /^(\d+)(?::(\d+))?(?:-(\d+)(?::(\d+))?)?$/;
const add = (map, key, value) => (map[key] ??= []).push(value);
for (const d of readingPlan) {
  const en = d.english.split(";"), te = d.telugu.split(";");
  if (en.length !== te.length) { fail(`Day ${d.dayNumber}: English and Telugu list a different number of books`); continue; }
  en.forEach((text, i) => {
    const e = text.trim().match(/^((?:[123] )?[A-Za-z ]+?)(?: ([\d:,\- ]+))?$/);
    const t = te[i].trim().match(/^((?:[123] )?[\u0C00-\u0C7F\u200c\u200d ]+?)(?: ([\d:,\- ]+))?$/);
    if (!e || !t) return fail(`Day ${d.dayNumber}: can't read "${text.trim()}" / "${te[i].trim()}"`);
    const [, book, refs = ""] = e;
    if (!CHAPTERS[book]) return fail(`Day ${d.dayNumber}: "${book}" isn't a book of the Bible`);
    if ((t[2] ?? "") !== refs) fail(`Day ${d.dayNumber}: English says "${text.trim()}", Telugu says "${te[i].trim()}"`);
    telugu[book] ??= t[1];
    if (telugu[book] !== t[1]) fail(`Day ${d.dayNumber}: ${book} is "${t[1]}" here but "${telugu[book]}" elsewhere`);
    if (!refs) {
      if (CHAPTERS[book] !== 1) fail(`Day ${d.dayNumber}: ${book} has no chapter`);
      return add(whole, `${book} 1`, d.dayNumber);
    }
    for (const ref of refs.split(",")) {
      const m = ref.trim().match(REF);
      if (!m) { fail(`Day ${d.dayNumber}: can't read "${ref.trim()}"`); continue; }
      const [c, v, c2, v2] = m.slice(1).map(n => (n ? Number(n) : undefined));
      if (v && c2 && !v2) { add(part, `${book} ${c}`, [v, c2]); add(partDays, `${book} ${c}`, d.dayNumber); continue; }
      if (v) { fail(`Day ${d.dayNumber}: can't check "${ref.trim()}"`); continue; }
      const end = c2 ?? c;
      if (end < c) fail(`Day ${d.dayNumber}: "${ref.trim()}" runs backwards`);
      if (end > CHAPTERS[book]) fail(`Day ${d.dayNumber}: ${book} has no chapter ${end}`);
      for (let n = c; n <= (v2 ? end - 1 : end); n++) add(whole, `${book} ${n}`, d.dayNumber);
      if (v2) { add(part, `${book} ${end}`, [1, v2]); add(partDays, `${book} ${end}`, d.dayNumber); }
    }
  });
}
const names = Object.values(telugu);
if (new Set(names).size !== names.length) fail("Two books share the same Telugu name");

// 3. Every chapter is read, none is repeated by accident, and split chapters join up verse by verse
for (const [book, count] of Object.entries(CHAPTERS)) {
  for (let n = 1; n <= count; n++) {
    const key = `${book} ${n}`, days = whole[key] ?? [], pieces = (part[key] ?? []).sort((a, b) => a[0] - b[0]);
    if (!days.length && !pieces.length) fail(`${key} is never read`);
    if (days.length && pieces.length) fail(`${key} is read whole and also in part`);
    if (days.length > 1 && REPEATED[key] !== days.length) fail(`${key} is read on days ${days.join(" and ")}`);
    if (pieces.length) {
      let next = 1;
      for (const [from, to] of pieces) {
        if (from !== next) fail(`${key}: verses jump from ${next - 1} to ${from}`);
        next = to + 1;
      }
      if (next - 1 !== LAST_VERSE[key]) fail(`${key} stops at verse ${next - 1}, but the last is ${LAST_VERSE[key] ?? "unknown"}`);
    }
  }
}

// 4. The app's own logic: dates lead to the right day, the shelf holds every day, and formatting keeps the numbers
for (const year of [2027, 2028, 2032, 2100]) {
  for (let t = new Date(year, 0, 1); t.getFullYear() === year; t.setDate(t.getDate() + 1)) {
    for (const [h, m, s] of [[0, 0, 0], [0, 30, 0], [12, 0, 0], [23, 59, 59]]) {
      const now = new Date(year, t.getMonth(), t.getDate(), h, m, s);
      const date = now.getMonth() === 1 && now.getDate() === 29 ? "28-Feb" : `${String(now.getDate()).padStart(2, "0")}-${MON[now.getMonth()]}`;
      const got = readingPlan[dayForDate(now) - 1]?.date;
      if (got !== date) fail(`${now.toString()} opens ${got}, not ${date}`);
    }
  }
}
if (books.length !== 66) fail(`The shelf has ${books.length} books`);
for (const b of books) {
  const name = b.name === "Psalms" ? "Psalm" : b.name;
  const days = readingPlan.filter(d => d.english.split(";").some(p => p.trim() === name || (p.trim().startsWith(`${name} `) && /^\d/.test(p.trim().slice(name.length + 1))))).map(d => d.dayNumber);
  if (!days.length || days.join() !== b.days.join()) fail(`The shelf has the wrong days for ${b.name}`);
  if (b.chapters !== CHAPTERS[name]) fail(`The shelf has the wrong chapter count for ${b.name}`);
  if (b.telugu !== telugu[name]) fail(`The shelf has the wrong Telugu name for ${b.name}`);
}
// Chapter counts on the shelf: nothing at the start, everything at the end, and each day adds what it should
{
  const all = books.reduce((n, b) => n + chaptersRead(b, () => true), 0);
  const none = books.reduce((n, b) => n + chaptersRead(b, () => false), 0);
  if (all !== 1189) fail(`Finishing the plan counts ${all} chapters instead of 1,189`);
  if (none !== 0) fail(`The shelf counts ${none} chapters before anything is read`);
  for (const b of books) {
    if (chaptersRead(b, () => true) !== b.chapters) fail(`${b.name} can't reach 100%`);
    const days = new Set(b.days);
    if (chaptersRead(b, d => !days.has(d)) !== 0) fail(`${b.name} counts chapters from days that don't include it`);
  }
  // Read in order, the running total must match an independent count taken from the lists above
  for (const upTo of [1, 29, 60, 121, 152, 209, 282, 301, 345, 364]) {
    const isRead = d => d <= upTo;
    for (const b of books) {
      const name = b.name === "Psalms" ? "Psalm" : b.name;
      let want = 0;
      for (let n = 1; n <= b.chapters; n++) {
        const key = `${name} ${n}`, pieces = partDays[key] ?? [];
        if ((whole[key] ?? []).some(isRead) || (pieces.length && pieces.every(isRead))) want++;
      }
      const got = chaptersRead(b, isRead);
      if (got !== want) fail(`After day ${upTo}, ${b.name} shows ${got} chapters instead of ${want}`);
    }
  }
  if (percentRead(0, 50) !== 0 || percentRead(1, 150) !== 1 || percentRead(149, 150) !== 99 || percentRead(50, 50) !== 100) fail("Percentages are wrong");
}
for (const d of readingPlan) {
  for (const text of [d.english, d.telugu]) {
    const back = range(text).replace(/\u2060/g, "").replace(/–/g, "-").replace(/\u00a0/g, " ");
    if (back !== text) fail(`Day ${d.dayNumber} changes when it's shown: "${text}" becomes "${back}"`);
  }
}

// 5. Identical to the plan the church approved
const rows = readingPlan.map(d => [d.dayNumber, d.date, d.english, d.telugu]);
const fingerprint = createHash("sha256").update(JSON.stringify(rows)).digest("hex");
const approving = process.argv.includes("--approve");
if (!approving) {
  if (!existsSync(APPROVED)) fail("There's no approved plan to compare with");
  else {
    const saved = JSON.parse(readFileSync(APPROVED, "utf8"));
    if (createHash("sha256").update(JSON.stringify(saved.rows)).digest("hex") !== saved.fingerprint) fail("The approved plan file has been altered by hand");
    if (saved.fingerprint !== fingerprint) {
      fail("The plan is different from the approved one. If that's intended, run: npm run check:plan -- --approve");
      for (let i = 0; i < Math.max(rows.length, saved.rows.length); i++) {
        if (JSON.stringify(rows[i]) !== JSON.stringify(saved.rows[i])) fail(`  approved: ${saved.rows[i]?.join(" | ")}\n      now:      ${rows[i]?.join(" | ")}`);
      }
    }
  }
}

if (problems.length) {
  console.error(`\nReading plan check FAILED (${problems.length}). Nothing will be published.\n`);
  for (const p of problems.slice(0, 40)) console.error(`  - ${p}`);
  process.exit(1);
}
if (approving) writeFileSync(APPROVED, JSON.stringify({ fingerprint, rows }, null, 1) + "\n");
console.log(`Reading plan OK: 365 days, 66 books, 1,189 chapters, English and Telugu match${approving ? ". Approved." : ", same as approved."}`);
