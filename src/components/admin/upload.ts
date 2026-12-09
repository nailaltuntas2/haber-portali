"use client";
export type Uploaded = { id: string; url: string; kind: string; width?: number; height?: number };

export async function uploadFiles(files: FileList | File[], extra: Record<string, string> = {}): Promise<Uploaded[]> {
  const fd = new FormData();
  for (const f of Array.from(files)) fd.append("file", f);
  for (const [k, v] of Object.entries(extra)) fd.append(k, v);
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const j = await res.json().catch(() => ({ error: "Yükleme başarısız." }));
  if (!res.ok) throw new Error(j.error || "Yükleme başarısız.");
  return j.files;
}
