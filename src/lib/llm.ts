// Thin wrapper around NVIDIA NIM via the Vite dev proxy.
// Browser calls /api/llm/* -> Vite injects the Authorization header server-side.
// The API key never reaches the client bundle.

type Msg = { role: "system" | "user" | "assistant"; content: string };
type ChatOpts = {
  temperature?: number;
  max_tokens?: number;
  model?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
};

const DEFAULT_MODEL = "meta/llama-3.1-70b-instruct";

export async function chat(messages: Msg[], opts: ChatOpts = {}): Promise<string> {
  const controller = new AbortController();
  // 55s default — Vercel Hobby caps functions at 60s, so we abort first with a buffer.
  const timeoutMs = opts.timeoutMs ?? 55_000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  // chain caller's signal (if any) to ours
  if (opts.signal) {
    if (opts.signal.aborted) controller.abort();
    else opts.signal.addEventListener("abort", () => controller.abort(), { once: true });
  }

  try {
    const res = await fetch("/api/llm/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        model: opts.model ?? DEFAULT_MODEL,
        messages,
        temperature: opts.temperature ?? 0.3,
        top_p: 0.7,
        max_tokens: opts.max_tokens ?? 512,
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`LLM error ${res.status}: ${text.slice(0, 200)}`);
    }
    const data = await res.json();
    return (data.choices?.[0]?.message?.content as string) ?? "";
  } catch (e) {
    if ((e as Error).name === "AbortError") {
      throw new Error("AI took too long. Try a smaller statement, or try again (the model may have been busy).");
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// Extract the first JSON array from a possibly-noisy LLM reply.
export function extractJsonArray<T = unknown>(text: string): T[] | null {
  const m = text.match(/\[[\s\S]*\]/);
  if (!m) return null;
  try {
    return JSON.parse(m[0]) as T[];
  } catch {
    return null;
  }
}
