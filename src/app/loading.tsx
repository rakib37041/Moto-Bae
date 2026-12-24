import { Bike } from "lucide-react";

export default function RootLoading() {
  return (
    <div className="min-h-screen bg-white text-zinc-950 flex flex-col items-center justify-center gap-4 p-6">
      <div className="relative flex items-center justify-center">
        <div className="h-14 w-14 rounded-full border-2 border-zinc-200 border-t-orange-500 animate-spin" />
        <div className="absolute flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500 text-white shadow-sm shadow-orange-500/25">
          <Bike className="h-4 w-4" />
        </div>
      </div>
      <p className="text-xs font-medium tracking-widest uppercase text-zinc-500 animate-pulse">
        Loading Moto Bae...
      </p>
    </div>
  );
}
