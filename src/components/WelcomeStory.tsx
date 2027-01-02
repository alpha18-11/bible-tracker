import { useEffect, useRef, useState } from "react";
import { readingPlan } from "@/data/readingPlan";
import { dateOf, range } from "@/data/calendar";
import BookShelf from "@/components/BookShelf";
import YearRing from "@/components/YearRing";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINES = [
  ["A few chapters a day.", "Small enough for a busy morning."],
  ["English and Telugu.", "Every reading, side by side."],
  ["All 66 books.", "From the first page to the last by 31 December."],
];

const STEPS = [
  ["Create your account", "Add your name, email and phone number. Your address is optional."],
  ["Wait for approval", "A church admin checks that you're part of Bethesda."],
  ["Open today's reading", "Read it, tick it off, and watch the year fill with gold."],
];

const SAMPLE = new Map(readingPlan.slice(0, 214).map(d => [d.dayNumber, true]));

/** How far the reader has scrolled through an element taller than the screen, from 0 to 1. */
function useScrollThrough(ref: React.RefObject<HTMLElement>) {
  const [share, setShare] = useState(0);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const { top, height } = el.getBoundingClientRect();
      const room = height - window.innerHeight;
      setShare(room > 0 ? Math.min(1, Math.max(0, -top / room)) : 1);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ref]);
  return share;
}

/** What the plan is, told below the sign-in form for people who are new. */
export default function WelcomeStory({ onJoin }: { onJoin: () => void }) {
  const year = useRef<HTMLElement>(null);
  const share = useScrollThrough(year);
  const day = Math.min(365, Math.max(1, Math.round(share * 365)));
  const reading = readingPlan[day - 1];
  const line = Math.min(2, Math.floor(share * 3));

  return (
    <>
      <section ref={year} aria-label="How the year works" className="night relative h-[320vh] motion-reduce:h-auto">
        <div className="sticky top-0 flex min-h-screen items-center overflow-hidden motion-reduce:static">
          <div className="mx-auto grid w-full max-w-[80rem] items-center gap-8 px-5 py-10 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,36rem)] lg:gap-16">
            <ul className="order-2 space-y-5 lg:order-1 lg:space-y-9">
              {LINES.map(([lead, rest], i) => (
                <li
                  key={lead}
                  className={cn(
                    "text-[1.6rem] font-medium leading-tight transition-colors duration-500 motion-reduce:!text-[#dce8ff] sm:text-4xl lg:text-5xl lg:leading-[1.1]",
                    i === line ? "text-[#f4f7ff]" : "text-[#8394c4]",
                  )}
                >
                  {lead}
                  <span className={cn("block transition-colors duration-500", i === line ? "text-[#8fb0ff]" : "text-[#7384b6]")}>{rest}</span>
                </li>
              ))}
            </ul>
            <div aria-hidden className="ring-glow order-1 mx-auto w-full max-w-[min(20rem,46vh)] lg:order-2 lg:max-w-[min(36rem,78vh)]">
              <YearRing isRead={d => d <= day} rest="rgb(143 176 255 / 0.28)">
                <p className="text-base text-[#b9caf6] lg:text-xl">{dateOf(day)}</p>
                <p className={cn("mt-1 font-bold leading-[1.05] text-[#f4f7ff]", reading.english.length > 22 ? "text-lg lg:text-3xl" : "text-2xl lg:text-5xl")}>
                  {range(reading.english)}
                </p>
                <p lang="te" className="mt-2 hidden text-lg leading-snug text-[#b9caf6] lg:block">{range(reading.telugu)}</p>
              </YearRing>
            </div>
          </div>
        </div>
      </section>

      <BookShelf progress={SAMPLE} today={120} title={<>Watch it <span className="text-[var(--gold)]">turn to gold</span></>}>
        Each spine is gilded as you read it. This is a shelf at the start of August.
      </BookShelf>

      <section aria-labelledby="start" className="night pt-10">
        <div className="horizon px-5 pb-24 pt-24 sm:px-10 sm:pb-32 sm:pt-36">
          <div className="mx-auto max-w-[80rem]">
            <h2 id="start" className="display text-[3.5rem] uppercase sm:text-[7rem]">
              Start with
              <br />
              today's page
            </h2>
            <ol className="mt-12 border-t border-foreground/40 sm:mt-16">
              {STEPS.map(([title, text], i) => (
                <li key={title} className="grid grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-x-4 border-b py-6 sm:grid-cols-[6rem_minmax(0,1fr)_minmax(0,1fr)] sm:py-8">
                  <span className="text-2xl font-bold tabular-nums text-primary sm:text-4xl">{i + 1}</span>
                  <h3 className="text-2xl sm:text-4xl">{title}</h3>
                  <p className="col-start-2 mt-1 text-lg leading-relaxed text-muted-foreground sm:col-start-3">{text}</p>
                </li>
              ))}
            </ol>
            <Button className="mt-10 h-14 px-8 text-lg font-semibold" onClick={onJoin}>Create your account</Button>
          </div>
        </div>
      </section>
    </>
  );
}
