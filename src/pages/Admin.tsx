import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Brand from "@/components/Brand";
import SiteFooter from "@/components/SiteFooter";
import { useAuth } from "@/hooks/useAuth";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, ArrowLeft, Download, Phone } from "lucide-react";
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

export default function Admin() {
  const navigate = useNavigate();
  const { isAdmin, isLoading: authLoading } = useAuth();

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [progress, setProgress] = useState<ProgressRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !isAdmin) navigate("/");
  }, [authLoading, isAdmin, navigate]);

  useEffect(() => {
    if (isAdmin) loadAll();
  }, [isAdmin]);

  const loadAll = async () => {
    setLoading(true);
    await Promise.all([loadProfiles(), loadProgress()]);
    setLoading(false);
  };

  const loadProfiles = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast({ title: "Failed to load users", variant: "destructive" });
      return;
    }

    setProfiles(data || []);
  };

  /* ================= RPC-BASED PROGRESS (FINAL FIX) ================= */
  const loadProgress = async () => {
    const { data, error } = await supabase.rpc("admin_progress_summary");

    if (error) {
      console.error(error);
      toast({ title: "Failed to load progress", variant: "destructive" });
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
        title: "Failed to update user",
        description: error.message,
        variant: "destructive",
      });
      return;
    }

    toast({ title: `User ${status}` });
    loadAll();
  };

  const exportData = () => {
    if (!progress.length) {
      toast({ title: "No data to export", variant: "destructive" });
      return;
    }

    const headers = [
      "Full Name",
      "Email",
      "Completed Days",
      "Progress %",
    ];

    const rows = progress.map(u => [
      `"${u.full_name}"`,
      `"${u.email}"`,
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

    toast({ title: "Export successful" });
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const pending = profiles.filter(p => p.approval_status === "pending");

  return (
    <div className="flex min-h-screen flex-col">
      <header className="dawn">
        <div className="mx-auto max-w-6xl px-5 pb-10 pt-5 sm:px-8">
          <div className="flex items-center justify-between gap-3">
            <Brand />
            <Button variant="ghost" size="sm" className="shrink-0 text-base text-[#ffe2c2] hover:bg-[#ffe2c2]/15 hover:text-[#ffe2c2]" onClick={() => navigate("/")}>
              <ArrowLeft /> My reading
            </Button>
          </div>
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4">
            <h1 className="display text-6xl uppercase sm:text-8xl">Readers</h1>
            <Button className="bg-[#0a103a] text-base text-[#ffe2c2] hover:bg-black" onClick={exportData}>
              <Download /> Download progress
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-8 sm:px-8">
        <Tabs defaultValue="pending">
          <TabsList className="mb-4 grid h-12 max-w-xl grid-cols-3">
            <TabsTrigger value="pending" className="h-10 text-base">Waiting ({pending.length})</TabsTrigger>
            <TabsTrigger value="progress" className="h-10 text-base">Progress</TabsTrigger>
            <TabsTrigger value="all" className="h-10 text-base">Everyone</TabsTrigger>
          </TabsList>

          <TabsContent value="pending">
            {pending.length === 0 && (
              <p className="py-8 text-lg text-muted-foreground">
                Nobody is waiting. New sign-ups will appear here for you to approve.
              </p>
            )}
            <ul>
              {pending.map(u => (
                <li key={u.user_id} className="flex flex-wrap items-center justify-between gap-4 border-b py-5">
                  <div className="min-w-0">
                    <p className="font-serif text-xl font-bold">{u.full_name}</p>
                    <p className="break-words text-muted-foreground">{u.email}</p>
                    {u.phone && (
                      <p className="flex items-center gap-1.5 text-muted-foreground">
                        <Phone className="h-4 w-4" /> {u.phone}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button className="text-base" onClick={() => updateApproval(u.user_id, "approved")}>Approve</Button>
                    <Button variant="outline" className="text-base text-destructive" onClick={() => updateApproval(u.user_id, "rejected")}>Reject</Button>
                  </div>
                </li>
              ))}
            </ul>
          </TabsContent>

          <TabsContent value="progress">
            {progress.length === 0 && (
              <p className="py-8 text-lg text-muted-foreground">
                Progress appears here once you've approved someone.
              </p>
            )}
            <ul>
              {progress.map(u => (
                <li key={u.user_id} className="border-b py-5">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="min-w-0 font-serif text-xl font-bold">{u.full_name}</p>
                    <p className="shrink-0 tabular-nums">{u.completed} of 365 days</p>
                  </div>
                  <p className="break-words text-muted-foreground">{u.email}</p>
                  <div aria-hidden className="mt-3 h-1.5 bg-secondary">
                    <div className="h-full bg-primary" style={{ width: `${u.percent}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </TabsContent>

          <TabsContent value="all">
            <ul>
              {profiles.map(u => (
                <li key={u.user_id} className="flex items-center justify-between gap-4 border-b py-5">
                  <div className="min-w-0">
                    <p className="font-serif text-xl font-bold">{u.full_name}</p>
                    <p className="break-words text-muted-foreground">{u.email}</p>
                  </div>
                  <p className={u.approval_status === "approved" ? "text-muted-foreground" : "font-semibold text-ribbon"}>
                    {{ approved: "Approved", pending: "Waiting", rejected: "Rejected" }[u.approval_status]}
                  </p>
                </li>
              ))}
            </ul>
          </TabsContent>
        </Tabs>
      </main>
      <SiteFooter />
    </div>
  );
}
