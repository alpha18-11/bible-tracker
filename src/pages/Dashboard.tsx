import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useNow } from "@/hooks/useNow";
import { useReadingProgress } from "@/hooks/useReadingProgress";
import { readingPlan } from "@/data/readingPlan";
import { MONTHS, dateOf, dayForDate, monthOf, range } from "@/data/calendar";
import AppHeader from "@/components/AppHeader";
import BookShelf from "@/components/BookShelf";
import BottomNav from "@/components/BottomNav";
import OpenBible from "@/components/OpenBible";
import SiteFooter from "@/components/SiteFooter";
import YearRing from "@/components/YearRing";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { Check, ChevronLeft, ChevronRight, LogOut, Users } from "lucide-react";

const SHELF_TITLE = <>66 books, <span className="text-[var(--gold)]">one shelf</span></>;
const VIEWS = ["plan", "progress", "more"];

const planByMonth = MONTHS.map((_, m) => readingPlan.filter(d => monthOf(d.date) === m));

/** Whole weeks, Sunday to Saturday, that cover a month */
const calendarDays = (year: number, month: number) => {
  const lead = new Date(year, month, 1).getDay();
  const length = new Date(year, month + 1, 0).getDate();
  const cells = Math.ceil((lead + length) / 7) * 7;
  return Array.from({ length: cells }, (_, i) => new Date(year, month, i - lead + 1));
};
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  const { isAdmin, signOut } = useAuth();
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-8">
        <h1 className="text-3xl">{title}</h1>
        <div className="mt-3 max-w-[56ch] text-lg leading-relaxed text-muted-foreground">{children}</div>
        {isAdmin && (
          <Button variant="outline" className="mt-8 h-11 text-base md:hidden" onClick={signOut}>
            <LogOut /> Sign out
          </Button>
        )}
      </main>
    </div>
  );
}

function Loading() {
  return (
    <div className="stage min-h-screen" role="status" aria-label="Loading your reading plan">
      <AppHeader />
      <div className="mx-auto max-w-[80rem] space-y-3 px-3 pt-16 sm:px-8">
        <div className="sheet h-32" />
        <div className="sheet h-28" />
        <div className="sheet h-64" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { profileStatus, profile, isAdmin, isApproved, isPending, signOut } = useAuth();
  const { progress, markComplete, markIncomplete, completedCount, missedDays, isLoading } = useReadingProgress();

  const { view } = useParams();
  const navigate = useNavigate();
  const now = useNow();
  const year = now.getFullYear();
  const [currentMonth, setCurrentMonth] = useState(now.getMonth());
  const [catchingUp, setCatchingUp] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  // Bumping the key replays the page-turn
  const [turn, setTurn] = useState({ key: 0, back: false });
  const target = useRef<number | null>(null);

  useEffect(() => setCurrentMonth(now.getMonth()), [now]);

  // Each tab opens at its top, unless a day was asked for
  useEffect(() => {
    const day = target.current;
    target.current = null;
    const box = day && document.getElementById(`day-${day}`);
    if (box) {
      box.scrollIntoView({ block: "center" });
      box.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [view]);

  if (view && !VIEWS.includes(view)) return <Navigate to="/" replace />;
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
  const shownDate = new Date(year, monthOf(shown.date), Number(shown.date.split("-")[0]));
  const parts = shown.english.split(";").map(p => p.trim());
  const behind = missedDays.length;
  const percent = (completedCount / 365) * 100;

  const show = (n: number) => {
    const day = Math.min(365, Math.max(1, n));
    setPicked(day === today.dayNumber ? null : day);
    setCatchingUp(false);
    setCurrentMonth(monthOf(readingPlan[day - 1].date));
  };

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

  const openDay = (n: number) => {
    target.current = n;
    openMonth(monthOf(readingPlan[n - 1].date));
    navigate("/plan");
  };

  const openMissed = () => {
    setCatchingUp(true);
    navigate("/plan");
  };

  const toggle = (day: number, read: boolean) => (read ? markComplete(day) : markIncomplete(day));

  if (view === "plan") {
    return (
      <div className="min-h-screen pb-14 md:pb-0">
        <AppHeader />
        <main className="mx-auto max-w-[80rem] px-3 py-4 sm:px-8 sm:py-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-1 sm:mb-5">
            <h1 id="plan" className="display pt-1 text-4xl uppercase sm:text-6xl">{catchingUp ? "Missed days" : MONTHS[currentMonth]}</h1>
            <p className="text-base text-muted-foreground sm:text-lg">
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
        </main>
        <SiteFooter />
        <BottomNav />
      </div>
    );
  }

  if (view === "progress") {
    return (
      <div className="night min-h-screen pb-14 md:pb-0">
        <AppHeader />
        <main>
          <h1 className="sr-only">Progress</h1>
          <section aria-label="Your year" className="mx-auto flex max-w-[80rem] items-center gap-5 px-4 pt-6 sm:gap-12 sm:px-8 sm:pt-12">
            <YearRing isRead={d => progress.has(d)} today={today.dayNumber} rest="rgb(143 176 255 / 0.3)" className="ring-glow w-32 shrink-0 sm:w-64">
              <span aria-hidden className="display pt-1 text-4xl sm:text-7xl">{completedCount}</span>
            </YearRing>
            <div className="min-w-0">
              <p className="text-xl font-bold leading-tight sm:text-4xl">{completedCount} of 365 days read</p>
              <p className="mt-1 text-base text-[#dce8ff]/85 sm:mt-2 sm:text-xl">
                {behind === 0 ? "You're up to date." : `You have ${plural(behind, "day")} to catch up on.`}
              </p>
              {behind > 0 && (
                <Button className="mt-3 h-11 bg-[#dce8ff] text-base font-semibold text-[#0a1430] hover:bg-[#f0f5ff]" onClick={openMissed}>
                  Show missed days
                </Button>
              )}
            </div>
          </section>
          <BookShelf
            progress={progress}
            today={today.dayNumber}
            onOpenDay={openDay}
            title={SHELF_TITLE}
          />
        </main>
        <SiteFooter />
        <BottomNav />
      </div>
    );
  }

  if (view === "more") {
    return (
      <div className="min-h-screen pb-14 md:pb-0">
        <AppHeader />
        <main className="mx-auto max-w-2xl px-4 py-6 sm:px-8 sm:py-10">
          <h1 className="text-2xl [overflow-wrap:anywhere]">{profile?.full_name}</h1>
          <p className="text-muted-foreground [overflow-wrap:anywhere]">{profile?.email}</p>
          <ul className="mt-5 border-t text-lg">
            {isAdmin && (
              <li className="border-b">
                <Link to="/admin" className="flex h-14 items-center gap-3 hover:underline hover:underline-offset-4">
                  <Users aria-hidden className="h-5 w-5" /> Readers
                </Link>
              </li>
            )}
            <li className="border-b">
              <button type="button" onClick={signOut} className="flex h-14 w-full items-center gap-3 text-left hover:underline hover:underline-offset-4">
                <LogOut aria-hidden className="h-5 w-5" /> Sign out
              </button>
            </li>
          </ul>
        </main>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="night pb-14 md:pb-0">
      <AppHeader />
      <main>
      {/* Everything for today fits the first screen: 3.5rem of header and 3.5rem of menu are taken off */}
      <div className="stage flex min-h-[calc(100dvh-7rem)] flex-col md:min-h-0" style={{ "--light": "80% 8%" } as React.CSSProperties}>
      <div id="home" className="relative mx-auto flex w-full max-w-[80rem] flex-1 flex-col px-3 pb-2 sm:px-8 sm:pb-8">
        <OpenBible
          complete={completedCount / 365}
          className="pointer-events-none absolute right-0 top-0 w-[6rem] sm:right-8 sm:w-40 lg:top-1 lg:w-60"
        />
        <h1 className="display relative whitespace-nowrap pb-1 pt-3 text-[clamp(1.6rem,7.8vw,2.3rem)] uppercase sm:pb-5 sm:pt-10 sm:text-6xl lg:pb-6 lg:pt-10 lg:text-[5rem]">
          Read the Bible
          <br className="sm:hidden" /> in <span className="text-[var(--gold)]">one year</span>
        </h1>

        <div className="relative flex flex-1 flex-col gap-2 sm:gap-4 lg:grid lg:max-h-[30rem] lg:grid-cols-2 lg:grid-rows-[1fr_auto] lg:gap-5">
          <section aria-labelledby="today" className="card flex flex-wrap items-end gap-x-4 gap-y-1 px-3.5 py-3 sm:gap-y-3 sm:p-6 lg:p-8">
            <div className="flex w-full items-center justify-between gap-2 lg:self-start">
              <h2 id="today" aria-live="polite" className={cn("text-base font-semibold leading-none sm:text-lg", isToday && "text-ribbon")}>
                {isToday
                  ? `Today, ${now.getDate()} ${MONTHS[now.getMonth()]}`
                  : `${shownDate.toLocaleDateString("en-IN", { weekday: "long" })}, ${dateOf(shown.dayNumber)}`}
              </h2>
              <div className="-my-2 -mr-2 flex shrink-0 items-center">
                {!isToday && (
                  <Button variant="ghost" className="h-10 px-3 text-base text-primary" aria-label="Back to today" onClick={() => show(today.dayNumber)}>
                    Today
                  </Button>
                )}
                <Button variant="ghost" size="icon" aria-label="Previous day" disabled={shown.dayNumber === 1} onClick={() => show(shown.dayNumber - 1)}>
                  <ChevronLeft className="!size-6" />
                </Button>
                <Button variant="ghost" size="icon" aria-label="Next day" disabled={shown.dayNumber === 365} onClick={() => show(shown.dayNumber + 1)}>
                  <ChevronRight className="!size-6" />
                </Button>
              </div>
            </div>
            <div className="min-w-[9rem] flex-1">
              <p className={cn("font-serif font-bold leading-[1.1]", shown.english.length > 18 ? "text-lg leading-[1.15] sm:text-3xl" : "text-[1.85rem] sm:text-5xl lg:text-6xl")}>
                {parts.map(p => <span key={p} className="block">{range(p)}</span>)}
              </p>
              <p lang="te" className="text-base leading-snug text-muted-foreground sm:mt-1 sm:text-xl lg:text-2xl">{range(shown.telugu)}</p>
            </div>
            <Button
              aria-pressed={shownRead}
              disabled={isLoading}
              onClick={() => toggle(shown.dayNumber, !shownRead)}
              className={cn("h-12 shrink-0 px-5 text-base font-semibold sm:h-14 sm:px-8 sm:text-lg", shownRead && "gilt text-[#0a1430] hover:brightness-105")}
            >
              {shownRead ? <><Check /> Read</> : "Mark as read"}
            </Button>
          </section>

          <section aria-labelledby="progress" className="card px-3.5 py-3 sm:p-6 lg:p-8">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="progress" className="text-base leading-none sm:text-lg">My progress</h2>
              <p className="leading-none"><strong>{completedCount}</strong> of 365 days <span className="text-muted-foreground">({percent.toFixed(1)}%)</span></p>
            </div>
            <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
              <div className="gilt h-full min-w-2 rounded-full transition-[width] duration-500" style={{ width: `${percent}%` }} />
            </div>
            {behind > 0 && (
              <button
                type="button"
                onClick={openMissed}
                className="-mb-2 mt-0.5 min-h-8 rounded-sm text-base font-medium text-ribbon underline decoration-1 underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Show {plural(behind, "missed day")}
              </button>
            )}
          </section>

          <section aria-labelledby="month" className="card flex min-h-0 flex-1 flex-col px-3.5 py-3 sm:p-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:p-8">
            <div className="flex items-center justify-between gap-2">
              <h2 id="month" aria-live="polite" className="text-lg leading-none sm:text-2xl">
                {MONTHS[currentMonth]}{" "}
                <span className="text-sm font-normal text-muted-foreground sm:text-lg">
                  {planByMonth[currentMonth].filter(d => progress.has(d.dayNumber)).length} of {planByMonth[currentMonth].length} read
                </span>
              </h2>
              <div className="-my-1.5 -mr-2 flex">
                <Button variant="ghost" size="icon" aria-label="Previous month" disabled={currentMonth === 0} onClick={() => setCurrentMonth(m => m - 1)}>
                  <ChevronLeft className="!size-6" />
                </Button>
                <Button variant="ghost" size="icon" aria-label="Next month" disabled={currentMonth === 11} onClick={() => setCurrentMonth(m => m + 1)}>
                  <ChevronRight className="!size-6" />
                </Button>
              </div>
            </div>
            <div aria-hidden className="mt-1.5 grid grid-cols-7 gap-1 text-center text-sm font-semibold leading-tight sm:mt-4 sm:gap-2 sm:text-base">
              {["S", "M", "T", "W", "T", "F", "S"].map((letter, k) => (
                <span key={k} className={k === 0 ? "text-ribbon" : "text-muted-foreground"}>{letter}</span>
              ))}
            </div>
            <ul className="mt-0.5 grid flex-1 auto-rows-fr grid-cols-7 gap-x-1 gap-y-0.5 sm:mt-2 sm:gap-2">
              {calendarDays(year, currentMonth).map(date => {
                const day = date.getDate();
                const sunday = date.getDay() === 0;
                const inMonth = date.getMonth() === currentMonth;
                const cell = "relative flex h-full w-full items-center justify-center rounded-lg pt-[0.15em] text-base tabular-nums sm:text-xl";

                // The plan covers one year (and has no 29 February), so these dates are only there to complete the week
                if (date.getFullYear() !== year || (date.getMonth() === 1 && day === 29)) {
                  return (
                    <li key={date.toDateString()} className="min-h-6 sm:min-h-[2.75rem]">
                      <span className={cn(cell, "text-muted-foreground")}>{day}</span>
                    </li>
                  );
                }

                const d = readingPlan[dayForDate(date) - 1];
                const read = progress.has(d.dayNumber);
                const missed = !read && d.dayNumber < today.dayNumber;
                const current = d.dayNumber === today.dayNumber;
                return (
                  <li key={date.toDateString()} className="min-h-6 sm:min-h-[2.75rem]">
                    <button
                      type="button"
                      aria-pressed={d.dayNumber === shown.dayNumber}
                      aria-current={current ? "date" : undefined}
                      aria-label={`${dateOf(d.dayNumber)}, ${date.toLocaleDateString("en-IN", { weekday: "long" })}, ${range(d.english)}, ${read ? "read" : missed ? "missed" : "not read"}`}
                      onClick={() => show(d.dayNumber)}
                      className={cn(
                        cell,
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        !inMonth && "text-muted-foreground hover:bg-accent",
                        inMonth && "border font-semibold",
                        inMonth && !read && !current && cn("border-border hover:bg-accent", sunday && "text-ribbon"),
                        inMonth && read && "gilt border-[#9a6a14] text-[#0a1430]",
                        inMonth && current && (read ? "border-2 border-foreground" : "border-foreground bg-foreground text-card"),
                        d.dayNumber === shown.dayNumber && "ring-2 ring-primary ring-offset-1 ring-offset-card",
                      )}
                    >
                      {day}
                      {inMonth && missed && <span aria-hidden className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-ribbon" />}
                      {!inMonth && read && <span aria-hidden className="gilt absolute inset-x-1.5 bottom-0.5 h-1 rounded-full" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
      </div>
      <BookShelf progress={progress} today={today.dayNumber} onOpenDay={openDay} title={SHELF_TITLE} />
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
