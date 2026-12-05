import { createFileRoute, Link, Outlet, redirect, useLocation } from "@tanstack/react-router";
import { AnimatedPage, NavGlow } from "@/components/AppMotion";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Heart, MessageCircleHeart, Search, UserRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/profiles";
import { normalizeUsername, usernameError } from "@/lib/username";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/" });
  },
  component: Layout,
});

function useIncomingMessages(myId: string | undefined) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!myId) return;
    const channel = supabase
      .channel(`inbox-${myId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `receiver_id=eq.${myId}` }, () => {
        qc.invalidateQueries({ queryKey: ["inbox"] });
        qc.invalidateQueries({ queryKey: ["thread"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc, myId]);
}

function Layout() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const { data: me, isLoading } = useQuery(meQuery());
  useIncomingMessages(me?.id);

  if (isLoading || !me) {
    return <div className="flex min-h-screen items-center justify-center bg-background"><Heart className="size-8 animate-pulse fill-primary text-primary" /></div>;
  }
  if (!me.username) return <Onboarding />;

  return (
    <div className="min-h-screen bg-background bg-soft">
      <div className="mx-auto flex min-h-screen max-w-xl flex-col pb-20">
        <AnimatedPage key={pathname}><Outlet /></AnimatedPage>
      </div>
      <nav className="app-nav fixed inset-x-0 bottom-0 border-t border-border bg-card/90 backdrop-blur">
        <div className="mx-auto grid max-w-xl grid-cols-3">
          <NavItem to="/chats" icon={<MessageCircleHeart className="size-5" />} label="Chats" />
          <NavItem to="/search" icon={<Search className="size-5" />} label="Search" />
          <Link to="/u/$username" params={{ username: me.username }} className="flex flex-col items-center gap-1 py-3 text-xs text-muted-foreground" activeProps={{ className: "text-primary" }}>
            {({ isActive }) => <>{isActive && <NavGlow />}<UserRound className="size-5" />Profile</>}
          </Link>
        </div>
      </nav>
    </div>
  );
}

function NavItem({ to, icon, label }: { to: "/chats" | "/search"; icon: React.ReactNode; label: string }) {
  return (
    <Link to={to} className="flex flex-col items-center gap-1 py-3 text-xs text-muted-foreground" activeProps={{ className: "text-primary" }}>
      {({ isActive }) => <>{isActive && <NavGlow />}{icon}{label}</>}
    </Link>
  );
}

function Onboarding() {
  const qc = useQueryClient();
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const err = value ? usernameError(value) : null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const problem = usernameError(value);
    if (problem) {
      toast.error(problem);
      return;
    }
    setSaving(true);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("profiles").upsert({ id: u.user!.id, username: normalizeUsername(value) });
    setSaving(false);
    if (error) {
      toast.error(error.code === "23505" ? "That username is taken, try another" : "Couldn't save your username");
      return;
    }
    qc.invalidateQueries({ queryKey: ["me"] });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background bg-soft px-6">
      <form onSubmit={save} className="w-full max-w-sm rounded-3xl border border-border bg-card p-8 shadow-love">
        <Heart className="mx-auto mb-4 size-8 fill-primary text-primary" />
        <h1 className="text-center font-display text-3xl">Pick your username</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">It must include an underscore, like <span className="font-medium text-primary">priya_love</span></p>
        <div className="mt-6">
          <Input aria-label="Username" placeholder="your_name" value={value} onChange={(e) => setValue(e.target.value)} className="h-12 rounded-full px-5" />
          <p className="mt-2 min-h-5 px-2 text-xs text-destructive">{err}</p>
        </div>
        <Button type="submit" disabled={saving || !!err || !value} className="mt-2 h-12 w-full rounded-full bg-love shadow-love">Continue</Button>
      </form>
    </main>
  );
}
