/** Church logo and plan name, used at the top of every page. */
export default function Brand() {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <img src="/bethesda-logo-192.png" alt="" width={48} height={48} className="h-12 w-12 shrink-0" />
      <p className="text-base leading-tight sm:text-lg sm:leading-tight">
        <span className="block font-bold">Bethesda Church</span>
        <span className="block whitespace-nowrap text-sm sm:text-base">365-day reading plan</span>
      </p>
    </div>
  );
}
