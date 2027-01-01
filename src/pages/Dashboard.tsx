import { useState } from "react";
import OpenBible from "@/components/OpenBible";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useReadingProgress } from "@/hooks/useReadingProgress";
import { readingPlan } from "@/data/readingPlan";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { Check, LogOut, Shield } from "lucide-react";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const monthOf = (date: string) =>
  MONTHS.findIndex(m => m.startsWith(date.split("-")[1]));

const planByMonth = MONTHS.map((_, m) => readingPlan.filter(d => monthOf(d.date) === m));

/** "Genesis 4-7" reads better as "Genesis 4–7" */
const range = (text: string) => text.replace(/(\d)\s*-\s*(\d)/g, "$1–$2");

const greeting = (hour: number) =>
  hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

function Notice({ title, children, onSignOut }: {
  title: string;
  children: React.ReactNode;
  onSignOut: () => void;
}) {
  return (
    <div className="min-h-screen">
      <div className="dawn relative h-40">
        <div aria-hidden className="ribbon absolute right-8 top-0 h-36" />
      </div>
      <main className="mx-auto max-w-xl px-6 py-14">
        <h1 className="text-4xl">{title}</h1>
        <p className="mb-8 mt-4 max-w-[50ch] text-lg leading-relaxed text-muted-foreground">{children}</p>
        <Button variant="outline" onClick={onSignOut}>
          <LogOut /> Sign out
        </Button>
      </main>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { profile, isAdmin, signOut, isPending, isApproved } = useAuth();
  const {
    progress,
    markComplete,
    markIncomplete,
    completedCount,
    missedDays,
    isLoading,
  } = useReadingProgress();

  const now = new Date();
  const [showMissedOnly, setShowMissedOnly] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(now.getMonth());

  // 29 February has no reading of its own, so it stays on the 28th.
  const monthDays = planByMonth[now.getMonth()];
  const today = monthDays[Math.min(now.getDate(), monthDays.length) - 1];
  const todayRead = progress.has(today.dayNumber);

  const rows = showMissedOnly
    ? readingPlan.filter(d => missedDays.includes(d.dayNumber))
    : planByMonth[currentMonth];

  const readInMonth = planByMonth[currentMonth].filter(d => progress.has(d.dayNumber)).length;
  const half = Math.ceil(rows.length / 2);
  const pages = [rows.slice(0, half), rows.slice(half)];

  // Bumping the key replays the page-turn
  const [turn, setTurn] = useState({ key: 0, back: false });
  const openMonth = (m: number) => {
    if (m !== currentMonth || showMissedOnly) {
      setTurn(t => ({ key: t.key + 1, back: m < currentMonth }));
    }
    setShowMissedOnly(false);
    setCurrentMonth(m);
  };

  const toggle = (day: number, read: boolean) =>
    read ? markComplete(day) : markIncomplete(day);

  const canTick = isApproved && !isLoading;

  if (isPending) {
    return (
      <Notice title="You're almost in" onSignOut={signOut}>
        A church admin needs to approve your account. Once they do, refresh this
        page and your reading plan will be here.
      </Notice>
    );
  }

  if (profile?.approval_status === "rejected") {
    return (
      <Notice title="This account isn't approved" onSignOut={signOut}>
        A church admin has turned down this account. If you think that's a mistake, speak to
        them and ask them to approve you.
      </Notice>
    );
  }

  const firstName = profile?.full_name?.trim().split(/\s+/)[0];

  return (
    <div className="min-h-screen overflow-x-clip pb-20">
      <header className="dawn relative overflow-hidden">
        <OpenBible
          complete={completedCount / 365}
          className="absolute -bottom-10 -right-20 w-[27rem] sm:-right-10 sm:w-[36rem] lg:bottom-0 lg:right-[max(0rem,calc(50vw-42rem))] lg:w-[47rem]"
        />
        <div className="relative mx-auto flex min-h-[46rem] max-w-7xl flex-col px-5 sm:min-h-[44rem] sm:px-8">
          <div className="flex items-center justify-between gap-3 py-5">
            <div className="flex min-w-0 items-center gap-3">
              <img src="/bethesda-logo-192.png" alt="" width={48} height={48} className="h-12 w-12" />
              <p className="text-lg font-semibold leading-tight">Bethesda Bible Tracker</p>
            </div>
            <div className="flex shrink-0 gap-1">
              {isAdmin && (
                <Button variant="ghost" size="sm" className="text-base text-[#ffe2c2] hover:bg-[#ffe2c2]/15 hover:text-[#ffe2c2]" onClick={() => navigate("/admin")}>
                  <Shield /> Admin
                </Button>
              )}
              <Button variant="ghost" size="sm" aria-label="Sign out" className="text-[#ffe2c2] hover:bg-[#ffe2c2]/15 hover:text-[#ffe2c2]" onClick={signOut}>
                <LogOut />
              </Button>
            </div>
          </div>

          <section aria-labelledby="today" className="pt-8 sm:pt-16">
            <p className="text-xl font-medium">
              {greeting(now.getHours())}
              {firstName ? `, ${firstName}` : ""}. Today we read
            </p>
            <h1 id="today" className="display mt-6 max-w-[9ch] text-[clamp(4.5rem,13vw,10.5rem)] uppercase">
              {range(today.english)}
            </h1>
            <p lang="te" className="text-2xl font-semibold leading-normal sm:text-3xl">
              {range(today.telugu)}
            </p>
            <Button
              size="lg"
              aria-pressed={todayRead}
              disabled={!canTick}
              onClick={() => toggle(today.dayNumber, !todayRead)}
              className={cn(
                "mt-7 h-14 px-8 text-lg font-semibold disabled:opacity-80",
                todayRead ? "bg-[#ffe2c2] text-[#0a103a] hover:bg-[#ffd3a6]" : "bg-[#0a103a] text-[#ffe2c2] hover:bg-black",
              )}
            >
              {todayRead ? <><Check /> Read today</> : "Mark as read"}
            </Button>
          </section>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3 sm:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 px-2 pb-8 pt-12 sm:px-0 sm:pt-16">
          <p className="display text-5xl sm:text-6xl">
            {completedCount} of 365 days read
          </p>
          {missedDays.length > 0 && (
            <Button
              variant="outline"
              className="h-11 border-ribbon bg-transparent px-5 text-base font-semibold text-ribbon hover:bg-ribbon hover:text-[#ffe2c2]"
              onClick={() => {
                setTurn(t => ({ key: t.key + 1, back: !showMissedOnly }));
                setShowMissedOnly(v => !v);
              }}
            >
              {showMissedOnly
                ? `Back to ${MONTHS[currentMonth]}`
                : `Catch up on ${missedDays.length} ${missedDays.length === 1 ? "day" : "days"}`}
            </Button>
          )}
        </div>

        {/* Thumb index: one tab per month, filled as its days are read */}
        <nav aria-label="Months" className="grid grid-cols-6 gap-1 px-2 sm:grid-cols-12">
          {planByMonth.map((days, m) => {
            const read = days.filter(d => progress.has(d.dayNumber)).length;
            const active = !showMissedOnly && m === currentMonth;
            return (
              <button
                key={m}
                type="button"
                aria-current={active ? "true" : undefined}
                aria-label={`${MONTHS[m]}, ${read} of ${days.length} days read`}
                onClick={() => openMonth(m)}
                className={cn(
                  "relative h-12 overflow-hidden rounded-t-lg pt-[0.2em] text-base font-semibold focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active ? "bg-[#10173a] text-[#ffe2c2]" : "bg-secondary hover:bg-accent",
                )}
              >
                {MONTHS[m].slice(0, 3)}
                <span
                  aria-hidden
                  className={cn("absolute bottom-0 left-0 h-1.5 transition-[width] duration-300", active ? "bg-[#ffb98a]" : "bg-primary")}
                  style={{ width: `${(read / days.length) * 100}%` }}
                />
              </button>
            );
          })}
        </nav>

        <section aria-label="Reading plan" className="book pt-2">
          <div aria-hidden className="ribbon absolute -bottom-9 left-1/2 z-10 hidden h-14 -translate-x-1/2 md:block" />
          <div className="grid md:grid-cols-2">
            {pages.map((page, side) => (
              <div
                key={side}
                className={cn("leaf px-4 sm:px-8 md:min-h-[40rem] md:pt-7", side === 0 ? "leaf-left pt-6 md:pr-12" : "leaf-right pb-6 md:pl-12")}
              >
                <div className={cn("items-baseline justify-between gap-4 border-b-2 border-foreground pb-2", side === 0 ? "flex" : "hidden md:flex")}>
                  {side === 0 ? (
                    <h2 className="text-3xl">{showMissedOnly ? "Days to catch up on" : MONTHS[currentMonth]}</h2>
                  ) : (
                    <p className="ml-auto font-serif text-lg leading-9">
                      {showMissedOnly ? `${rows.length} left` : `${readInMonth} of ${rows.length} read`}
                    </p>
                  )}
                </div>

                {side === 0 && rows.length === 0 && (
                  <p className="py-8 font-serif text-xl">You're all caught up.</p>
                )}

                <ul>
                  {page.map(day => {
                    const read = progress.has(day.dayNumber);
                    const isToday = day.dayNumber === today.dayNumber;
                    const id = `day-${day.dayNumber}`;
                    const [dd, mon] = day.date.split("-");

                    return (
                      <li key={day.dayNumber}>
                        <label
                          htmlFor={id}
                          className={cn(
                            "grid grid-cols-[3.25rem_minmax(0,1fr)_1.5rem] items-center gap-x-3 py-2.5",
                            canTick && "cursor-pointer",
                          )}
                        >
                          {/* The date is set like a chapter number */}
                          <span className={cn("font-serif text-[2.6rem] font-bold leading-none tabular-nums", isToday && "text-ribbon", read && !isToday && "text-muted-foreground")}>
                            {Number(dd)}
                            <span className="sr-only"> {mon}</span>
                          </span>
                          <span className={cn("min-w-0", read && "text-muted-foreground")}>
                            <span className="block font-serif text-xl leading-tight">
                              {range(day.english)}
                              {showMissedOnly && <span className="text-base text-muted-foreground"> ({mon})</span>}
                              {isToday && <span className="text-base font-bold text-ribbon"> today</span>}
                            </span>
                            <span lang="te" className="block text-base leading-snug text-muted-foreground">
                              {range(day.telugu)}
                            </span>
                          </span>
                          <Checkbox
                            id={id}
                            checked={read}
                            disabled={!canTick}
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
        </section>
      </main>
    </div>
  );
}
