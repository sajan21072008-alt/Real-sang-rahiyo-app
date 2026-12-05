import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ImagePlus, Loader2, SendHorizontal } from "lucide-react";
import { ImageViewer } from "@/components/ImageViewer";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { meQuery, profileByUsernameQuery } from "@/lib/profiles";
import { uploadImage } from "@/lib/media";
import { Avatar, MediaImage } from "@/components/Avatar";
import { cn } from "@/lib/utils";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/chat/$username")({
  head: ({ params }) => ({ meta: [{ title: `Chat with @${params.username} — Sang Rahiyo` }, { name: "description", content: "Private conversations on Sang Rahiyo." }, { property: "og:title", content: `Chat with @${params.username} — Sang Rahiyo` }, { property: "og:description", content: "Private conversations on Sang Rahiyo." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Thread,
});

function Thread() {
  const reduced = useReducedMotion();
  const { username } = Route.useParams();
  const qc = useQueryClient();
  const { data: me } = useQuery(meQuery());
  const { data: other, isLoading } = useQuery(profileByUsernameQuery(username));
  const [text, setText] = useState("");
  const [viewing, setViewing] = useState<string | null>(null);
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const key = ["thread", me?.id, other?.id];

  const { data: msgs = [] } = useQuery({
    queryKey: key,
    enabled: !!me && !!other,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .or(`and(sender_id.eq.${me!.id},receiver_id.eq.${other!.id}),and(sender_id.eq.${other!.id},receiver_id.eq.${me!.id})`)
        .order("created_at", { ascending: true })
        .limit(500);
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
      endRef.current?.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
  }, [msgs.length, pendingPhoto, reduced]);

  const send = useMutation({
    mutationFn: async (input: { body?: string; file?: File }) => {
      const image_url = input.file ? await uploadImage(me!.id, input.file) : null;
      const { error } = await supabase.from("messages").insert({ sender_id: me!.id, receiver_id: other!.id, body: input.body ?? null, image_url });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["thread"] });
      qc.invalidateQueries({ queryKey: ["inbox"] });
    },
    onError: () => toast.error("Message didn't send"),
    onSettled: () => setPendingPhoto(null),
  });

  if (!isLoading && !other) return <p className="p-10 text-center text-muted-foreground">No one with that username.</p>;

  return (
    <div className="flex h-[calc(100vh-5rem)] flex-col">
      <header className="flex items-center gap-3 border-b border-border bg-card/80 px-4 py-3 backdrop-blur">
        <Link to="/chats" aria-label="Back"><ArrowLeft className="size-5" /></Link>
        <Link to="/u/$username" params={{ username }} className="flex min-w-0 items-center gap-3">
          <Avatar src={other?.avatar_url} name={username} className="size-9" />
          <div className="min-w-0"><p className="truncate font-medium">@{username}</p><p className="truncate text-xs text-muted-foreground">{other?.display_name}</p></div>
        </Link>
      </header>
      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {msgs.length === 0 && <p className="mt-10 text-center font-display text-muted-foreground">Say hello to @{username} ♡</p>}
        {msgs.map((m, index) => {
          const mine = m.sender_id === me?.id;
          return (
            <motion.div key={m.id} initial={reduced || index < msgs.length - 12 ? false : { opacity: 0, y: 14, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 340, damping: 25 }} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[75%] overflow-hidden rounded-3xl text-sm", mine ? "rounded-br-md bg-love text-primary-foreground shadow-love" : "rounded-bl-md bg-card text-card-foreground")}>
                {m.image_url && (
                  <Button type="button" variant="ghost" aria-label="Open photo" onClick={() => setViewing(m.image_url)} className="block h-auto w-full overflow-hidden rounded-none p-0">
                    <MediaImage path={m.image_url} className="max-h-72 w-full object-cover" />
                  </Button>
                )}
                {m.body && <p className="whitespace-pre-wrap break-words px-4 py-2">{m.body}</p>}
              </div>
            </motion.div>
          );
        })}
        {pendingPhoto && (
          <div className="flex justify-end">
            <div className="upload-motion photo-reveal relative max-w-[75%] overflow-hidden rounded-3xl rounded-br-md shadow-love">
              <img src={pendingPhoto} alt="" className="max-h-72 w-full object-cover opacity-60" />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-foreground/20 text-primary-foreground">
                <Loader2 className="size-8 animate-spin" />
                <span className="text-xs font-semibold">Sending…</span>
              </div>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const body = text.trim();
          if (!body || !other) return;
          setText("");
          send.mutate({ body });
        }}
        className="flex items-center gap-2 border-t border-border bg-card/80 px-3 py-3 backdrop-blur"
      >
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) { setPendingPhoto(URL.createObjectURL(f)); send.mutate({ file: f }); } e.target.value = ""; }} />
        <Button type="button" variant="ghost" size="icon" aria-label="Send photo" disabled={!!pendingPhoto} onClick={() => fileRef.current?.click()} className="shrink-0 rounded-full text-primary"><ImagePlus className="size-5" /></Button>
        <input aria-label="Message" value={text} onChange={(e) => setText(e.target.value)} placeholder="Message…" className="h-11 min-w-0 flex-1 rounded-full border border-input bg-background px-4 text-sm outline-hidden transition-shadow focus:border-primary focus:ring-2 focus:ring-primary/15" />
        <Button type="submit" size="icon" aria-label="Send" className="shrink-0 rounded-full bg-love shadow-love">{send.isPending ? <Loader2 className="size-4 animate-spin" /> : <SendHorizontal className="size-4" />}</Button>
      </form>
      {viewing && <ImageViewer path={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}
