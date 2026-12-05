import { useMediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

export function Avatar({ src, name, className }: { src: string | null | undefined; name: string | null | undefined; className?: string }) {
  const url = useMediaUrl(src);
  const initial = (name ?? "?").replace(/^@/, "").charAt(0).toUpperCase();
  return (
    <div className={cn("relative size-11 shrink-0 overflow-hidden rounded-full bg-love p-[2px]", className)}>
      <div className="flex size-full items-center justify-center overflow-hidden rounded-full bg-card font-display text-primary">
        {url ? <img src={url} alt="" className="size-full object-cover" /> : <span>{initial}</span>}
      </div>
    </div>
  );
}

export function MediaImage({ path, className, alt = "" }: { path: string; className?: string; alt?: string }) {
  const url = useMediaUrl(path);
  return url ? <img src={url} alt={alt} loading="lazy" className={className} /> : <div className={cn("animate-pulse bg-muted", className)} />;
}
