/** Church logo and name, used in every header. */
export default function Brand() {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <img src="/bethesda-logo-192.png" alt="" width={40} height={40} className="h-10 w-10 shrink-0" />
      <span className="whitespace-nowrap text-base font-semibold leading-tight">Bethesda Church</span>
    </span>
  );
}
