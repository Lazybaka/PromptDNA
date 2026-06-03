import { cn } from "@/lib/utils";

export function Skeleton({ className }: Readonly<{ className?: string }>): React.ReactElement {
  return <div className={cn("animate-pulse rounded-md bg-muted", className)} />;
}

export function AnalysisSkeleton(): React.ReactElement {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="rounded-lg border bg-card p-5">
          <div className="mb-5 flex items-center gap-3">
            <Skeleton className="size-9" />
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="space-y-3">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
