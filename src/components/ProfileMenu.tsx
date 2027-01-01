import { CircleUserRound, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/hooks/useAuth";

/** The reader's own details, and the way out. */
export default function ProfileMenu() {
  const { user, profile, signOut } = useAuth();
  const phone = profile?.phone && profile.phone !== "PENDING" ? profile.phone : "Not added";
  const details = [
    ["Name", profile?.full_name?.trim() || "Not added"],
    ["Phone number", phone],
    ["Email", profile?.email ?? user?.email ?? "Not added"],
  ];

  return (
    <Popover>
      <PopoverTrigger
        aria-label="Profile"
        className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-[#dce8ff]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dce8ff]"
      >
        <CircleUserRound aria-hidden className="h-7 w-7" strokeWidth={1.75} />
      </PopoverTrigger>
      <PopoverContent align="end" aria-label="Profile" className="w-[min(20rem,calc(100vw-1.5rem))] rounded-2xl p-4">
        <dl className="space-y-3">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm leading-tight text-muted-foreground">{label}</dt>
              <dd className="text-base font-semibold leading-snug [overflow-wrap:anywhere]">{value}</dd>
            </div>
          ))}
        </dl>
        <Button variant="outline" className="mt-4 h-11 w-full text-base" onClick={signOut}>
          <LogOut /> Log out
        </Button>
      </PopoverContent>
    </Popover>
  );
}
