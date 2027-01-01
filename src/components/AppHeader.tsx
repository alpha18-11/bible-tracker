import { Link, NavLink } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

const focus =
  "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dce8ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#04091a]";

const tab = ({ isActive }: { isActive: boolean }) =>
  cn(
    "flex h-full items-center border-b-[3px] pt-[3px] text-base",
    focus,
    isActive ? "border-[var(--gold)] font-semibold" : "border-transparent text-[#dce8ff]/80 hover:text-[#dce8ff]",
  );

export default function AppHeader() {
  const { profile, isAdmin, isApproved, signOut } = useAuth();
  const name = profile?.full_name?.trim();

  return (
    <header className="sticky top-0 z-40 shrink-0 bg-[#04091a] text-[#dce8ff]">
      <div className="mx-auto flex h-14 max-w-[80rem] items-center gap-3 px-4 sm:px-8 md:h-16 md:gap-8">
        <Link to="/" aria-label="Bethesda Church, home" className={cn("shrink-0", focus)}>
          <img src="/bethesda-logo-192.png" alt="" width={40} height={40} className="h-9 w-9 md:h-10 md:w-10" />
        </Link>
        {(isApproved || isAdmin) && (
          <nav aria-label="Main" className="hidden h-full gap-7 md:flex">
            <NavLink to="/" end className={tab}>Home</NavLink>
            <NavLink to="/plan" className={tab}>Plan</NavLink>
            <NavLink to="/progress" className={tab}>Progress</NavLink>
            {isAdmin && <NavLink to="/admin" className={tab}>Readers</NavLink>}
          </nav>
        )}
        <p className="min-w-0 truncate text-base font-semibold md:ml-auto md:font-normal">
          {name ? `Welcome, ${name}` : "Bethesda Church"}
        </p>
        <button
          type="button"
          onClick={signOut}
          className={cn(
            "h-11 shrink-0 items-center gap-2 text-base hover:underline hover:underline-offset-4 md:flex",
            isApproved || isAdmin ? "hidden" : "ml-auto flex md:ml-0",
            focus,
          )}
        >
          <LogOut className="h-4 w-4 -translate-y-0.5" aria-hidden /> Sign out
        </button>
      </div>
    </header>
  );
}
