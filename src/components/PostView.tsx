import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Heart, MessageCircle, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Avatar, MediaImage } from "@/components/Avatar";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Post = Tables<"posts">;
type Owner = { username: string | null; avatar_url: string | null };

export function PostView({ post, owner, meId, onClose }: { post: Post; owner: Owner; meId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [text, setText] = useState("");

  const { data: likes = [] } = useQuery({
    queryKey: ["likes", post.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("post_likes").select("user_id").eq("post_id", post.id);
      if (error) throw error;
      return data;
    },
  });
  const { data: comments = [] } = useQuery({
    queryKey: ["comments", post.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("post_comments")
        .select("id, body, user_id, created_at, profiles(username, avatar_url)")
        .eq("post_id", post.id)
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });
  const liked = likes.some((l) => l.user_id === meId);

  const toggleLike = useMutation({
    mutationFn: async () => {
      const { error } = liked
        ? await supabase.from("post_likes").delete().eq("post_id", post.id).eq("user_id", meId)
        : await supabase.from("post_likes").insert({ post_id: post.id, user_id: meId });
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["likes", post.id] }),
    onError: () => toast.error("Couldn't update like"),
  });
  const addComment = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("post_comments").insert({ post_id: post.id, user_id: meId, body: text.trim() });
      if (error) throw error;
    },
    onSuccess: () => { setText(""); qc.invalidateQueries({ queryKey: ["comments", post.id] }); },
    onError: () => toast.error("Couldn't add comment"),
  });
  const delComment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("post_comments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["comments", post.id] }),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex h-dvh w-screen max-w-none flex-col gap-0 overflow-y-auto rounded-none border-0 p-0 sm:max-w-none sm:rounded-none">
        <div className="flex items-center gap-3 p-4">
          <Avatar src={owner.avatar_url} name={owner.username} className="size-9" />
          <DialogTitle className="font-display text-base">@{owner.username}</DialogTitle>
        </div>
        <MediaImage path={post.image_url} alt={post.caption ?? ""} className="photo-reveal max-h-[75dvh] w-full bg-muted object-contain" />
        <div className="mx-auto w-full max-w-2xl space-y-3 p-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" type="button" className="like-control rounded-full [&_svg]:size-7" aria-pressed={liked} aria-label={liked ? "Unlike" : "Like"} onClick={() => toggleLike.mutate()} disabled={toggleLike.isPending}>
              <Heart className={cn("size-7 transition", liked ? "fill-primary text-primary scale-110" : "text-foreground")} />
            </Button>
            <MessageCircle className="size-7" />
          </div>
          <p className="text-sm font-semibold">{likes.length} {likes.length === 1 ? "like" : "likes"}</p>
          {post.caption && <p className="text-sm"><span className="font-semibold">@{owner.username}</span> {post.caption}</p>}
          <div className="motion-stagger space-y-2">
            {comments.map((c) => (
              <div key={c.id} className="flex items-start gap-2 text-sm">
                <Avatar src={c.profiles?.avatar_url} name={c.profiles?.username} className="size-7" />
                <p className="min-w-0 flex-1 break-words">
                  {c.profiles?.username && (
                    <Link to="/u/$username" params={{ username: c.profiles.username }} onClick={onClose} className="font-semibold">@{c.profiles.username}</Link>
                  )}{" "}{c.body}
                </p>
                {c.user_id === meId && (
                  <Button variant="ghost" size="icon" type="button" aria-label="Delete comment" onClick={() => delComment.mutate(c.id)} className="size-7 shrink-0 text-muted-foreground"><Trash2 className="size-4" /></Button>
                )}
              </div>
            ))}
            {comments.length === 0 && <p className="text-sm text-muted-foreground">No comments yet</p>}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) addComment.mutate(); }} className="flex gap-2">
            <Input aria-label="Add a comment" placeholder="Add a comment…" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} className="rounded-full" />
            <Button type="submit" size="icon" aria-label="Post comment" disabled={!text.trim() || addComment.isPending} className="shrink-0 rounded-full bg-love"><Send className="size-4" /></Button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
