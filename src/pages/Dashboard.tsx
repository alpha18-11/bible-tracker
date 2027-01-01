import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useReadingProgress } from "@/hooks/useReadingProgress";
import { readingPlan } from "@/data/readingPlan";
import AppHeader from "@/components/AppHeader";
import OpenBible from "@/components/OpenBible";
import SiteFooter from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const monthOf = (date: string) => MONTHS.findIndex(m => m.startsWith(date.split("-")[1]));
const planByMonth = MONTHS.map((_, m) => readingPlan.filter(d => monthOf(d.date) === m));

/** "Genesis 4-7" reads better as "Genesis 4–7" */
const range = (text: string) => text.replace(/(\d)\s*-\s*(\d)/g, "$1–$2");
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
      <div className="masthead h-44 sm:h-64" />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-8 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-12">
        <div className="h-64 animate-pulse bg-secondary" />
        <div className="h-[36rem] animate-pulse bg-secondary" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { profileStatus, profile, isAdmin, isApproved, isPending } = useAuth();
  const { progress, markComplete, markIncomplete, completedCount, missedDays, isLoading } = useReadingProgress();

  const now = new Date();
  const year = now.getFullYear();
  const [currentMonth, setCurrentMonth] = useState(now.getMonth());
  const [catchingUp, setCatchingUp] = useState(false);
  // Bumping the key replays the page-turn
  const [turn, setTurn] = useState({ key: 0, back: false });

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

  // 29 February has no reading of its own, so it stays on the 28th.
  const monthDays = planByMonth[now.getMonth()];
  const today = monthDays[Math.min(now.getDate(), monthDays.length) - 1];
  const todayRead = progress.has(today.dayNumber);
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

  const toggle = (day: number, read: boolean) => (read ? markComplete(day) : markIncomplete(day));

  return (
    <div className="min-h-screen">
      <AppHeader />

      <main>
      <div className="masthead overflow-hidden">
        <div className="relative mx-auto h-44 max-w-6xl px-4 sm:h-64 sm:px-8">
          <h1 className="display relative z-10 pt-9 text-[3.5rem] uppercase sm:pt-14 sm:text-[6.25rem]">
            Read the Bible
            <br />
            in one year
          </h1>
          <OpenBible
            complete={completedCount / 365}
            className="absolute -right-14 top-12 w-[12rem] sm:-right-10 sm:top-5 sm:w-[18rem] lg:-right-4 lg:top-[-1.5rem] lg:w-[25rem]"
          />
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-10 px-4 py-8 sm:px-8 sm:py-10 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <section aria-labelledby="today">
            <h2 id="today" className="text-base font-medium text-muted-foreground">
              Today, {now.toLocaleDateString("en-IN", { day: "numeric", month: "long" })}
            </h2>
            <p className="mt-1 font-serif text-[2.5rem] font-bold leading-tight">{range(today.english)}</p>
            <p lang="te" className="text-xl leading-normal">{range(today.telugu)}</p>
            <Button
              aria-pressed={todayRead}
              disabled={isLoading}
              variant={todayRead ? "outline" : "default"}
              onClick={() => toggle(today.dayNumber, !todayRead)}
              className="mt-5 h-12 w-full text-base font-semibold"
            >
              {todayRead ? <><Check /> Read today</> : "Mark as read"}
            </Button>
          </section>

          <section aria-labelledby="progress" className="mt-8 border-t pt-6">
            <h2 id="progress" className="flex items-baseline justify-between gap-3 text-lg">
              <span>{completedCount} of 365 days</span>
              <span className="text-base font-medium text-muted-foreground">
                {((completedCount / 365) * 100).toFixed(1)}%
              </span>
            </h2>
            <div aria-hidden className="mt-2 h-2 bg-secondary">
              <div
                className="h-full bg-primary transition-[width] duration-500"
                style={{ width: `${(completedCount / 365) * 100}%` }}
              />
            </div>
            {!isLoading && (
              <p className="mt-3 text-muted-foreground">
                {completedCount >= 365
                  ? "You've read the whole Bible this year."
                  : behind === 0
                    ? "You're up to date."
                    : `You have ${plural(behind, "day")} to catch up on.`}
              </p>
            )}
            {(behind > 0 || catchingUp) && (
              <Button
                variant="outline"
                className="mt-4 h-11 w-full text-base"
                onClick={() => {
                  setTurn(t => ({ key: t.key + 1, back: !catchingUp }));
                  setCatchingUp(v => !v);
                }}
              >
                {catchingUp ? `Back to ${MONTHS[currentMonth]}` : "Show missed days"}
              </Button>
            )}
          </section>
        </div>

        <section aria-label="Reading plan" className="min-w-0">
          <nav aria-label="Months" className="grid grid-cols-6 gap-px sm:grid-cols-12">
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
                    "relative h-11 pt-[0.2em] text-base focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "bg-foreground font-semibold text-background" : "bg-secondary hover:bg-accent",
                  )}
                >
                  {MONTHS[m].slice(0, 3)}
                  <span
                    aria-hidden
                    className={cn("absolute bottom-0 left-0 h-1 transition-[width] duration-300", active ? "bg-background" : "bg-primary")}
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
                  className={cn("leaf px-4 sm:px-6 md:min-h-[32rem]", side === 0 ? "leaf-left pt-5 md:pr-7" : "leaf-right pb-3 md:pl-7 md:pt-5")}
                >
                  <div className={cn("h-10 items-center justify-between gap-4 border-b border-foreground/60", side === 0 ? "flex" : "hidden md:flex")}>
                    {side === 0 && (
                      <h2 className="text-xl">{catchingUp ? "Missed days" : `${MONTHS[currentMonth]} ${year}`}</h2>
                    )}
                    <p className={cn("ml-auto text-muted-foreground", side === 0 && "md:hidden")}>
                      {catchingUp ? plural(rows.length, "day") : `${readInView} of ${rows.length} read`}
                    </p>
                  </div>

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
                        <li key={day.dayNumber} className="border-b last:border-b-0">
                          <label
                            htmlFor={id}
                            className="grid cursor-pointer grid-cols-[2.75rem_minmax(0,1fr)_1.5rem] items-center gap-x-3 py-2"
                          >
                            <span className={cn("leading-none", isToday ? "text-ribbon" : read && "text-muted-foreground")}>
                              <span className="block text-2xl font-bold leading-none tabular-nums">{date.getDate()}</span>
                              <span className="block text-sm leading-tight">
                                {isToday
                                  ? "Today"
                                  : date.toLocaleDateString("en-IN", catchingUp ? { month: "short" } : { weekday: "short" })}
                              </span>
                            </span>
                            <span className={cn("min-w-0", read && "text-muted-foreground")}>
                              <span className="block font-serif text-lg leading-snug">{range(day.english)}</span>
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
      </main>
      <SiteFooter />
    </div>
  );
}
