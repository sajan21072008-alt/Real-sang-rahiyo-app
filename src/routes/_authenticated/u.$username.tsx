import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, LogOut, MessageCircleHeart, Moon, Settings } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { meQuery, profileByUsernameQuery } from "@/lib/profiles";
import { uploadImage } from "@/lib/media";
import { Avatar, MediaImage } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PostView } from "@/components/PostView";
import { AvatarCropper } from "@/components/AvatarCropper";
import { Switch } from "@/components/ui/switch";
import { isDark, setDark } from "@/lib/theme";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/u/$username")({
  head: ({ params }) => ({ meta: [{ title: `@${params.username} — Sang Rahiyo` }, { name: "description", content: `Photos and profile of @${params.username} on Sang Rahiyo.` }, { property: "og:title", content: `@${params.username} — Sang Rahiyo` }, { property: "og:description", content: `Photos and profile of @${params.username} on Sang Rahiyo.` }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { username } = Route.useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: me } = useQuery(meQuery());
  const { data: p, isLoading } = useQuery(profileByUsernameQuery(username));
  const isMe = !!me && me.id === p?.id;
  const [editing, setEditing] = useState(false);
  const [posting, setPosting] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [settings, setSettings] = useState(false);
  const [dark, setDarkState] = useState(isDark);
  const [openPost, setOpenPost] = useState<string | null>(null);
  const postRef = useRef<HTMLInputElement>(null);

  const { data: posts = [] } = useQuery({
    queryKey: ["posts", p?.id],
    enabled: !!p,
    queryFn: async () => {
      const { data, error } = await supabase.from("posts").select("*").eq("user_id", p!.id).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createPost = useMutation({
    mutationFn: async () => {
      const path = await uploadImage(me!.id, posting!);
      const { error } = await supabase.from("posts").insert({ user_id: me!.id, image_url: path, caption: caption.trim() || null });
      if (error) throw error;
    },
    onSuccess: () => { setPosting(null); setCaption(""); qc.invalidateQueries({ queryKey: ["posts"] }); toast.success("Posted ♡"); },
    onError: () => toast.error("Couldn't post that photo"),
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  if (isLoading) return null;
  if (!p) return <p className="p-10 text-center text-muted-foreground">No one with that username.</p>;

  return (
    <div className="px-4 pt-8">
      <div className="flex items-center gap-5">
        <Avatar src={p.avatar_url} name={p.username} className="size-24 p-[3px]" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-2xl">@{p.username}</h1>
          {p.display_name && <p className="truncate text-muted-foreground">{p.display_name}</p>}
          <p className="mt-1 text-sm"><span className="font-semibold">{posts.length}</span> posts</p>
        </div>
      </div>
      {p.bio && <p className="mt-4 whitespace-pre-wrap text-sm">{p.bio}</p>}
      <div className="mt-5 flex gap-2">
        {isMe ? (
          <>
            <Button variant="secondary" className="flex-1 rounded-full" onClick={() => setEditing(true)}>Edit profile</Button>
            <Button className="flex-1 rounded-full bg-love shadow-love" onClick={() => postRef.current?.click()}><ImagePlus className="size-4" />New post</Button>
            <Button variant="ghost" size="icon" aria-label="Settings" className="rounded-full" onClick={() => setSettings(true)}><Settings className="size-5" /></Button>
            <input ref={postRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setPosting(f); e.target.value = ""; }} />
          </>
        ) : (
          <Button asChild className="flex-1 rounded-full bg-love shadow-love">
            <Link to="/chat/$username" params={{ username }}><MessageCircleHeart className="size-4" />Message</Link>
          </Button>
        )}
      </div>

      <div className="mt-5 border-t border-border" />
      <div className="motion-stagger mt-4 grid grid-cols-3 gap-1">
        {posts.map((post) => (
          <Button variant="ghost" type="button" key={post.id} onClick={() => setOpenPost(post.id)} aria-label={post.caption || "Open post"} className="photo-tile group relative aspect-square h-auto overflow-hidden rounded-xl bg-muted p-0">
            <MediaImage path={post.image_url} alt={post.caption ?? ""} className="size-full object-cover" />
          </Button>
        ))}
      </div>
      {posts.length === 0 && <p className="mt-10 text-center font-display text-muted-foreground">No posts yet</p>}

      {openPost && me && (() => {
        const post = posts.find((x) => x.id === openPost);
        return post ? <PostView post={post} owner={p} meId={me.id} onClose={() => setOpenPost(null)} /> : null;
      })()}

      <Dialog open={settings} onOpenChange={setSettings}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle className="font-display">Settings</DialogTitle></DialogHeader>
          <label className="flex items-center justify-between rounded-2xl bg-muted px-4 py-3">
            <span className="flex items-center gap-3 font-medium"><Moon className="size-5" />Dark mode</span>
            <Switch aria-label="Dark mode" checked={dark} onCheckedChange={(v) => { setDark(v); setDarkState(v); }} />
          </label>
          <Button variant="destructive" className="rounded-full" onClick={signOut}><LogOut className="size-4" />Log out</Button>
        </DialogContent>
      </Dialog>

      {isMe && editing && <EditProfile onClose={() => setEditing(false)} />}

      <Dialog open={!!posting} onOpenChange={(o) => !o && setPosting(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle className="font-display">New post</DialogTitle></DialogHeader>
          {posting && (
            <div className={createPost.isPending ? "upload-motion relative" : "relative"}>
              <img src={URL.createObjectURL(posting)} alt="" className={"max-h-80 w-full rounded-2xl object-cover transition " + (createPost.isPending ? "opacity-50 blur-[2px]" : "")} />
              {createPost.isPending && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-primary">
                  <Loader2 className="size-10 animate-spin" />
                  <span className="text-sm font-semibold">Uploading…</span>
                </div>
              )}
            </div>
          )}
          <Textarea aria-label="Description" placeholder="Write a description…" value={caption} onChange={(e) => setCaption(e.target.value)} />
          <Button disabled={createPost.isPending} onClick={() => createPost.mutate()} className="rounded-full bg-love shadow-love">{createPost.isPending ? <><Loader2 className="size-4 animate-spin" />Sharing…</> : "Share"}</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EditProfile({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const { data: me } = useQuery(meQuery());
  const [name, setName] = useState(me?.display_name ?? "");
  const [bio, setBio] = useState(me?.bio ?? "");
  const [avatar, setAvatar] = useState<File | null>(null);
  const [rawAvatar, setRawAvatar] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const save = useMutation({
    mutationFn: async () => {
      const avatar_url = avatar ? await uploadImage(me!.id, avatar) : me!.avatar_url;
      const { error } = await supabase.from("profiles").update({ display_name: name.trim() || null, bio: bio.trim() || null, avatar_url }).eq("id", me!.id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["me"] }); qc.invalidateQueries({ queryKey: ["profile"] }); onClose(); },
    onError: () => toast.error("Couldn't save your profile"),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-3xl">
        <DialogHeader><DialogTitle className="font-display">Edit profile</DialogTitle></DialogHeader>
        <button type="button" onClick={() => fileRef.current?.click()} className="relative mx-auto" aria-label="Change profile photo">
          {avatar ? <img src={URL.createObjectURL(avatar)} alt="" className="size-24 rounded-full object-cover" /> : <Avatar src={me?.avatar_url} name={me?.username} className="size-24" />}
          <span className="absolute bottom-0 right-0 rounded-full bg-love p-2 text-primary-foreground"><Camera className="size-4" /></span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setRawAvatar(URL.createObjectURL(f)); e.target.value = ""; }} />
        {rawAvatar && <AvatarCropper src={rawAvatar} onCancel={() => setRawAvatar(null)} onDone={(f) => { setAvatar(f); setRawAvatar(null); }} />}
        <Input aria-label="Name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
        <Textarea aria-label="Bio" placeholder="Write something about you…" maxLength={300} value={bio} onChange={(e) => setBio(e.target.value)} />
        <Button disabled={save.isPending} onClick={() => save.mutate()} className="rounded-full bg-love shadow-love">{save.isPending ? <><Loader2 className="size-4 animate-spin" />Saving…</> : "Save"}</Button>
      </DialogContent>
    </Dialog>
  );
}
