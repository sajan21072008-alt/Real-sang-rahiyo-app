import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export async function uploadImage(userId: string, file: File): Promise<string> {
  const ext = file.name.split(".").pop() ?? "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

/** Stored values are either a full URL (e.g. Google photo) or a path in the private media bucket. */
export function useMediaUrl(value: string | null | undefined) {
  const { data } = useQuery({
    queryKey: ["media-url", value],
    enabled: !!value && !value.startsWith("http"),
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("media").createSignedUrl(value!, 60 * 60);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  if (!value) return null;
  return value.startsWith("http") ? value : (data ?? null);
}
