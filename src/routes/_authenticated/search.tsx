import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { normalizeUsername } from "@/lib/username";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/Avatar";

export const Route = createFileRoute("/_authenticated/search")({
  head: () => ({ meta: [{ title: "Search — Sang Rahiyo" }, { name: "description", content: "Find your people by username on Sang Rahiyo." }, { property: "og:title", content: "Search — Sang Rahiyo" }, { property: "og:description", content: "Find your people by username on Sang Rahiyo." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: SearchPage,
});

function SearchPage() {
  const [q, setQ] = useState("");
  const term = normalizeUsername(q).replace(/[^a-z0-9_]/g, "");
  const { data = [], isFetching } = useQuery({
    queryKey: ["search", term],
    enabled: term.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("id, username, display_name, avatar_url").ilike("username", `%${term}%`).not("username", "is", null).limit(20);
      if (error) throw error;
      return data;
    },
  });
  return (
    <div className="px-4 pt-6">
      <h1 className="font-display text-3xl">Find your people</h1>
      <div className="relative mt-4">
        <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input autoFocus aria-label="Search username" placeholder="Search @username" value={q} onChange={(e) => setQ(e.target.value)} className="h-12 rounded-full bg-card pl-11" />
      </div>
      <ul className="motion-stagger mt-4 space-y-1">
        {data.map((p) => (
          <li key={p.id}>
            <Link to="/u/$username" params={{ username: p.username ?? "" }} className="motion-control flex items-center gap-3 rounded-2xl p-3 hover:bg-card">
              <Avatar src={p.avatar_url} name={p.username} />
              <div className="min-w-0">
                <p className="truncate font-medium">@{p.username}</p>
                <p className="truncate text-sm text-muted-foreground">{p.display_name}</p>
              </div>
            </Link>
          </li>
        ))}
        {term && !isFetching && data.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">No one found with that username</p>}
      </ul>
    </div>
  );
}
