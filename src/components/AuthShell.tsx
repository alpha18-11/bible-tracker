import React from "react";
import OpenBible from "@/components/OpenBible";

/** Sign-in screens: the open Bible on one side, the form on the other. */
export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
      <div className="dawn relative h-[22rem] overflow-hidden px-6 py-6 sm:h-[26rem] lg:h-auto lg:p-10">
        <div className="relative z-10 flex items-center gap-3">
          <img src="/bethesda-logo-192.png" alt="" width={48} height={48} className="h-12 w-12" />
          <p className="text-lg font-semibold">Bethesda Church, Hyderabad</p>
        </div>
        <p className="display relative z-10 mt-7 text-[4rem] uppercase sm:text-8xl lg:mt-14 lg:text-[clamp(6rem,9.5vw,10rem)]">
          The whole
          <br />
          Bible, in
          <br />a year
        </p>
        <OpenBible
          complete={0.35}
          className="absolute -bottom-16 -right-16 w-[21rem] sm:w-[30rem] lg:-bottom-6 lg:-right-10 lg:w-[88%]"
        />
      </div>
      <main className="flex justify-center px-6 py-10 lg:items-center lg:py-14">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
