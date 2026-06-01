// Vercel serverless function — proxies /api/llm/chat/completions to NVIDIA NIM
// with the Authorization header injected server-side. The frontend never sees
// NVIDIA_API_KEY.
import type { VercelRequest, VercelResponse } from "@vercel/node";

export const config = { maxDuration: 60 };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "NVIDIA_API_KEY is not configured in this deployment." });
    return;
  }

  try {
    const upstream = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(req.body),
    });

    const body = await upstream.text();
    res.status(upstream.status);
    res.setHeader("Content-Type", upstream.headers.get("content-type") ?? "application/json");
    res.send(body);
  } catch (e) {
    res.status(502).json({
      error: "Proxy upstream error",
      detail: e instanceof Error ? e.message : String(e),
    });
  }
}
