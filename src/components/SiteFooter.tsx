export default function SiteFooter() {
  return (
    <footer className="bg-[#04091a] text-[#dce8ff]">
      <div className="mx-auto flex max-w-[80rem] flex-wrap items-center justify-between gap-x-10 gap-y-5 px-4 py-10 sm:px-8">
        <div className="flex items-center gap-4">
          <img src="/bethesda-logo-192.png" alt="" width={64} height={64} className="h-16 w-16" />
          <p className="text-lg font-semibold leading-snug">
            Bethesda Church
            <span className="block text-base font-normal text-[#dce8ff]/80">Hyderabad</span>
          </p>
        </div>
        <p className="text-[#dce8ff]/80">365-days Bible Reading Plan, {new Date().getFullYear()}</p>
      </div>
    </footer>
  );
}
