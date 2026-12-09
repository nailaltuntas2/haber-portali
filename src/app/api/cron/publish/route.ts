import { publishDue } from "@/lib/content";
import { revalidatePath } from "next/cache";

// Planlanmış haberleri yayına alır. Sunucu zamanlayıcısından (cron) dakikada bir çağrılabilir:
// curl -H "Authorization: Bearer $CRON_SECRET" https://site/api/cron/publish
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("Yetkisiz", { status: 401 });
  const n = await publishDue(true);
  if (n) revalidatePath("/", "layout");
  return Response.json({ published: n });
}
