import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import AppHeader from "@/components/AppHeader";
import { Input } from "@/components/ui/input";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import { useAuth } from "@/hooks/useAuth";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Loader2, Download } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface Profile {
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  approval_status: "pending" | "approved" | "rejected";
  created_at: string;
}

interface ProgressRow {
  user_id: string;
  full_name: string;
  email: string;
  completed: number;
  percent: number;
}

type Filter = "all" | "pending" | "approved" | "rejected";

const STATUS = { approved: "Approved", pending: "Waiting", rejected: "Not approved" } as const;

/** Quote a CSV cell, and stop spreadsheets running it as a formula. */
const csvCell = (value: string) => {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
};

export default function Admin() {
  const navigate = useNavigate();
  const { isAdmin, isLoading: authLoading } = useAuth();

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [progress, setProgress] = useState<ProgressRow[]>([]);
  // null until the list loads, so nobody is offered "Make admin" by mistake
  const [admins, setAdmins] = useState<Set<string> | null>(null);
  const [candidate, setCandidate] = useState<Profile | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!authLoading && !isAdmin) navigate("/");
  }, [authLoading, isAdmin, navigate]);

  useEffect(() => {
    if (isAdmin) loadAll();
  }, [isAdmin]);

  const loadAll = async () => {
    await Promise.all([loadProfiles(), loadProgress(), loadAdmins()]);
    setLoading(false);
  };

  const loadProfiles = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast({ title: "Readers didn't load. Refresh to try again.", variant: "destructive" });
      return;
    }

    setProfiles((data ?? []) as Profile[]);
  };

  const loadAdmins = async () => {
    const { data, error } = await supabase.rpc("admin_list_admins");

    if (error) {
      toast({ title: "The list of admins didn't load. Refresh to try again.", variant: "destructive" });
      return;
    }

    setAdmins(new Set((data ?? []).map(a => a.user_id)));
  };

  const makeAdmin = async () => {
    if (!candidate) return;
    setSaving(true);
    const { error } = await supabase.rpc("admin_make_admin", { target_user_id: candidate.user_id });
    setSaving(false);

    if (error) {
      toast({ title: "That change wasn't saved", description: error.message, variant: "destructive" });
      return;
    }

    setConfirming(false);
    toast({ title: `${candidate.full_name || candidate.email} is now an admin` });
    loadAdmins();
  };

  /* ================= RPC-BASED PROGRESS (FINAL FIX) ================= */
  const loadProgress = async () => {
    const { data, error } = await supabase.rpc("admin_progress_summary");

    if (error) {
      console.error(error);
      toast({ title: "Progress didn't load. Refresh to try again.", variant: "destructive" });
      return;
    }

    setProgress(data || []);
  };
  /* ================= END RPC FIX ================= */

  const updateApproval = async (
    userId: string,
    status: "approved" | "rejected"
  ) => {
    const { error } = await supabase
      .from("profiles")
      .update({ approval_status: status })
      .eq("user_id", userId);

    if (error) {
      toast({
        title: "That change wasn't saved",
        description: error.message,
        variant: "destructive",
      });
      return;
    }

    toast({ title: status === "approved" ? "Reader approved" : "Reader not approved" });
    loadAll();
  };

  const exportData = () => {
    if (!progress.length) {
      toast({ title: "No progress to download yet", variant: "destructive" });
      return;
    }

    const headers = [
      "Full Name",
      "Email",
      "Completed Days",
      "Progress %",
    ];

    const rows = progress.map(u => [
      csvCell(u.full_name),
      csvCell(u.email),
      u.completed,
      u.percent,
    ]);

    const csvContent =
      [headers.join(","), ...rows.map(r => r.join(","))].join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = `bethesda_progress_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({ title: "Progress downloaded" });
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const completed = new Map(progress.map(p => [p.user_id, p.completed]));
  const count = (f: Filter) => (f === "all" ? profiles.length : profiles.filter(p => p.approval_status === f).length);
  const together = progress.reduce((sum, p) => sum + p.completed, 0);
  const query = search.trim().toLowerCase();
  const order = { pending: 0, approved: 1, rejected: 2 };
  const shown = profiles
    .filter(p => filter === "all" || p.approval_status === filter)
    .filter(p => !query || [p.full_name, p.email, p.phone ?? ""].some(v => v.toLowerCase().includes(query)))
    .sort(
      (a, b) =>
        order[a.approval_status] - order[b.approval_status] ||
        (completed.get(b.user_id) ?? 0) - (completed.get(a.user_id) ?? 0) ||
        a.full_name.localeCompare(b.full_name),
    );

  const filters: [Filter, string][] = [
    ["all", "All"],
    ["pending", "Waiting"],
    ["approved", "Approved"],
    ["rejected", "Not approved"],
  ];

  return (
    <div className="flex min-h-screen flex-col pb-14 md:pb-0">
      <AppHeader />
      <main className="flex-1">
        <div className="stage" style={{ "--light": "82% 30%" } as React.CSSProperties}>
          <div className="mx-auto flex max-w-[80rem] flex-wrap items-end justify-between gap-x-10 gap-y-6 px-4 pb-28 pt-6 sm:px-8 sm:pt-12">
            <div>
              <h1 className="display text-[3.25rem] uppercase sm:text-[8rem]">Readers</h1>
              <p className="mt-3 max-w-[48ch] text-lg leading-relaxed">
                {count("approved") === 0
                  ? "Approve your first reader to get the church started."
                  : `${count("approved")} ${count("approved") === 1 ? "person has" : "people have"} read ${together.toLocaleString("en-IN")} ${together === 1 ? "day" : "days"} of the Bible between them this year.`}
              </p>
            </div>
            <Button className="h-12 bg-[#dce8ff] px-5 text-base font-semibold text-[#0a1430] hover:bg-[#f0f5ff]" onClick={exportData}>
              <Download /> Download progress
            </Button>
          </div>
        </div>
        <div className="mx-auto -mt-20 mb-20 max-w-[80rem] px-4 sm:px-8">
        <div className="sheet p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div role="group" aria-label="Filter readers" className="flex flex-wrap gap-1">
            {filters.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                className={cn(
                  "h-11 rounded-full px-4 pt-[0.2em] text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  filter === value ? "bg-foreground font-semibold text-background" : "hover:bg-secondary",
                )}
              >
                {label} ({count(value)})
              </button>
            ))}
          </div>
          <Input
            type="search"
            aria-label="Search readers"
            placeholder="Search name, email or phone"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="h-11 w-full bg-card text-base sm:w-72 md:text-base"
          />
        </div>

        {shown.length === 0 ? (
          <p className="mt-6 border-t py-10 text-lg text-muted-foreground">
            {query
              ? `No readers match "${search.trim()}".`
              : filter === "pending"
                ? "Nobody is waiting for approval."
                : "No readers here yet. People appear once they create an account."}
          </p>
        ) : (
          <table className="mt-6 block w-full text-left md:table">
            <thead className="hidden text-muted-foreground md:table-header-group">
              <tr className="border-b border-foreground/60 [&>th]:py-2 [&>th]:pr-6 [&>th]:font-medium">
                <th scope="col">Name</th>
                <th scope="col" className="w-72">Contact</th>
                <th scope="col" className="w-56">Days read</th>
                <th scope="col">Status</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="block border-t md:table-row-group md:border-t-0">
              {shown.map(u => {
                const days = completed.get(u.user_id) ?? 0;
                return (
                  <tr key={u.user_id} className="block border-b py-4 md:table-row md:py-0 [&>td]:block md:[&>td]:table-cell md:[&>td]:py-3 md:[&>td]:pr-6 md:[&>td]:align-middle">
                    <td className="text-lg font-semibold [overflow-wrap:anywhere]">{u.full_name || "No name given"}</td>
                    <td className="text-muted-foreground [overflow-wrap:anywhere]">
                      {u.email}
                      {u.phone && u.phone !== "PENDING" && <span className="block">{u.phone}</span>}
                    </td>
                    <td className="mt-2 md:mt-0">
                      {u.approval_status === "approved" && (
                        <span className="flex items-center gap-3">
                          <span aria-hidden className="h-2.5 w-24 bg-secondary">
                            <span className="gilt block h-full" style={{ width: `${(days / 365) * 100}%` }} />
                          </span>
                          <span className="whitespace-nowrap tabular-nums">{days} of 365</span>
                        </span>
                      )}
                    </td>
                    <td className={cn("whitespace-nowrap", u.approval_status === "pending" ? "font-semibold text-ribbon" : "text-muted-foreground")}>
                      {admins?.has(u.user_id) ? <span className="font-semibold text-foreground">Admin</span> : STATUS[u.approval_status]}
                    </td>
                    <td className="mt-3 empty:!hidden md:mt-0 md:!pr-0 md:text-right md:empty:!table-cell">
                      {u.approval_status !== "approved" && <span className="inline-flex gap-2">
                        <Button className="h-11 text-base" aria-label={`Approve ${u.full_name}`} onClick={() => updateApproval(u.user_id, "approved")}>
                            Approve
                          </Button>
                        {u.approval_status === "pending" && (
                          <Button variant="outline" className="h-11 text-base" aria-label={`Decline ${u.full_name}`} onClick={() => updateApproval(u.user_id, "rejected")}>
                            Decline
                          </Button>
                        )}
                      </span>}
                      {u.approval_status === "approved" && admins && !admins.has(u.user_id) && (
                        <Button
                          variant="outline"
                          className="h-11 text-base"
                          aria-label={`Make ${u.full_name || u.email} an admin`}
                          onClick={() => {
                            setCandidate(u);
                            setConfirming(true);
                          }}
                        >
                          Make admin
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        </div>
        </div>
      </main>
      <AlertDialog open={confirming} onOpenChange={open => !saving && setConfirming(open)}>
        <AlertDialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="[overflow-wrap:anywhere]">Make {candidate?.full_name || candidate?.email} an admin?</AlertDialogTitle>
            <AlertDialogDescription className="text-base [overflow-wrap:anywhere]">
              {candidate?.email} will be able to see every reader's details, approve people and add other admins.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:space-x-0">
            <AlertDialogCancel className="mt-0 h-11 text-base" disabled={saving}>Cancel</AlertDialogCancel>
            <Button className="h-11 text-base" disabled={saving} onClick={makeAdmin}>
              {saving && <Loader2 className="animate-spin" />} Make admin
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
