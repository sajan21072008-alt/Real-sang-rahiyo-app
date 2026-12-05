import { useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

async function cropToFile(src: string, area: Area): Promise<File> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const size = Math.min(800, area.width);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.getContext("2d")!.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, size, size);
  const blob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), "image/jpeg", 0.9));
  return new File([blob], "avatar.jpg", { type: "image/jpeg" });
}

/** Lets the user pick which part of a photo becomes their round profile picture. */
export function AvatarCropper({ src, onCancel, onDone }: { src: string; onCancel: () => void; onDone: (f: File) => void }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  return (
    <Dialog open onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="rounded-3xl">
        <DialogHeader><DialogTitle className="font-display">Adjust photo</DialogTitle></DialogHeader>
        <div className="relative h-72 overflow-hidden rounded-2xl bg-muted">
          <Cropper image={src} crop={crop} zoom={zoom} aspect={1} cropShape="round" showGrid={false} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, px) => setArea(px)} />
        </div>
        <Slider aria-label="Zoom" min={1} max={3} step={0.05} value={[zoom]} onValueChange={(v) => setZoom(v[0] ?? 1)} />
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1 rounded-full" onClick={onCancel}>Cancel</Button>
          <Button className="flex-1 rounded-full bg-love shadow-love" disabled={!area} onClick={async () => area && onDone(await cropToFile(src, area))}>Use photo</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
