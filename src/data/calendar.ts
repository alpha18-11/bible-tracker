import { readingPlan } from "./readingPlan";

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const monthOf = (date: string) => MONTHS.findIndex(m => m.startsWith(date.split("-")[1]));

/** Day 32 -> "1 February" */
export const dateOf = (day: number) => {
  const { date } = readingPlan[day - 1];
  return `${Number(date.split("-")[0])} ${MONTHS[monthOf(date)]}`;
};

/** "2 Kings 4-7" -> "2 Kings 4–7", with the number and the range kept on one line */
export const range = (text: string) =>
  text
    .replace(/(\d)\s*-\s*(\d)/g, "$1\u2060–\u2060$2")
    .replace(/(^|; )([123]) (?=\D)/g, "$1$2\u00a0");

/**
 * The plan day for a calendar date. Worked out from the month and day, never by counting
 * days from 1 January, so leap years can't shift it. 29 February stays on the 28th.
 */
export const dayForDate = (now: Date) => {
  const month = readingPlan.filter(d => monthOf(d.date) === now.getMonth());
  return month[Math.min(now.getDate(), month.length) - 1].dayNumber;
};
