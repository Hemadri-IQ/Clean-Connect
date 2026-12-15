import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  BarChart3,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  GraduationCap,
  HardHat,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { Brand } from "@/components/app/brand";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const DESCRIPTION =
  "Clean Connect is the campus cleanliness platform for BIET Davanagere. Report waste with a photo and location, follow every complaint to resolution, and earn recognition.";

// The home route ships no og:image, so hosting can supply the project's social preview.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Clean Connect — Every issue traceable. Every authority accountable." },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Clean Connect — Campus cleanliness, tracked to resolution" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const PILLARS = [
  {
    icon: Eye,
    title: "Every issue traceable",
    text: "Each report gets its own complaint ID and a visible timeline, from submission to verified clean-up.",
  },
  {
    icon: ShieldCheck,
    title: "Every authority accountable",
    text: "Complaints go to a responsible department and a named employee, with due times and overdue flags.",
  },
  {
    icon: Award,
    title: "Every student a contributor",
    text: "Students earn points and badges for reporting, and see the whole campus improve in a shared feed.",
  },
];

const STEPS = [
  { icon: Camera, title: "Photograph it", text: "Take a photo of the waste where you found it." },
  { icon: MapPin, title: "Pin the location", text: "Pick the department, hostel or ground and capture your GPS position." },
  { icon: UserCheck, title: "It gets assigned", text: "The responsible department and employee take ownership." },
  { icon: CheckCircle2, title: "Cleaned and verified", text: "Before-and-after photos are checked by an administrator." },
];

const ROLES = [
  {
    icon: GraduationCap,
    title: "Students",
    points: ["Report issues in six quick steps", "Track every complaint you raise", "Earn points and badges"],
  },
  {
    icon: HardHat,
    title: "College employees",
    points: ["See the complaints assigned to you", "Accept and update their status", "Upload before-and-after photos"],
  },
  {
    icon: BarChart3,
    title: "Administrators",
    points: ["Assign complaints and verify resolutions", "Department-wise and overdue analytics", "Employee performance at a glance"],
  },
];

const LIFECYCLE = [
  { label: "Submitted", text: "Photo, location and description recorded" },
  { label: "Assigned", text: "Department and employee take ownership" },
  { label: "In progress", text: "Employee accepts and starts cleaning" },
  { label: "Resolved", text: "After-cleaning photo uploaded" },
  { label: "Verified", text: "Administrator confirms the result" },
];

function Landing() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
  }, []);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-transparent bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <Link to="/">
            <Brand />
          </Link>
          <nav className="flex items-center gap-2">
            {signedIn ? (
              <Button asChild>
                <Link to="/dashboard">Open dashboard</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" className="hidden sm:inline-flex">
                  <Link to="/auth">Sign in</Link>
                </Button>
                <Button asChild>
                  <Link to="/auth">Get started</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div
            className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_80%_-10%,var(--primary-soft),transparent)]"
            aria-hidden="true"
          />
          <div className="mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-14 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center lg:pt-24">
            <div className="rise">
              <p className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground shadow-xs">
                <span className="size-1.5 rounded-full bg-primary" />
                Bapuji Institute of Engineering and Technology, Davanagere
              </p>
              <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">
                Every issue traceable.
                <br />
                Every authority accountable.
                <br />
                <span className="text-primary">Every student a contributor.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg text-muted-foreground">
                Clean Connect turns campus cleanliness from a complaint box into a transparent, community-driven
                system. Report unnoticed waste and follow it until it is gone.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg" className="h-12 px-6 text-base">
                  <Link to={signedIn ? "/dashboard" : "/auth"}>
                    {signedIn ? "Open dashboard" : "Report an issue"}
                    <ArrowRight />
                  </Link>
                </Button>
                {signedIn ? null : (
                  <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
                    <Link to="/auth">Sign in</Link>
                  </Button>
                )}
              </div>
            </div>

            <div className="rise surface relative p-6 shadow-lift [animation-delay:120ms]">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">How a complaint moves</p>
                <ClipboardCheck className="size-4 text-primary" />
              </div>
              <ol className="mt-5 space-y-0">
                {LIFECYCLE.map((s, i) => (
                  <li key={s.label} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4">
                    <div className="flex flex-col items-center">
                      <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                        {i + 1}
                      </span>
                      {i < LIFECYCLE.length - 1 ? <span className="my-1 w-px flex-1 bg-border" /> : null}
                    </div>
                    <div className="pb-5">
                      <p className="text-sm font-semibold">{s.label}</p>
                      <p className="text-sm text-muted-foreground">{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="flex items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
                <Sparkles className="size-3.5 shrink-0 text-primary" />
                AI waste classification is planned and will be switched on once the model is connected.
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16">
          <div className="grid gap-5 md:grid-cols-3">
            {PILLARS.map((p) => (
              <article key={p.title} className="surface p-6 transition-all hover:-translate-y-0.5 hover:shadow-lift">
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <p.icon className="size-5" />
                </span>
                <h2 className="mt-5 text-xl font-bold">{p.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-y bg-card">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">How it works</p>
            <h2 className="mt-2 max-w-xl text-3xl font-bold sm:text-4xl">From a photo to a verified clean-up</h2>
            <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <div className="flex items-center gap-3">
                    <span className="font-display text-4xl font-extrabold text-primary/25">0{i + 1}</span>
                    <s.icon className="size-5 text-primary" />
                  </div>
                  <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-ink text-ink-foreground">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className="max-w-xl text-3xl font-bold sm:text-4xl">One platform, three dashboards</h2>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {ROLES.map((r) => (
                <article key={r.title} className="rounded-2xl border border-sidebar-border bg-sidebar-accent/60 p-6">
                  <r.icon className="size-6 text-sidebar-primary" />
                  <h3 className="mt-4 text-xl font-bold">{r.title}</h3>
                  <ul className="mt-4 space-y-2.5 text-sm text-ink-foreground/80">
                    {r.points.map((pt) => (
                      <li key={pt} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
                        <CheckCircle2 className="mt-0.5 size-4 text-sidebar-primary" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <div className="mt-12 flex flex-col items-start justify-between gap-5 rounded-2xl bg-primary p-8 text-primary-foreground sm:flex-row sm:items-center">
              <p className="font-display text-2xl font-bold">Seen something that needs cleaning?</p>
              <Button asChild size="lg" variant="secondary" className="h-12 shrink-0 px-6 text-base">
                <Link to={signedIn ? "/dashboard" : "/auth"}>
                  {signedIn ? "Open dashboard" : "Create your account"}
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <Brand className="text-foreground" />
        <p>Bapuji Institute of Engineering and Technology, Davanagere, Karnataka</p>
      </footer>
    </div>
  );
}
