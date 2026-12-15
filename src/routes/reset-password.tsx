import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Brand } from "@/components/app/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — Clean Connect" },
      { name: "description", content: "Choose a new password for your Clean Connect account." },
      { property: "og:title", content: "Choose a new password — Clean Connect" },
      { property: "og:description", content: "Choose a new password for your Clean Connect account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<"checking" | "ready" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // The reset link signs the person in for recovery; without that session the link is not usable.
    void supabase.auth.getSession().then(({ data }) => setState(data.session ? "ready" : "invalid"));
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Your password has been changed.");
    await navigate({ to: "/dashboard", replace: true });
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-8 inline-block">
          <Brand />
        </Link>
        {state === "checking" ? (
          <Loader2 className="animate-spin text-muted-foreground" aria-label="Checking your link" />
        ) : state === "invalid" ? (
          <>
            <h1 className="text-2xl font-bold">This link has expired</h1>
            <p className="mt-2 text-sm text-muted-foreground">Request a new password reset link from the sign-in page.</p>
            <Button asChild className="mt-6">
              <Link to="/auth">Go to sign in</Link>
            </Button>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold">Choose a new password</h1>
            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="new-password">New password</Label>
                <Input id="new-password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                <p className="text-xs text-muted-foreground">At least 8 characters.</p>
              </div>
              <Button type="submit" className="h-11 w-full" disabled={busy}>
                {busy ? <Loader2 className="animate-spin" /> : null}
                Save new password
              </Button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
