import { getStore } from "@netlify/blobs";
export const config = { path: "/api/site" };
export default async (req) => {
  const store = getStore({ name: "site", consistency: "strong" });
  const img = new URL(req.url).searchParams.get("img");
  if (req.method === "GET") {
    if (img) {
      const data = await store.get("img-" + img, { type: "arrayBuffer" });
      return data ? new Response(data, { headers: { "content-type": "image/jpeg", "cache-control": "no-cache" } }) : new Response("", { status: 404 });
    }
    const { blobs } = await store.list({ prefix: "img-" });
    return Response.json({ text: (await store.get("text", { type: "json" })) || {}, images: blobs.map(b => b.key.slice(4)) });
  }
  if (req.method !== "POST") return new Response("", { status: 405 });
  const email = process.env.OWNER_EMAIL, pass = process.env.OWNER_PASSWORD;
  const body = await req.json();
  if (!email || !pass || body.email !== email || body.password !== pass) {
    await new Promise(r => setTimeout(r, 1500));
    return new Response("Wrong sign-in", { status: 401 });
  }
  const reviews = getStore({ name: "reviews", consistency: "strong" });
  if (body.review) {
    if (!["Accepted", "Rejected", "Pending"].includes(body.status)) return new Response("", { status: 400 });
    await reviews.set(String(body.review), body.status);
    return Response.json({ ok: true });
  }
  if (body.export) {
    const regs = getStore({ name: "registrations", consistency: "strong" });
    const { blobs } = await regs.list();
    return Response.json(await Promise.all(blobs.map(async b => ({ ...(await regs.get(b.key, { type: "json" })), id: b.key, status: (await reviews.get(b.key)) || "Pending" }))));
  }
  if (body.text) await store.setJSON("text", body.text);
  if (body.key && /^[a-z0-9-]{1,40}$/.test(body.key)) await store.set("img-" + body.key, Buffer.from(body.data, "base64"));
  return Response.json({ ok: true });
};
