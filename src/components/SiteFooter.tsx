export default function SiteFooter() {
  return (
    <footer className="mt-16 border-t">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-8 gap-y-1 px-4 py-6 text-muted-foreground sm:px-8">
        <p>Bethesda Church, Hyderabad</p>
        <p>Bible reading plan {new Date().getFullYear()}</p>
      </div>
    </footer>
  );
}
