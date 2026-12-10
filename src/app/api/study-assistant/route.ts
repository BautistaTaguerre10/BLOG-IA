import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/server";
import { apiError, ApiError, assertSameOrigin } from "@/lib/server/api";

type IncomingMessage = {
  role: "user" | "assistant";
  content: string;
};

type OpenAIOutputItem = {
  type?: string;
  content?: Array<{
    type?: string;
    text?: string;
  }>;
};

const TUTOR_INSTRUCTIONS = `Eres el tutor de estudio de Blog IA.
Responde siempre en español claro, cálido y directo.
Ayuda a comprender: explica paso a paso, usa ejemplos sencillos y conecta las ideas con inteligencia artificial cuando sea útil.
Si el usuario pide un resumen, destaca conceptos y conclusiones.
Si pide práctica, crea preguntas y espera sus respuestas antes de revelar la solución.
No inventes datos. Cuando no estés seguro, dilo.
Mantén las respuestas breves salvo que el usuario pida más detalle.`;

function isValidMessage(value: unknown): value is IncomingMessage {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<IncomingMessage>;
  return (
    (candidate.role === "user" || candidate.role === "assistant") &&
    typeof candidate.content === "string" &&
    candidate.content.trim().length > 0 &&
    candidate.content.length <= 2000
  );
}

function extractOutputText(output: unknown): string {
  if (!Array.isArray(output)) return "";

  return (output as OpenAIOutputItem[])
    .filter((item) => item.type === "message" && Array.isArray(item.content))
    .flatMap((item) => item.content ?? [])
    .filter((content) => content.type === "output_text")
    .map((content) => content.text ?? "")
    .join("\n")
    .trim();
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { data: session, error } = await getAuth().getSession();
    if (error || !session?.user) throw new ApiError(401, "Iniciá sesión para usar el tutor.");
  } catch (error) {
    return apiError(error);
  }
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      {
        code: "missing_api_key",
        error: "OPENAI_API_KEY no está configurada.",
      },
      { status: 503 },
    );
  }

  try {
    const body = (await request.json()) as { messages?: unknown };
    if (
      !Array.isArray(body.messages) ||
      body.messages.length === 0 ||
      body.messages.length > 20 ||
      !body.messages.every(isValidMessage)
    ) {
      return NextResponse.json(
        { error: "La conversación no tiene un formato válido." },
        { status: 400 },
      );
    }

    const messages = (body.messages as IncomingMessage[]).slice(-12);
    const openAIResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-5.6",
        instructions: TUTOR_INSTRUCTIONS,
        input: messages,
        max_output_tokens: 900,
        reasoning: { effort: "low" },
        text: { verbosity: "low" },
      }),
    });

    const result = (await openAIResponse.json()) as {
      error?: { message?: string };
      output?: unknown;
    };

    if (!openAIResponse.ok) {
      console.error("OpenAI API error", openAIResponse.status, result.error?.message);
      return NextResponse.json(
        { error: "El tutor no pudo responder. Revisa la API key o su saldo." },
        { status: 502 },
      );
    }

    const message = extractOutputText(result.output);
    if (!message) {
      return NextResponse.json(
        { error: "El tutor devolvió una respuesta vacía." },
        { status: 502 },
      );
    }

    return NextResponse.json({ message });
  } catch (error) {
    console.error("Study assistant error", error);
    return NextResponse.json(
      { error: "No se pudo procesar la consulta." },
      { status: 500 },
    );
  }
}
