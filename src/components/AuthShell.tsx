import React from "react";
import Brand from "@/components/Brand";
import SiteFooter from "@/components/SiteFooter";
import OpenBible from "@/components/OpenBible";

/** Sign-in screens: the lit Bible fills the page and the form sits on a sheet over it. */
export default function AuthShell({ children, story }: { children: React.ReactNode; story?: React.ReactNode }) {
  return (
    <>
    <div className="stage relative min-h-screen overflow-hidden" style={{ "--light": "44% 74%" } as React.CSSProperties}>
      <div className="mx-auto grid min-h-screen max-w-[88rem] lg:grid-cols-[minmax(0,1fr)_29rem] lg:gap-10">
        <header className="relative px-5 pb-40 pt-5 sm:px-10 sm:pb-64 sm:pt-8 lg:pb-0">
          <Brand />
          <h1 className="display relative mt-8 text-[clamp(3.5rem,17vw,8rem)] sm:mt-10 lg:text-[clamp(6rem,9.5vw,9.5rem)]">
            365-days Bible
            <br />
            Reading Plan,
            <br />
            <span className="text-[var(--gold)]">{new Date().getFullYear()}</span>
          </h1>
          <OpenBible
            complete={0.5}
            className="pointer-events-none absolute -bottom-10 -right-10 w-[21rem] sm:w-[32rem] lg:-bottom-10 lg:-right-16 lg:w-[43rem]"
          />
        </header>
        <main className="relative flex items-end sm:px-10 sm:pb-10 lg:items-center lg:px-0 lg:py-10 lg:pr-10">
          <div className="sheet w-full px-5 py-8 max-sm:rounded-b-none sm:p-10">{children}</div>
        </main>
      </div>
    </div>
    {story}
    <SiteFooter />
    </>
  );
}
