import { useEffect, useState } from "react";

/** The current date, kept right if the page stays open past midnight or the phone wakes up the next day. */
export const useNow = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const check = () => {
      const next = new Date();
      setNow(prev => (prev.toDateString() === next.toDateString() ? prev : next));
    };
    const timer = setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, []);
  return now;
};
