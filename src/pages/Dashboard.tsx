import { useState } from "react";
import Brand from "@/components/Brand";
import OpenBible from "@/components/OpenBible";
import SiteFooter from "@/components/SiteFooter";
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
      <header className="dawn">
        <div className="mx-auto max-w-6xl px-5 py-5 sm:px-8">
          <Brand />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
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
    <div className="min-h-screen overflow-x-clip">
      <header className="dawn relative overflow-hidden">
        <OpenBible
          complete={completedCount / 365}
          className="absolute -bottom-8 -right-12 w-[20rem] sm:-right-10 sm:w-[32rem] lg:bottom-0 lg:right-[max(0rem,calc(50vw-38rem))] lg:w-[42rem]"
        />
        <div className="relative mx-auto flex min-h-[47rem] max-w-6xl flex-col px-5 sm:min-h-[44rem] sm:px-8">
          <div className="flex items-center justify-between gap-3 py-5">
            <Brand />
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

          <div className="pt-8 sm:pt-12">
            <h1 className="display text-[clamp(4.25rem,10.5vw,8.25rem)] uppercase">
              Read the
              <br />
              Bible in
              <br />
              one year
            </h1>
            <p className="mt-6 text-lg font-medium sm:text-xl">
              {greeting(now.getHours())}
              {firstName ? `, ${firstName}` : ""}. Today's reading is
            </p>
            <h2 className="mt-1 font-sans text-3xl font-bold leading-tight sm:text-4xl">
              {range(today.english)}
            </h2>
            <p lang="te" className="text-xl font-semibold leading-normal sm:text-2xl">
              {range(today.telugu)}
            </p>
            <Button
              size="lg"
              aria-pressed={todayRead}
              disabled={!canTick}
              onClick={() => toggle(today.dayNumber, !todayRead)}
              className={cn(
                "mt-5 h-14 px-8 text-lg font-semibold disabled:opacity-80",
                todayRead ? "bg-[#ffe2c2] text-[#0a103a] hover:bg-[#ffd3a6]" : "bg-[#0a103a] text-[#ffe2c2] hover:bg-black",
              )}
            >
              {todayRead ? <><Check /> Read today</> : "Mark as read"}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3 sm:px-8">
        <div className="px-2 pt-10 sm:px-0 sm:pt-14">
          <div
            role="progressbar"
            aria-label="Days read this year"
            aria-valuemin={0}
            aria-valuemax={365}
            aria-valuenow={completedCount}
            className="h-2 bg-secondary"
          >
            <div
              className="h-full bg-primary transition-[width] duration-500"
              style={{ width: `${(completedCount / 365) * 100}%` }}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 px-2 pb-10 pt-5 sm:px-0 sm:pb-12">
          <div>
            <p className="display text-4xl sm:text-5xl">{completedCount} of 365 days read</p>
            <p className="text-lg text-muted-foreground">
              {completedCount >= 365
                ? "You've read the whole Bible this year."
                : missedDays.length === 0
                  ? "You're on schedule to finish on 31 December."
                  : "Catch up to finish on 31 December."}
            </p>
          </div>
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
                      <li key={day.dayNumber} className="[&:last-child>label]:border-b-0">
                        <label
                          htmlFor={id}
                          className={cn(
                            "grid grid-cols-[3.25rem_minmax(0,1fr)_1.5rem] items-center gap-x-3 border-b py-3",
                            canTick && "cursor-pointer",
                          )}
                        >
                          {/* The date is set like a chapter number */}
                          <span className={cn("font-serif text-[2.1rem] font-bold leading-none tabular-nums", isToday && "text-ribbon", read && !isToday && "text-muted-foreground")}>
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
      <SiteFooter />
    </div>
  );
}
