import React from "react";
import Brand from "@/components/Brand";
import OpenBible from "@/components/OpenBible";

/** Sign-in screens: the open Bible on one side, the form on the other. */
export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-2">
      <header className="masthead relative h-64 overflow-hidden px-5 py-5 sm:h-80 sm:px-8 lg:h-auto lg:p-12">
        <Brand />
        <h1 className="display relative z-10 mt-6 text-[3.25rem] uppercase sm:text-7xl lg:mt-16 lg:text-[clamp(5rem,7.6vw,7.5rem)]">
          Read the
          <br />
          Bible in
          <br />
          one year
        </h1>
        <OpenBible
          complete={0.75}
          className="absolute -bottom-10 -right-12 w-[17rem] sm:w-[25rem] lg:-bottom-4 lg:-right-8 lg:w-[80%]"
        />
      </header>
      <main className="flex justify-center px-5 py-10 sm:px-8 lg:items-center lg:py-14">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
