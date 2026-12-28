export async function onRequestPost(context) {
  const hook = String(context.env?.DEPLOY_HOOK || "").trim();
  if (!hook) {
    return Response.json({ ok: true, rebuilt: false });
  }
  const response = await fetch(hook, { method: "POST" });
  return Response.json({ ok: response.ok, rebuilt: response.ok }, { status: response.ok ? 200 : 502 });
}
