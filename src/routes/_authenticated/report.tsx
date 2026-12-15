import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Camera, Check, CheckCircle2, Crosshair, Loader2, MapPin, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, PageLoading, RouteError } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useMe } from "@/hooks/use-me";
import { supabase } from "@/integrations/supabase/client";
import { LOCATION_CATEGORIES, type LocationCategory } from "@/lib/domain";
import { locationsQuery, PHOTO_BUCKET } from "@/lib/queries";
import { cn } from "@/lib/utils";

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const ELSEWHERE = "__elsewhere__";

export const Route = createFileRoute("/_authenticated/report")({
  head: () => ({ meta: [{ title: "Report an issue — Clean Connect" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(locationsQuery),
  pendingComponent: PageLoading,
  errorComponent: RouteError,
  notFoundComponent: () => <p>Not found.</p>,
  component: ReportPage,
});

function Step({ n, title, done, children }: { n: number; title: string; done: boolean; children: ReactNode }) {
  return (
    <section className="surface p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-colors",
            done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
          )}
        >
          {done ? <Check className="size-4" /> : n}
        </span>
        <h2 className="text-base font-semibold">
          <span className="text-muted-foreground">Step {n}.</span> {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

interface Gps {
  latitude: number;
  longitude: number;
  accuracy: number;
}

function ReportPage() {
  const { user } = useMe();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: locations } = useSuspenseQuery(locationsQuery);

  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [category, setCategory] = useState<LocationCategory | "">("");
  const [place, setPlace] = useState("");
  const [customPlace, setCustomPlace] = useState("");
  const [floor, setFloor] = useState("");
  const [room, setRoom] = useState("");
  const [area, setArea] = useState("");
  const [gps, setGps] = useState<Gps | null>(null);
  const [gpsState, setGpsState] = useState<"idle" | "locating" | "failed">("idle");
  const [description, setDescription] = useState("");
  const [submitted, setSubmitted] = useState<{ id: string; code: string } | null>(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const config = LOCATION_CATEGORIES.find((c) => c.value === category);
  const places = locations.filter((l) => l.category === category);
  const placeName = (place === ELSEWHERE ? customPlace : place).trim();

  function pickFile(f: File | undefined) {
    if (!f) return;
    if (!f.type.startsWith("image/")) return void toast.error("Please choose a photo.");
    if (f.size > MAX_PHOTO_BYTES) return void toast.error("That photo is larger than 10 MB.");
    setFile(f);
  }

  function locate() {
    if (!("geolocation" in navigator)) {
      setGpsState("failed");
      return;
    }
    setGpsState("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy });
        setGpsState("idle");
      },
      () => setGpsState("failed"),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  const submit = useMutation({
    mutationFn: async () => {
      if (!file || !config) throw new Error("Add a photo and choose a location first.");
      const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const upload = await supabase.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: file.type });
      if (upload.error) throw new Error(`The photo could not be uploaded: ${upload.error.message}`);

      const { data, error } = await supabase
        .from("complaints")
        .insert({
          description: description.trim(),
          location_category: config.value,
          location_name: placeName,
          floor: config.fields.includes("floor") && floor.trim() ? floor.trim() : null,
          room: config.fields.includes("room") && room.trim() ? room.trim() : null,
          area_detail: config.fields.includes("area") && area.trim() ? area.trim() : null,
          latitude: gps?.latitude ?? null,
          longitude: gps?.longitude ?? null,
          gps_accuracy_m: gps ? Math.round(gps.accuracy) : null,
        })
        .select("id, code")
        .single();
      if (error) throw new Error(error.message);

      const image = await supabase.from("complaint_images").insert({ complaint_id: data.id, kind: "report", path });
      if (image.error) throw new Error(`The report was saved, but its photo was not attached: ${image.error.message}`);
      return data;
    },
    onSuccess: async (data) => {
      setSubmitted(data);
      await queryClient.invalidateQueries();
      await router.invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const ready = Boolean(file && config && placeName && description.trim().length >= 5);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (ready && !submit.isPending) submit.mutate();
  }

  if (submitted) {
    return (
      <div className="surface rise mx-auto max-w-lg p-8 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <CheckCircle2 className="size-7" />
        </span>
        <h1 className="mt-5 text-2xl font-bold">Report submitted</h1>
        <p className="mt-2 text-sm text-muted-foreground">Your complaint ID is</p>
        <p className="mt-1 font-mono text-2xl font-semibold text-primary">{submitted.code}</p>
        <p className="mt-3 text-sm text-muted-foreground">You earned 10 activity points. Thank you for keeping the campus clean.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link to="/complaints/$complaintId" params={{ complaintId: submitted.id }}>
              Track this complaint
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-2xl space-y-5">
      <PageHeader title="Report an issue" description="Six quick steps. A clear photo and an exact location get it cleaned faster." />

      <Step n={1} title="Upload a photograph of the waste" done={Boolean(file)}>
        <input
          ref={fileInput}
          id="photo"
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Photograph of the waste"
          onChange={(e) => pickFile(e.target.files?.[0])}
        />
        {preview ? (
          <div className="relative overflow-hidden rounded-xl border">
            <img src={preview} alt="Selected photograph" className="max-h-80 w-full object-cover" />
            <Button
              type="button"
              size="icon"
              variant="secondary"
              className="absolute right-3 top-3 shadow-sm"
              aria-label="Remove photo"
              onClick={() => {
                setFile(null);
                if (fileInput.current) fileInput.current.value = "";
              }}
            >
              <X />
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-input px-6 py-10 text-center transition-colors hover:border-primary hover:bg-primary-soft/50 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
          >
            <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Camera className="size-5" />
            </span>
            <span className="text-sm font-semibold">Take or choose a photo</span>
            <span className="text-xs text-muted-foreground">JPG or PNG, up to 10 MB</span>
          </button>
        )}
      </Step>

      <Step n={2} title="Select the location category" done={Boolean(category)}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Location category">
          {LOCATION_CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              role="radio"
              aria-checked={category === c.value}
              onClick={() => {
                setCategory(c.value);
                setPlace("");
                setCustomPlace("");
                setFloor("");
                setRoom("");
                setArea("");
              }}
              className={cn(
                "rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                category === c.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card hover:border-primary hover:bg-primary-soft/50",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
      </Step>

      <Step n={3} title="Location details" done={Boolean(placeName)}>
        {!config ? (
          <p className="text-sm text-muted-foreground">Choose a category above to see the matching fields.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="place">{config.placeLabel}</Label>
              <Select value={place} onValueChange={setPlace}>
                <SelectTrigger id="place">
                  <SelectValue placeholder={`Select ${config.placeLabel.toLowerCase()}`} />
                </SelectTrigger>
                <SelectContent>
                  {places.map((p) => (
                    <SelectItem key={p.id} value={p.name}>
                      {p.name}
                    </SelectItem>
                  ))}
                  <SelectItem value={ELSEWHERE}>Somewhere else…</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {place === ELSEWHERE ? (
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="custom-place">Name of the place</Label>
                <Input id="custom-place" value={customPlace} maxLength={120} onChange={(e) => setCustomPlace(e.target.value)} />
              </div>
            ) : null}
            {config.fields.includes("floor") ? (
              <div className="space-y-1.5">
                <Label htmlFor="floor">Floor</Label>
                <Input id="floor" value={floor} maxLength={60} placeholder="e.g. 2" onChange={(e) => setFloor(e.target.value)} />
              </div>
            ) : null}
            {config.fields.includes("room") ? (
              <div className="space-y-1.5">
                <Label htmlFor="room">{config.roomLabel}</Label>
                <Input id="room" value={room} maxLength={60} onChange={(e) => setRoom(e.target.value)} />
              </div>
            ) : null}
            {config.fields.includes("area") ? (
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="area">{config.areaLabel}</Label>
                <Input id="area" value={area} maxLength={200} onChange={(e) => setArea(e.target.value)} />
              </div>
            ) : null}
          </div>
        )}
      </Step>

      <Step n={4} title="Capture your GPS location" done={Boolean(gps)}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 text-sm">
            {gps ? (
              <p className="flex items-center gap-2 font-medium">
                <MapPin className="size-4 shrink-0 text-primary" />
                <span className="font-mono">
                  {gps.latitude.toFixed(5)}, {gps.longitude.toFixed(5)}
                </span>
                <span className="text-muted-foreground">± {Math.round(gps.accuracy)} m</span>
              </p>
            ) : gpsState === "failed" ? (
              <p className="text-destructive">
                Your location could not be read. Allow location access and try again, or continue without it.
              </p>
            ) : (
              <p className="text-muted-foreground">Stand near the waste and capture your position. Optional, but it helps staff find the spot.</p>
            )}
          </div>
          <Button type="button" variant="outline" onClick={locate} disabled={gpsState === "locating"} className="shrink-0">
            {gpsState === "locating" ? <Loader2 className="animate-spin" /> : <Crosshair />}
            {gps ? "Capture again" : "Capture location"}
          </Button>
        </div>
      </Step>

      <Step n={5} title="Describe the issue" done={description.trim().length >= 5}>
        <Label htmlFor="description" className="sr-only">
          Description
        </Label>
        <Textarea
          id="description"
          rows={4}
          maxLength={1000}
          value={description}
          placeholder="What kind of waste is it, and how much?"
          onChange={(e) => setDescription(e.target.value)}
        />
        <p className="mt-1.5 text-right text-xs text-muted-foreground">{description.length}/1000</p>
      </Step>

      <Step n={6} title="Submit the complaint" done={false}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {ready ? "Everything needed is filled in." : "A photo, a location and a short description are required."}
          </p>
          <Button type="submit" size="lg" disabled={!ready || submit.isPending} className="shrink-0">
            {submit.isPending ? <Loader2 className="animate-spin" /> : null}
            {submit.isPending ? "Submitting…" : "Submit complaint"}
          </Button>
        </div>
      </Step>
    </form>
  );
}
