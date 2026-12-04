import { Card, Skeleton } from "@/components/ui/card";

/** Skeleton shaped like the dashboard: header, 4 KPI cards, then three 1 + 2 rows. */
export default function DashboardLoading() {
  return (
    <div role="status" aria-label="Loading dashboard">
      <div className="mb-7">
        <Skeleton className="h-9 w-80 max-w-full" />
        <Skeleton className="mt-2.5 h-5 w-96 max-w-full" />
      </div>
      <div className="mb-4.5 grid grid-cols-1 gap-4.5 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i}>
            <div className="flex justify-between">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="size-9 rounded-lg" />
            </div>
            <Skeleton className="mt-3 h-9 w-28" />
            <Skeleton className="mt-3 h-5 w-36" />
          </Card>
        ))}
      </div>
      {[0, 1, 2].map((row) => (
        <div
          key={row}
          className="mb-4.5 grid grid-cols-1 gap-4.5 lg:grid-cols-3"
        >
          <Card className={row === 0 ? "" : "lg:col-span-2"}>
            <Skeleton className="h-6 w-44" />
            <Skeleton className="mt-4 h-52 w-full rounded-lg" />
          </Card>
          <Card className={row === 0 ? "lg:col-span-2" : ""}>
            <Skeleton className="h-6 w-36" />
            <Skeleton className="mt-4 h-52 w-full rounded-lg" />
          </Card>
        </div>
      ))}
    </div>
  );
}
