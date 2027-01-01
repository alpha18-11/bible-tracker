import { useState } from "react";
import { books, bookForDay, chaptersRead, percentRead, type Book } from "@/data/books";
import { dateOf } from "@/data/calendar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CLOTH: Record<string, string> = {
  Law: "#2a55c4",
  History: "#1f419b",
  Poetry: "#3a6ad8",
  Prophets: "#27499f",
  Gospels: "#2f5fd0",
  Acts: "#1f419b",
  Letters: "#2850b4",
  Prophecy: "#3a6ad8",
};

interface Props {
  progress: Map<number, boolean>;
  today: number;
  onOpenDay?: (day: number) => void;
  title: React.ReactNode;
  children?: React.ReactNode;
}

/** All 66 books on two shelves. A spine is gilded from the foot up as its readings are done. */
export default function BookShelf({ progress, today, onOpenDay, title, children }: Props) {
  const [picked, setPicked] = useState(() => bookForDay(today).name);
  const book = books.find(b => b.name === picked)!;

  const readOf = (b: Book) => chaptersRead(b, d => progress.has(d));
  const finished = books.filter(b => readOf(b) === b.chapters).length;
  const read = readOf(book);
  const next = book.days.find(d => !progress.has(d));

  return (
    <section aria-labelledby="shelf" className="night overflow-hidden">
      <div className="mx-auto max-w-[80rem] px-4 py-7 sm:px-8 sm:py-14">
        <div className="grid gap-x-16 gap-y-4 sm:gap-y-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-end">
          <div>
            <h2 id="shelf" className="display max-w-[12ch] text-[2.4rem] uppercase sm:text-[5rem]">{title}</h2>
            <p className="mt-1 max-w-[46ch] text-base sm:mt-4 sm:text-lg leading-relaxed text-[#dce8ff]/85">
              {children ?? (
                <>
                  Each spine turns to gold as you read it.{" "}
                  {finished === 0 ? "Choose a book to see where it falls in your year." : `You've finished ${finished} of 66.`}
                </>
              )}
            </p>
          </div>

          <div aria-live="polite" className="border-l-2 border-[var(--gold)] pl-5">
            <p className="text-2xl font-bold leading-tight">
              {book.name}{" "}
              <span lang="te" className="text-xl font-medium text-[#dce8ff]/85">{book.telugu}</span>
            </p>
            <p className="mt-1 text-lg text-[#dce8ff]/85">
              {read} of {book.chapters} {book.chapters === 1 ? "chapter" : "chapters"} read ({percentRead(read, book.chapters)}%)
            </p>
            {next && onOpenDay && (
              <Button
                className="mt-3 h-11 bg-[#dce8ff] text-base font-semibold text-[#0a1430] hover:bg-[#f0f5ff]"
                onClick={() => onOpenDay(next)}
              >
                Go to {dateOf(next)}
              </Button>
            )}
          </div>
        </div>

        {["Old Testament", "New Testament"].map(testament => (
          <div key={testament} className="mt-5 sm:mt-10">
            <div className="-mx-4 overflow-x-auto px-4 pt-4 sm:-mx-8 sm:px-8 lg:mx-0 lg:overflow-visible lg:px-0">
              <div className="min-w-max lg:min-w-0">
                <ul aria-label={testament} className="flex items-end gap-[2px]">
                  {books.filter(b => b.testament === testament).map((b, i, shelf) => {
                    const done = readOf(b);
                    const share = done / b.chapters;
                    const label = `${b.name} (${done}/${b.chapters})`;
                    const on = b.name === picked;
                    const newSection = i > 0 && shelf[i - 1].section !== b.section;
                    return (
                      <li
                        key={b.name}
                        className={cn("w-[1.875rem] shrink-0 lg:w-auto lg:min-w-0 lg:shrink", newSection && "ml-2")}
                        style={{ flexGrow: 1, flexBasis: 0 }}
                      >
                        <span aria-hidden className="mb-1 block h-4 text-center text-[0.8125rem] font-semibold leading-4 tabular-nums text-[var(--gold)] [font-stretch:80%]">
                          {done > 0 && `${percentRead(done, b.chapters)}%`}
                        </span>
                        <button
                          type="button"
                          aria-pressed={on}
                          aria-label={`${b.name}, ${done} of ${b.chapters} chapters read, ${percentRead(done, b.chapters)}%`}
                          onClick={() => setPicked(b.name)}
                          className={cn(
                            "spine relative block h-52 w-full overflow-hidden rounded-t-[3px] transition-[filter] duration-200 hover:brightness-125 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dce8ff]",
                            on && "ring-2 ring-[#dce8ff]",
                          )}
                          style={{ backgroundColor: CLOTH[b.section] }}
                        >
                          <span aria-hidden className="spine-title text-[#e6eeff]">{label}</span>
                          <span aria-hidden className="gilt absolute inset-0 transition-[clip-path] duration-700" style={{ clipPath: `inset(${(1 - share) * 100}% 0 0 0)` }}>
                            <span className="spine-title text-[#0a1430]">{label}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <div aria-hidden className="h-2.5 rounded-b-[2px] bg-[#04091a]" />
              </div>
            </div>
            <h3 className="mt-3 text-lg font-semibold">{testament}</h3>
          </div>
        ))}
      </div>
    </section>
  );
}
