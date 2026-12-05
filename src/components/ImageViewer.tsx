import { Download, X } from "lucide-react";
import { toast } from "sonner";
import { useMediaUrl } from "@/lib/media";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/** Full-screen photo viewer with close and download. */
export function ImageViewer({ path, onClose }: { path: string; onClose: () => void }) {
  const url = useMediaUrl(path);
  async function download() {
    if (!url) return;
    try {
      const blob = await (await fetch(url)).blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = path.split("/").pop() || "sang-rahiyo-photo.jpg";
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      toast.error("Couldn't download photo");
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex h-dvh w-screen max-w-none items-center justify-center rounded-none border-0 bg-foreground/95 p-0 sm:max-w-none sm:rounded-none [&>button:last-child]:hidden">
        <DialogTitle className="sr-only">Photo</DialogTitle>
        {url ? <img src={url} alt="" className="photo-reveal max-h-full max-w-full object-contain" /> : <div className="size-10 animate-spin rounded-full border-4 border-background/30 border-t-background" />}
        <div className="absolute right-4 top-4 flex gap-2">
          <Button variant="ghost" size="icon" type="button" aria-label="Download photo" onClick={download} className="size-11 rounded-full bg-background/20 text-background backdrop-blur hover:bg-background/30 hover:text-background"><Download className="size-5" /></Button>
          <Button variant="ghost" size="icon" type="button" aria-label="Close photo" onClick={onClose} className="size-11 rounded-full bg-background/20 text-background backdrop-blur hover:bg-background/30 hover:text-background"><X className="size-5" /></Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
