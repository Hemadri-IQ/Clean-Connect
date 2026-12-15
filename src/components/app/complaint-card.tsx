import { Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { Building2, CalendarClock, MapPin } from "lucide-react";
import { OverdueBadge, Photo, StatusBadge, WasteCategory } from "@/components/app/bits";
import { categoryLabel, formatLocation, isOverdue } from "@/lib/domain";
import type { Complaint } from "@/lib/queries";

export function reportPhoto(c: Complaint) {
  return c.images.find((i) => i.kind === "report")?.url ?? null;
}

export function ComplaintCard({ complaint: c }: { complaint: Complaint }) {
  return (
    <Link
      to="/complaints/$complaintId"
      params={{ complaintId: c.id }}
      className="surface group flex flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
    >
      <div className="relative">
        <Photo
          url={reportPhoto(c)}
          alt={`Reported waste at ${c.location_name}`}
          className="aspect-[4/3] w-full"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <StatusBadge status={c.status} className="shadow-sm" />
          {isOverdue(c) ? <OverdueBadge /> : null}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <span className="font-mono font-semibold text-foreground">{c.code}</span>
          <span className="inline-flex items-center gap-1">
            <CalendarClock className="size-3.5" />
            <time dateTime={c.created_at} title={new Date(c.created_at).toLocaleString()}>
              {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
            </time>
          </span>
        </div>
        <div>
          <p className="flex items-start gap-1.5 text-sm font-semibold">
            <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
            <span className="min-w-0">
              {formatLocation(c)}
              <span className="block text-xs font-normal text-muted-foreground">
                {categoryLabel(c.location_category)}
              </span>
            </span>
          </p>
          <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{c.description}</p>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-2 border-t pt-3">
          <WasteCategory value={c.waste_category} />
          {c.department ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Building2 className="size-3.5" />
              {c.department.name}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

export function ComplaintRow({ complaint: c }: { complaint: Complaint }) {
  return (
    <Link
      to="/complaints/$complaintId"
      params={{ complaintId: c.id }}
      className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-lg p-2.5 transition-colors hover:bg-muted/70 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:grid-cols-[auto_minmax(0,1fr)_auto]"
    >
      <Photo url={reportPhoto(c)} alt="" className="size-14 shrink-0 rounded-lg" />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{formatLocation(c)}</p>
        <p className="truncate text-xs text-muted-foreground">
          <span className="font-mono">{c.code}</span> ·{" "}
          {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
        </p>
      </div>
      <div className="col-span-2 flex flex-wrap gap-1.5 sm:col-span-1 sm:justify-end">
        {isOverdue(c) ? <OverdueBadge /> : null}
        <StatusBadge status={c.status} />
      </div>
    </Link>
  );
}
