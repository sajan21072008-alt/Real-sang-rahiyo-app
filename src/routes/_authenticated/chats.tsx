import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MessageCircleHeart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/profiles";
import { Avatar } from "@/components/Avatar";

export const Route = createFileRoute("/_authenticated/chats")({
  head: () => ({ meta: [{ title: "Chats — Sang Rahiyo" }, { name: "description", content: "Your conversations on Sang Rahiyo." }, { property: "og:title", content: "Chats — Sang Rahiyo" }, { property: "og:description", content: "Your conversations on Sang Rahiyo." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Chats,
});

function Chats() {
  const { data: me } = useQuery(meQuery());
  const { data, isLoading } = useQuery({
    queryKey: ["inbox", me?.id],
    enabled: !!me,
    queryFn: async () => {
      const { data: msgs, error } = await supabase
        .from("messages")
        .select("*")
        .or(`sender_id.eq.${me!.id},receiver_id.eq.${me!.id}`)
        .order("created_at", { ascending: false })
        .limit(300);
      if (error) throw error;
      const latest = new Map<string, (typeof msgs)[number]>();
      for (const m of msgs) {
        const other = m.sender_id === me!.id ? m.receiver_id : m.sender_id;
        if (!latest.has(other)) latest.set(other, m);
      }
      const ids = [...latest.keys()];
      if (!ids.length) return [];
      const { data: people } = await supabase.from("profiles").select("id, username, display_name, avatar_url").in("id", ids);
      return ids.flatMap((id) => {
        const p = people?.find((x) => x.id === id);
        const m = latest.get(id);
        return p?.username && m ? [{ p, m }] : [];
      });
    },
  });

  return (
    <div className="px-4 pt-6">
      <h1 className="font-display text-3xl">Sang Rahiyo</h1>
      <p className="font-display text-muted-foreground">hi @{me?.username} ♡</p>
      <div className="mt-4 border-t border-border" />
      <ul className="motion-stagger mt-6 space-y-1">
        {data?.map(({ p, m }) => (
          <li key={p.id}>
            <Link to="/chat/$username" params={{ username: p.username ?? "" }} className="motion-control grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-3 hover:bg-card">
              <Avatar src={p.avatar_url} name={p.username} className="size-12" />
              <div className="min-w-0">
                <p className="truncate font-medium">@{p.username}</p>
                <p className="truncate text-sm text-muted-foreground">{m.sender_id === me?.id ? "You: " : ""}{m.body ?? "📷 Photo"}</p>
              </div>
              <span className="text-xs text-muted-foreground">{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
            </Link>
          </li>
        ))}
      </ul>
      {!isLoading && data?.length === 0 && (
        <div className="mt-20 text-center">
          <MessageCircleHeart className="mx-auto size-12 text-primary/40" />
          <p className="mt-4 text-muted-foreground">No chats yet.</p>
          <Link to="/search" className="mt-4 inline-block rounded-full bg-love px-6 py-3 text-sm font-medium text-primary-foreground shadow-love">Find someone to talk to</Link>
        </div>
      )}
    </div>
  );
}
