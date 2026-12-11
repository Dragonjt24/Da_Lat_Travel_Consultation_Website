export function LocationCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#26352D]/10 bg-white">
      <div className="aspect-[4/3] w-full animate-pulse bg-[#DDEBE3]/60" />
      <div className="space-y-3 p-5">
        <div className="h-3.5 w-2/5 animate-pulse rounded bg-[#DDEBE3]/80" />
        <div className="h-5 w-4/5 animate-pulse rounded bg-[#26352D]/10" />
        <div className="h-4 w-full animate-pulse rounded bg-[#26352D]/5" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-4 w-24 animate-pulse rounded bg-[#DDEBE3]/70" />
          <div className="h-4 w-16 animate-pulse rounded bg-[#26352D]/10" />
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2.5 rounded-2xl border border-[#26352D]/10 bg-white p-5">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="h-11 w-full animate-pulse rounded-xl bg-[#DDEBE3]/40" />
      ))}
    </div>
  );
}
