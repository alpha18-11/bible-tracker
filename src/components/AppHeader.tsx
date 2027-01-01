import { NavLink, Link } from "react-router-dom";
import { LogOut } from "lucide-react";
import Brand from "@/components/Brand";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

const focus =
  "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dce8ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#04091a]";

const tab = ({ isActive }: { isActive: boolean }) =>
  cn(
    "flex h-full items-center border-b-[3px] pt-[3px] text-base",
    focus,
    isActive ? "border-[#dce8ff] font-semibold" : "border-transparent text-[#dce8ff]/80 hover:text-[#dce8ff]",
  );

export default function AppHeader() {
  const { profile, isAdmin, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-[#04091a] text-[#dce8ff]">
      <div className="mx-auto flex h-16 max-w-[80rem] items-center gap-5 px-4 sm:gap-10 sm:px-8">
        <Link to="/" aria-label="Bethesda Church, my reading" className={cn("min-w-0", focus)}>
          {/* On small phones the admin links need the room, so the name gives way to the logo */}
          <span className={cn(isAdmin && "max-[430px]:block max-[430px]:w-10 max-[430px]:overflow-hidden")}>
            <Brand />
          </span>
        </Link>
        {isAdmin && (
          <nav aria-label="Main" className="flex h-full gap-5 sm:gap-7">
            <NavLink to="/" end className={tab}>Reading</NavLink>
            <NavLink to="/admin" className={tab}>Readers</NavLink>
          </nav>
        )}
        <div className="ml-auto flex min-w-0 items-center gap-4">
          {profile?.full_name && (
            <span className="hidden max-w-[16rem] truncate text-base text-[#dce8ff]/80 md:block">{profile.full_name}</span>
          )}
          <button
            type="button"
            onClick={signOut}
            className={cn("flex h-11 shrink-0 items-center gap-2 text-base hover:underline hover:underline-offset-4", focus)}
          >
            <LogOut className="h-4 w-4 -translate-y-0.5" aria-hidden /> Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
