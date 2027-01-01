import { NavLink } from "react-router-dom";
import { BookOpen, House, Users } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/", label: "Home", Icon: House, admin: false },
  { to: "/plan", label: "Plan", Icon: BookOpen, admin: false },
  { to: "/admin", label: "Readers", Icon: Users, admin: true },
];

/** The app's main menu on phones. Larger screens have the same links in the header. */
export default function BottomNav() {
  const { isAdmin } = useAuth();
  const tabs = TABS.filter(t => isAdmin || !t.admin);
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-[#dce8ff]/15 bg-[#04091a] pb-[env(safe-area-inset-bottom)] text-[#dce8ff] md:hidden">
      <ul className="grid h-14 auto-cols-fr grid-flow-col">
        {tabs.map(({ to, label, Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end
              className={({ isActive }) =>
                cn(
                  "flex h-full flex-col items-center justify-center gap-1 text-sm leading-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#dce8ff]",
                  isActive ? "font-semibold text-[var(--gold)]" : "text-[#dce8ff]/85",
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
