export default function SiteFooter() {
  return (
    <footer className="mt-24 bg-[#10173a] text-[#ffe2c2]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-baseline justify-between gap-x-8 gap-y-1 px-5 py-8 text-base sm:px-8">
        <p className="font-semibold">Bethesda Church, Hyderabad</p>
        <p>365-day Bible reading plan, {new Date().getFullYear()}</p>
      </div>
    </footer>
  );
}
