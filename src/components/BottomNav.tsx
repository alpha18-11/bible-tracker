import { NavLink } from "react-router-dom";
import { BookOpen, ChartNoAxesColumn, House, Menu } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/", label: "Home", Icon: House },
  { to: "/plan", label: "Plan", Icon: BookOpen },
  { to: "/progress", label: "Progress", Icon: ChartNoAxesColumn },
  { to: "/more", label: "More", Icon: Menu },
];

/** The app's main menu on phones. Larger screens have the same links in the header. */
export default function BottomNav({ active }: { active?: string }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-[#dce8ff]/15 bg-[#04091a] pb-[env(safe-area-inset-bottom)] text-[#dce8ff] md:hidden">
      <ul className="grid h-14 grid-cols-4">
        {TABS.map(({ to, label, Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end
              className={({ isActive }) =>
                cn(
                  "flex h-full flex-col items-center justify-center gap-1 text-sm leading-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#dce8ff]",
                  isActive || active === to ? "font-semibold text-[var(--gold)]" : "text-[#dce8ff]/85",
                )
              }
            >
              <Icon aria-hidden className="h-5 w-5" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
