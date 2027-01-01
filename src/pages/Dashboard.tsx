import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useNow } from "@/hooks/useNow";
import { useReadingProgress } from "@/hooks/useReadingProgress";
import { readingPlan } from "@/data/readingPlan";
import { bookForDay } from "@/data/books";
import { MONTHS, dateOf, dayForDate, monthOf, range } from "@/data/calendar";
import YearRing from "@/components/YearRing";
import AppHeader from "@/components/AppHeader";
import BookShelf from "@/components/BookShelf";
import OpenBible from "@/components/OpenBible";
import SiteFooter from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";

const planByMonth = MONTHS.map((_, m) => readingPlan.filter(d => monthOf(d.date) === m));

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-8">
        <h1 className="text-3xl">{title}</h1>
        <div className="mt-3 max-w-[56ch] text-lg leading-relaxed text-muted-foreground">{children}</div>
      </main>
    </div>
  );
}

function Loading() {
  return (
    <div className="min-h-screen" role="status" aria-label="Loading your reading plan">
      <AppHeader />
      <div className="stage h-[32rem]" />
      <div className="mx-auto -mt-28 max-w-[80rem] px-4 pb-20 sm:px-8">
        <div className="sheet h-80" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { profileStatus, profile, isAdmin, isApproved, isPending } = useAuth();
  const { progress, markComplete, markIncomplete, completedCount, missedDays, isLoading } = useReadingProgress();

  const now = useNow();
  const year = now.getFullYear();
  const [currentMonth, setCurrentMonth] = useState(now.getMonth());
  const [catchingUp, setCatchingUp] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  // Bumping the key replays the page-turn
  const [turn, setTurn] = useState({ key: 0, back: false });
  const planRef = useRef<HTMLElement>(null);
  const portionRef = useRef<HTMLElement>(null);

  if (profileStatus === "loading") return <Loading />;

  if (profileStatus === "error") {
    return (
      <Notice title="Your reading plan didn't load">
        <p>Check your internet connection, then try again.</p>
        <Button className="mt-6 h-11 text-base" onClick={() => window.location.reload()}>Try again</Button>
      </Notice>
    );
  }

  if (profileStatus === "missing") {
    return (
      <Notice title="No reading plan on this account">
        {isAdmin ? (
          <p>
            This account manages readers but doesn't track its own reading. Go to{" "}
            <Link to="/admin" className="font-medium text-primary underline underline-offset-4">Readers</Link>.
          </p>
        ) : (
          <p>Ask a church admin to set up your account.</p>
        )}
      </Notice>
    );
  }

  if (isPending) {
    return (
      <Notice title="Waiting for approval">
        <p>
          A church admin needs to approve your account, {profile?.full_name}. Your reading plan will be
          here once they do.
        </p>
        <Button className="mt-6 h-11 text-base" onClick={() => window.location.reload()}>Check again</Button>
      </Notice>
    );
  }

  if (!isApproved) {
    return (
      <Notice title="This account wasn't approved">
        <p>If you think that's a mistake, ask a church admin to approve {profile?.email}.</p>
      </Notice>
    );
  }

  const today = readingPlan[dayForDate(now) - 1];
  // null follows today, so the page still moves on at midnight
  const shown = readingPlan[(picked ?? today.dayNumber) - 1];
  const isToday = shown.dayNumber === today.dayNumber;
  const shownRead = progress.has(shown.dayNumber);
  const show = (n: number) => {
    setPicked(n === today.dayNumber ? null : Math.min(365, Math.max(1, n)));
    // On phones the dates sit below the portion, so bring it back into view
    const portion = portionRef.current;
    if (portion && portion.getBoundingClientRect().top < 64) portion.scrollIntoView({ block: "start" });
  };
  const shownDate = new Date(year, monthOf(shown.date), Number(shown.date.split("-")[0]));
  const behind = missedDays.length;

  const rows = catchingUp ? readingPlan.filter(d => missedDays.includes(d.dayNumber)) : planByMonth[currentMonth];
  const readInView = rows.filter(d => progress.has(d.dayNumber)).length;
  const half = Math.ceil(rows.length / 2);
  const pages = [rows.slice(0, half), rows.slice(half)];

  const openMonth = (m: number) => {
    if (m !== currentMonth || catchingUp) {
      setTurn(t => ({ key: t.key + 1, back: m < currentMonth }));
    }
    setCatchingUp(false);
    setCurrentMonth(m);
  };

  const dayOf = (n: number) => readingPlan[n - 1];
  const openDay = (n: number) => {
    openMonth(monthOf(dayOf(n).date));
    // Wait for the new month to be on the page before moving to the day
    setTimeout(() => {
      const box = document.getElementById(`day-${n}`);
      box?.scrollIntoView({ block: "center" });
      box?.focus({ preventScroll: true });
    }, 0);
  };

  // Seven days at a time, starting from the week around today, so dates don't move when one is chosen
  const first = today.dayNumber - 3;
  const from = Math.min(Math.max(first + Math.floor((shown.dayNumber - first) / 7) * 7, 1), 359);
  const week = readingPlan.slice(from - 1, from + 6);
  const shownBook = bookForDay(shown.dayNumber);
  const parts = shown.english.split(";").map(p => p.trim());

  const toggle = (day: number, read: boolean) => (read ? markComplete(day) : markIncomplete(day));

  return (
    <div className="min-h-screen">
      <AppHeader />

      <main>
        <div className="stage relative overflow-hidden" style={{ "--light": "76% 50%" } as React.CSSProperties}>
          <div className="relative mx-auto max-w-[80rem] px-4 pb-[21.5rem] pt-8 sm:px-8 sm:pb-64 sm:pt-16 lg:pb-60">
            {profile?.full_name?.trim() && (
              <p className="mb-5 text-2xl font-semibold leading-tight [overflow-wrap:anywhere] sm:mb-7 sm:text-3xl">
                Welcome, {profile.full_name.trim()}
              </p>
            )}
            <h1 className="display text-[clamp(4.4rem,14.2vw,12.5rem)] uppercase">
              Read the <br className="sm:hidden" />
              Bible <br className="hidden sm:inline" />
              in <br className="sm:hidden" />
              <span className="text-[var(--gold)]">one year</span>
            </h1>
            <OpenBible
              complete={completedCount / 365}
              className="pointer-events-none absolute -bottom-2 -right-12 w-[22rem] sm:-right-10 sm:bottom-auto sm:top-44 sm:w-[32rem] lg:-right-2 lg:top-36 lg:w-[44rem]"
            />
          </div>
        </div>

        <div className="night">
        <div className="relative mx-auto max-w-[80rem] px-4 sm:px-8">
          <div className="sheet grid relative -top-28 -mb-28 sm:-top-36 sm:-mb-36 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <section ref={portionRef} aria-labelledby="today" className="scroll-mt-20 flex flex-col items-start p-5 sm:p-10">
              <div className="flex w-full items-center justify-between gap-3">
                <h2 id="today" aria-live="polite" className={cn("text-lg font-semibold", isToday && "text-ribbon")}>
                  {isToday
                    ? `Today, ${now.getDate()} ${MONTHS[now.getMonth()]}`
                    : `${shownDate.toLocaleDateString("en-IN", { weekday: "long" })}, ${dateOf(shown.dayNumber)}`}
                </h2>
                <div className="-mr-2 flex shrink-0">
                  <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Previous day" disabled={shown.dayNumber === 1} onClick={() => show(shown.dayNumber - 1)}>
                    <ChevronLeft className="!size-6" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Next day" disabled={shown.dayNumber === 365} onClick={() => show(shown.dayNumber + 1)}>
                    <ChevronRight className="!size-6" />
                  </Button>
                </div>
              </div>
              <p
                className={cn(
                  "mt-2 font-serif font-bold leading-[1.08]",
                  parts.length > 1 || shown.english.length > 18 ? "text-3xl sm:text-4xl" : "text-5xl sm:text-[4rem]",
                )}
              >
                {parts.map(p => <span key={p} className="block">{range(p)}</span>)}
              </p>
              <p lang="te" className="mt-2 text-xl leading-relaxed text-muted-foreground sm:text-2xl sm:leading-relaxed">
                {range(shown.telugu)}
              </p>
              <p className="mt-4 text-lg">
                {shownBook.days.length === 1
                  ? `All of ${shownBook.name} in one reading`
                  : `${shownBook.name}, reading ${shownBook.days.indexOf(shown.dayNumber) + 1} of ${shownBook.days.length}`}
              </p>
              <div className="mt-auto flex w-full flex-wrap gap-3 pt-7">
                <Button
                  aria-pressed={shownRead}
                  disabled={isLoading}
                  onClick={() => toggle(shown.dayNumber, !shownRead)}
                  className={cn("h-14 w-full text-lg font-semibold sm:w-64", shownRead && "gilt text-[#0a1430] hover:brightness-105")}
                >
                  {shownRead ? <><Check /> {isToday ? "Read today" : "Read"}</> : "Mark as read"}
                </Button>
                {!isToday && (
                  <Button variant="outline" className="h-14 w-full text-lg sm:w-auto sm:px-6" onClick={() => show(today.dayNumber)}>
                    Back to today
                  </Button>
                )}
              </div>
            </section>

            <div className="border-t p-5 sm:p-10 lg:border-l lg:border-t-0">
              <section aria-labelledby="week">
                <div className="flex items-center justify-between gap-3">
                  <h2 id="week" className="text-lg font-semibold">Choose a day</h2>
                  <input
                    type="date"
                    aria-label="Go to a date"
                    min={`${year}-01-01`}
                    max={`${year}-12-31`}
                    value={`${year}-${String(shownDate.getMonth() + 1).padStart(2, "0")}-${String(shownDate.getDate()).padStart(2, "0")}`}
                    onChange={e => {
                      const [y, m, d] = e.target.value.split("-").map(Number);
                      if (y === year) show(dayForDate(new Date(y, m - 1, d)));
                    }}
                    className="h-11 rounded-full border border-input bg-transparent px-4 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
                <ul className="mt-4 grid grid-cols-7 gap-1 sm:gap-2">
                  {week.map(d => {
                    const read = progress.has(d.dayNumber);
                    const open = d.dayNumber === shown.dayNumber;
                    const date = new Date(year, monthOf(d.date), Number(d.date.split("-")[0]));
                    return (
                      <li key={d.dayNumber}>
                        <button
                          type="button"
                          aria-pressed={open}
                          aria-label={`${dateOf(d.dayNumber)}, ${range(d.english)}, ${read ? "read" : "not read"}`}
                          onClick={() => show(d.dayNumber)}
                          className={cn(
                            "flex h-20 w-full flex-col items-center justify-center rounded-lg border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                            read ? "gilt border-[#9a6a14] text-[#0a1430]" : "border-input hover:bg-accent",
                            d.dayNumber === today.dayNumber && "border-ribbon text-ribbon",
                            open && "ring-2 ring-foreground ring-offset-2 ring-offset-card",
                          )}
                        >
                          <span className="text-sm leading-none">{date.toLocaleDateString("en-IN", { weekday: "short" })}</span>
                          <span className="mt-1.5 text-2xl font-bold leading-none tabular-nums">{date.getDate()}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section aria-labelledby="progress" className="mt-9">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-5 sm:gap-x-8">
                  <YearRing
                    isRead={d => progress.has(d)}
                    today={today.dayNumber}
                    rest="hsl(217 32% 72%)"
                    className="year-ring w-36 shrink-0 sm:w-48"
                  >
                    <span aria-hidden className="display text-4xl sm:text-5xl">{completedCount}</span>
                  </YearRing>
                  <div className="min-w-0 flex-1 basis-32 sm:basis-40">
                    <h2 id="progress" className="text-2xl leading-tight">{completedCount} of 365 days read</h2>
                    {!isLoading && (
                      <p className="mt-1 text-lg text-muted-foreground">
                        {completedCount >= 365
                          ? "You've read the whole Bible this year."
                          : behind === 0
                            ? "You're up to date."
                            : `You have ${plural(behind, "day")} to catch up on.`}
                      </p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {(behind > 0 || catchingUp) && (
                        <Button
                          variant="outline"
                          className="h-11 text-base max-sm:px-3"
                          onClick={() => {
                            setTurn(t => ({ key: t.key + 1, back: !catchingUp }));
                            setCatchingUp(v => !v);
                            if (!catchingUp) planRef.current?.scrollIntoView({ block: "start" });
                          }}
                        >
                          {catchingUp ? `Back to ${MONTHS[currentMonth]}` : "Show missed days"}
                        </Button>
                      )}
                      <Button variant="outline" className="h-11 text-base max-sm:px-3" onClick={() => planRef.current?.scrollIntoView({ block: "start" })}>
                        See the full plan
                      </Button>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
        <BookShelf
          progress={progress}
          today={today.dayNumber}
          onOpenDay={openDay}
          title={<>66 books, <span className="text-[var(--gold)]">one shelf</span></>}
        />
        </div>

        <div className="night pt-10">
        <div className="horizon">
        <section ref={planRef} aria-labelledby="plan" className="mx-auto max-w-[80rem] scroll-mt-16 px-4 pb-20 pt-20 sm:px-8 sm:pb-28 sm:pt-32">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
            <h2 id="plan" className="display text-[3.5rem] uppercase sm:text-[7rem]">
              {catchingUp ? "Missed days" : MONTHS[currentMonth]}
            </h2>
            <p className="text-lg text-muted-foreground">
              {catchingUp ? plural(rows.length, "day") : `${readInView} of ${rows.length} days read`}
            </p>
          </div>
          <nav aria-label="Months" className="grid grid-cols-6 gap-px overflow-hidden rounded-t-[1.25rem] sm:grid-cols-12">
            {planByMonth.map((days, m) => {
              const read = days.filter(d => progress.has(d.dayNumber)).length;
              const active = !catchingUp && m === currentMonth;
              return (
                <button
                  key={m}
                  type="button"
                  aria-current={active ? "true" : undefined}
                  aria-label={`${MONTHS[m]}, ${read} of ${days.length} days read`}
                  onClick={() => openMonth(m)}
                  className={cn(
                    "relative h-12 pt-[0.2em] text-base focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "bg-foreground font-semibold text-background" : "bg-secondary hover:bg-accent",
                  )}
                >
                  {MONTHS[m].slice(0, 3)}
                  <span
                    aria-hidden
                    className={cn("absolute bottom-0 left-0 h-1 transition-[width] duration-300", active ? "bg-[#e8b94f]" : "bg-[#b97f1a]")}
                    style={{ width: `${(read / days.length) * 100}%` }}
                  />
                </button>
              );
            })}
          </nav>

          <div className="book">
            <div className="grid md:grid-cols-2">
              {pages.map((page, side) => (
                <div
                  key={side}
                  className={cn("leaf px-4 sm:px-8 md:min-h-[32rem] md:py-5", side === 0 ? "leaf-left pt-3 md:pr-10" : "leaf-right pb-3 md:pl-10")}
                >
                  {side === 0 && rows.length === 0 && (
                    <p className="py-6 text-lg">You've caught up on every day so far.</p>
                  )}

                  <ul>
                    {page.map(day => {
                      const read = progress.has(day.dayNumber);
                      const isToday = day.dayNumber === today.dayNumber;
                      const id = `day-${day.dayNumber}`;
                      const date = new Date(year, monthOf(day.date), Number(day.date.split("-")[0]));

                      return (
                        <li key={day.dayNumber} className={cn("border-b", side === 1 ? "last:border-b-0" : "md:last:border-b-0")}>
                          <label
                            htmlFor={id}
                            className="grid cursor-pointer grid-cols-[3rem_minmax(0,1fr)_1.5rem] items-center gap-x-4 py-2.5"
                          >
                            <span className={cn("leading-none", isToday ? "text-ribbon" : read && "text-muted-foreground")}>
                              <span className="block text-[1.75rem] font-bold leading-none tabular-nums">{date.getDate()}</span>
                              <span className="block text-sm leading-tight">
                                {isToday
                                  ? "Today"
                                  : date.toLocaleDateString("en-IN", catchingUp ? { month: "short" } : { weekday: "short" })}
                              </span>
                            </span>
                            <span className={cn("min-w-0", read && "text-muted-foreground")}>
                              <span className="block font-serif text-xl leading-snug">{range(day.english)}</span>
                              <span lang="te" className="block text-[0.95rem] leading-snug text-muted-foreground">
                                {range(day.telugu)}
                              </span>
                            </span>
                            <Checkbox
                              id={id}
                              checked={read}
                              disabled={isLoading}
                              onCheckedChange={c => toggle(day.dayNumber, c === true)}
                            />
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
            {turn.key > 0 && (
              <div key={turn.key} aria-hidden className={cn("turning leaf", turn.back ? "back leaf-left" : "leaf-right")} />
            )}
          </div>
        </section>
        </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
