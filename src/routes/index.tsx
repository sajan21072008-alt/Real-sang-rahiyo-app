import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sang Rahiyo — stay close, chat with love" },
      { name: "description", content: "Chat, share photos and stay close to the people you love on Sang Rahiyo." },
      { property: "og:title", content: "Sang Rahiyo — stay close, chat with love" },
      { property: "og:description", content: "Chat, share photos and stay close to the people you love." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const G = () => (
  <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
);

function Index() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/chats", replace: true });
    });
  }, [navigate]);

  async function signIn() {
    setBusy(true);
    const res = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (res.error) {
      toast.error("Couldn't sign you in. Please try again.");
      setBusy(false);
      return;
    }
    if (res.redirected) return;
    navigate({ to: "/chats", replace: true });
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background bg-soft px-6">
      <Heart className="love-float absolute left-[12%] top-[18%] size-10 fill-primary/15 text-primary/20" />
      <Heart className="love-float-late absolute bottom-[16%] right-[14%] size-16 fill-primary-glow/15 text-primary-glow/25" />
      <div className="motion-stagger relative w-full max-w-sm text-center">
        <div className="mx-auto mb-6 flex size-20 items-center justify-center rounded-[2rem] bg-love shadow-love">
          <Heart className="love-heartbeat size-10 fill-primary-foreground text-primary-foreground" />
        </div>
        <h1 className="font-display text-5xl text-foreground">Sang Rahiyo</h1>
        <p className="mt-3 font-display text-lg text-muted-foreground">stay close, always</p>
        <p className="mt-6 text-sm text-muted-foreground">Chat with the ones you love, share little moments in photos, and find friends by their username.</p>
        <Button
          variant="outline"
          onClick={signIn}
          disabled={busy}
          className="mx-auto mt-10 h-11 gap-3 rounded-full bg-card px-4 shadow-love"
        >
          <G />
          Continue with Google
        </Button>
      </div>
    </main>
  );
}
