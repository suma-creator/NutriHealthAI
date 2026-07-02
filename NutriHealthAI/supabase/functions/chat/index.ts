// supabase/functions/chat/index.ts

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

Deno.serve(async (req) => {
  try {
    if (req.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const body = await req.json();
    const question = body?.question ?? body?.message;
    const profile = body?.profile;

    if (!question || typeof question !== "string") {
      return new Response(
        JSON.stringify({ reply: "Question is required.", ok: false }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const apiKey = Deno.env.get("OPENAI_API_KEY");
    if (!apiKey) {
      console.error("OPENAI_API_KEY is not configured.");
      return new Response(
        JSON.stringify({
          reply: "AI service is not configured yet. Please set OPENAI_API_KEY.",
          ok: false,
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const systemPrompt = `You are NutriHealth AI, a friendly assistant inside a health & nutrition app. Answer questions clearly and helpfully. Use the user's profile details when they are relevant. Do not provide medical diagnosis, and if symptoms are serious, recommend seeing a doctor.`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "system",
            content: profile
              ? `User profile: ${profile}`
              : "No profile details available.",
          },
          { role: "user", content: question },
        ],
        temperature: 0.7,
        max_tokens: 500,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("OpenAI response error:", data);
      return new Response(
        JSON.stringify({
          reply:
            "The AI service returned an error. Check your OpenAI key and usage.",
          ok: false,
        }),
        {
          status: response.status,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return new Response(
        JSON.stringify({
          reply: "No answer was generated. Please try again.",
          ok: false,
        }),
        {
          status: 502,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    return new Response(
      JSON.stringify({ reply, ok: true }),
      {
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Chatbot error:", error);
    return new Response(
      JSON.stringify({
        reply: "Something went wrong communicating with the AI service.",
        ok: false,
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
});