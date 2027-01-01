import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { toast } from "@/hooks/use-toast";

export const useReadingProgress = () => {
  const { user, isApproved } = useAuth();

  const [progress, setProgress] = useState<Map<number, boolean>>(new Map());
  const [isLoading, setIsLoading] = useState(true);

  const loadedFor = useRef<string | null>(null);
  const inFlight = useRef<Set<number>>(new Set());

  const fetchProgress = useCallback(async () => {
    if (!user || !isApproved) {
      setProgress(new Map());
      setIsLoading(false);
      return;
    }

    // Only the first load shows a loading state; later ones refresh in place
    if (loadedFor.current !== user.id) setIsLoading(true);

    const { data, error } = await supabase
      .from("reading_progress")
      .select("day")
      .eq("user_id", user.id);

    if (error) {
      console.error(error);
      toast({
        title: "Your progress didn't load",
        description: "Refresh the page to try again.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    const map = new Map<number, boolean>();
    data?.forEach(row => map.set(row.day, true));
    setProgress(map);
    loadedFor.current = user.id;
    setIsLoading(false);
  }, [user, isApproved]);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  const markComplete = async (day: number) => {
    if (!user || !isApproved) return;
    if (progress.has(day)) return;
    if (inFlight.current.has(day)) return;

    inFlight.current.add(day);
    setProgress(prev => new Map(prev).set(day, true));

    const { error } = await supabase
      .from("reading_progress")
      .upsert(
        {
          user_id: user.id,
          day,
          read_at: new Date().toISOString(),
        },
        { onConflict: "user_id,day" }
      );

    inFlight.current.delete(day);

    if (error) {
      console.error(error);
      setProgress(prev => {
        const copy = new Map(prev);
        copy.delete(day);
        return copy;
      });
      toast({
        title: "That day wasn't saved",
        description: "Check your internet connection and try again.",
        variant: "destructive",
      });
      return;
    }

    fetchProgress();
  };

  const markIncomplete = async (day: number) => {
    if (!user || !isApproved) return;
    if (!progress.has(day)) return;
    if (inFlight.current.has(day)) return;

    inFlight.current.add(day);
    setProgress(prev => {
      const copy = new Map(prev);
      copy.delete(day);
      return copy;
    });

    const { error } = await supabase
      .from("reading_progress")
      .delete()
      .eq("user_id", user.id)
      .eq("day", day);

    inFlight.current.delete(day);

    if (error) {
      console.error(error);
      setProgress(prev => new Map(prev).set(day, true));
      toast({
        title: "That change wasn't saved",
        description: "Check your internet connection and try again.",
        variant: "destructive",
      });
      return;
    }

    fetchProgress();
  };

  const completedCount = progress.size;
  const progressPercentage = (completedCount / 365) * 100;

  const missedDays: number[] = [];
  const today = new Date();
  const startOfYear = new Date(today.getFullYear(), 0, 1);
  const dayOfYear = Math.ceil(
    (today.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24)
  );

  for (let i = 1; i < dayOfYear && i <= 365; i++) {
    if (!progress.has(i)) {
      missedDays.push(i);
    }
  }

  return {
    progress,
    markComplete,
    markIncomplete,
    completedCount,
    progressPercentage,
    missedDays,
    isLoading,
    refetch: fetchProgress,
  };
};
