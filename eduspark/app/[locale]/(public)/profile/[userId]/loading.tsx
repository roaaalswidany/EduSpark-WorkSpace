export default function Loading() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-pulse">
      <div className="rounded-3xl bg-card border border-border overflow-hidden">
        <div className="h-32 bg-muted" />
        <div className="px-6 pb-6">
          <div className="-mt-12 w-24 h-24 rounded-2xl bg-muted ring-4 ring-background" />
          <div className="mt-4 space-y-2">
            <div className="h-7 w-48 bg-muted rounded" />
            <div className="h-4 w-64 bg-muted rounded" />
          </div>
          <div className="mt-5 flex gap-4">
            <div className="h-3 w-32 bg-muted rounded" />
            <div className="h-3 w-32 bg-muted rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}