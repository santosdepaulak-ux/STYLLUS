import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Skeleton className="aspect-[3/4]" />
      <Skeleton className="aspect-[3/4]" />
      <Skeleton className="aspect-[3/4]" />
      <Skeleton className="aspect-[3/4]" />
    </div>
  );
}
