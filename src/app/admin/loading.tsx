export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 w-44 rounded-lg bg-zinc-800" />
          <div className="h-4 w-64 rounded-md bg-zinc-800/70" />
        </div>
        <div className="h-10 w-32 rounded-lg bg-zinc-800" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-xl border border-zinc-800 bg-zinc-900/70 p-5 space-y-3"
          >
            <div className="h-3.5 w-24 rounded bg-zinc-800" />
            <div className="h-7 w-32 rounded bg-zinc-800" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-64 rounded-xl border border-zinc-800 bg-zinc-900/70" />
        <div className="h-64 rounded-xl border border-zinc-800 bg-zinc-900/70" />
      </div>
    </div>
  );
}
