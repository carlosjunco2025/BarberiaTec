import {
  authentic,
  gateway,
  provider,
  matched,
  reconcile,
} from "@/server/payment";
export async function POST(req: Request) {
  const g = gateway();
  if (!g) return new Response(null, { status: 404 });
  const id = authentic(req, g.secret);
  if (!id) return new Response(null, { status: 401 });
  try {
    const p = matched(
      await provider("/v1/payments/" + id, g.key),
      id,
      g.collector,
      g.live,
    );
    if (p) await reconcile(p);
    return new Response(null, { status: 200 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
