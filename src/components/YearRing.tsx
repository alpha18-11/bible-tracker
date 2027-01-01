import { readingPlan } from "@/data/readingPlan";
import { monthOf } from "@/data/calendar";

const GAP = 2.4;
const TOTAL = 365 + 12 * GAP;

const TICKS = readingPlan.map(d => {
  const a = ((d.dayNumber - 1 + (monthOf(d.date) + 0.5) * GAP) / TOTAL) * 2 * Math.PI - Math.PI / 2;
  return { day: d.dayNumber, x: Math.cos(a), y: Math.sin(a) };
});

interface Props {
  isRead: (day: number) => boolean;
  today?: number;
  /** Colour of the days still to come */
  rest: string;
  className?: string;
  children?: React.ReactNode;
}

/** The year as a ring: one mark per day, starting at the top, with a breath between months. */
export default function YearRing({ isRead, today, rest, className, children }: Props) {
  return (
    <div className={className} style={{ position: "relative", aspectRatio: "1" }}>
      <svg aria-hidden viewBox="-100 -100 200 200" className="absolute inset-0 h-full w-full overflow-visible">
        {TICKS.map(({ day, x, y }) => {
          const now = day === today;
          const inner = now ? 78 : 84;
          return (
            <line
              key={day}
              x1={x * inner}
              y1={y * inner}
              x2={x * 98}
              y2={y * 98}
              strokeWidth={now ? 2 : 1.05}
              stroke={now ? "hsl(var(--ribbon))" : isRead(day) ? "var(--gold)" : rest}
            />
          );
        })}
      </svg>
      <div className="absolute inset-[17%] flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}
