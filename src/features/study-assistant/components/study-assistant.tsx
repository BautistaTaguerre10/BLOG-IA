"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import {
  Bot,
  BookOpenCheck,
  LoaderCircle,
  MessageCircle,
  Send,
  Sparkles,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth/client";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const STARTER_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "¡Hola! Soy tu tutor de IA. Puedo explicarte un tema, resumir lo que estás estudiando o prepararte preguntas para practicar.",
};

const QUICK_PROMPTS = [
  "Explícame un tema",
  "Hazme un resumen",
  "Prepárame un quiz",
];

function newMessage(
  role: ChatMessage["role"],
  content: string,
): ChatMessage {
  return {
    id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    role,
    content,
  };
}

const MASCULINE_VOICE_NAMES = [
  "tomas",
  "tomás",
  "pablo",
  "jorge",
  "alvaro",
  "álvaro",
  "diego",
  "raul",
  "raúl",
  "carlos",
  "miguel",
  "enrique",
  "antonio",
  "juan",
  "luis",
  "mateo",
  "male",
  "hombre",
];

const FEMININE_VOICE_NAMES = [
  "elena",
  "helena",
  "sabina",
  "laura",
  "luciana",
  "monica",
  "mónica",
  "elvira",
  "paulina",
  "dolores",
  "female",
  "mujer",
];

function selectElegantSpanishVoice(
  voices: SpeechSynthesisVoice[],
): SpeechSynthesisVoice | null {
  const spanishVoices = voices.filter((voice) =>
    voice.lang.toLocaleLowerCase().startsWith("es"),
  );

  return (
    spanishVoices
      .map((voice) => {
        const name = voice.name.toLocaleLowerCase();
        const language = voice.lang.toLocaleLowerCase();
        const masculine = MASCULINE_VOICE_NAMES.some((token) =>
          name.includes(token),
        );
        const feminine = FEMININE_VOICE_NAMES.some((token) =>
          name.includes(token),
        );
        const preferredArgentineMale =
          language.startsWith("es-ar") &&
          ["tomas", "tomás", "diego", "male", "hombre"].some((token) =>
            name.includes(token),
          );

        let score = 0;
        if (preferredArgentineMale) score += 300;
        if (masculine) score += 120;
        if (feminine) score -= 240;
        if (language.startsWith("es-ar")) score += 140;
        else if (language.startsWith("es-419")) score += 25;
        else if (language.startsWith("es-es")) score += 15;
        if (name.includes("natural") || name.includes("neural")) score += 20;
        if (voice.localService) score += 5;
        if (voice.default) score += 2;

        return { voice, score };
      })
      .sort((left, right) => right.score - left.score)[0]?.voice ?? null
  );
}

export function StudyAssistant() {
  const { data: session } = authClient.useSession();
  const authenticated = Boolean(session?.user);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([STARTER_MESSAGE]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [speechAvailable, setSpeechAvailable] = useState(false);
  const [speechVoices, setSpeechVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(
    null,
  );
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!authenticated) {
      window.speechSynthesis?.cancel();
      setSpeakingMessageId(null);
      setOpen(false);
      setMessages([STARTER_MESSAGE]);
    }
  }, [authenticated]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    messagesRef.current?.scrollTo({
      top: messagesRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, open, sending]);

  useEffect(() => {
    const canSpeak = "speechSynthesis" in window;
    setSpeechAvailable(canSpeak);

    const loadVoices = () => {
      setSpeechVoices(window.speechSynthesis.getVoices());
    };

    if (canSpeak) {
      loadVoices();
      window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    }

    function closeWithEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        window.speechSynthesis?.cancel();
        setSpeakingMessageId(null);
        setOpen(false);
      }
    }

    window.addEventListener("keydown", closeWithEscape);
    return () => {
      window.removeEventListener("keydown", closeWithEscape);
      if (canSpeak) {
        window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
      }
      window.speechSynthesis?.cancel();
    };
  }, []);

  function stopReading() {
    window.speechSynthesis?.cancel();
    utteranceRef.current = null;
    setSpeakingMessageId(null);
  }

  function readMessage(message: ChatMessage) {
    if (!speechAvailable) return;
    if (speakingMessageId === message.id) {
      stopReading();
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message.content);
    utterance.voice = selectElegantSpanishVoice(
      speechVoices.length
        ? speechVoices
        : window.speechSynthesis.getVoices(),
    );
    utterance.lang = utterance.voice?.lang || "es-AR";
    utterance.rate = 0.84;
    utterance.pitch = 0.62;
    utterance.volume = 1;
    utterance.onend = () => {
      utteranceRef.current = null;
      setSpeakingMessageId(null);
    };
    utterance.onerror = () => {
      utteranceRef.current = null;
      setSpeakingMessageId(null);
    };
    utteranceRef.current = utterance;
    setSpeakingMessageId(message.id);
    window.speechSynthesis.speak(utterance);
  }

  async function sendMessage(content: string) {
    const cleanContent = content.trim();
    if (!cleanContent || sending) return;

    const userMessage = newMessage("user", cleanContent);
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setDraft("");
    setSending(true);

    try {
      const response = await fetch("/api/study-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map(({ role, content: messageContent }) => ({
            role,
            content: messageContent,
          })),
        }),
      });

      const data = (await response.json()) as {
        message?: string;
        error?: string;
        code?: string;
      };

      if (!response.ok) {
        throw new Error(
          data.code === "missing_api_key"
            ? "El tutor todavía no está activado por el administrador."
            : data.error || "No pude responder en este momento. Inténtalo nuevamente.",
        );
      }

      setMessages((current) => [
        ...current,
        newMessage(
          "assistant",
          data.message || "No pude generar una respuesta. Prueba otra vez.",
        ),
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        newMessage(
          "assistant",
          error instanceof Error
            ? error.message
            : "No pude conectarme. Revisa tu conexión e inténtalo nuevamente.",
        ),
      ]);
    } finally {
      setSending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(draft);
  }

  if (!authenticated) return null;

  return (
    <aside className={`study-assistant ${open ? "is-open" : ""}`}>
      {open && (
        <section
          className="study-assistant-panel"
          aria-label="Asistente de estudio"
          aria-live="polite"
        >
          <header className="study-assistant-header">
            <span className="study-assistant-avatar" aria-hidden="true">
              <Bot size={22} />
            </span>
            <div>
              <strong>Tutor IA</strong>
              <span>
                <i aria-hidden="true" /> Tu compañero de estudio
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                stopReading();
                setOpen(false);
              }}
              aria-label="Cerrar asistente"
            >
              <X size={20} />
            </button>
          </header>

          <div className="study-assistant-messages" ref={messagesRef}>
            {messages.map((message) => (
              <div
                className={`study-message study-message-${message.role}`}
                key={message.id}
              >
                {message.role === "assistant" && (
                  <span aria-hidden="true">
                    <Sparkles size={14} />
                  </span>
                )}
                <div className="study-message-body">
                  <p>{message.content}</p>
                  {message.role === "assistant" && speechAvailable && (
                    <button
                      type="button"
                      className={`study-read-button ${
                        speakingMessageId === message.id ? "is-speaking" : ""
                      }`}
                      onClick={() => readMessage(message)}
                      aria-label={
                        speakingMessageId === message.id
                          ? "Detener lectura"
                          : "Leer respuesta en voz alta"
                      }
                    >
                      {speakingMessageId === message.id ? (
                        <Square size={11} fill="currentColor" />
                      ) : (
                        <Volume2 size={14} />
                      )}
                      {speakingMessageId === message.id ? "Detener" : "Leer"}
                    </button>
                  )}
                </div>
              </div>
            ))}

            {messages.length === 1 && (
              <div className="study-quick-prompts" aria-label="Ideas para comenzar">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    type="button"
                    key={prompt}
                    onClick={() => {
                      setDraft(`${prompt}: `);
                      inputRef.current?.focus();
                    }}
                  >
                    <BookOpenCheck size={15} />
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {sending && (
              <div className="study-message study-message-assistant">
                <span aria-hidden="true">
                  <Sparkles size={14} />
                </span>
                <p className="study-typing">
                  <i />
                  <i />
                  <i />
                  <span className="sr-only">Pensando</span>
                </p>
              </div>
            )}
          </div>

          <form className="study-assistant-form" onSubmit={submit}>
            <textarea
              ref={inputRef}
              rows={1}
              maxLength={2000}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Pregúntame lo que quieras..."
              aria-label="Tu pregunta"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              aria-label="Enviar pregunta"
            >
              {sending ? (
                <LoaderCircle className="study-spinner" size={19} />
              ) : (
                <Send size={18} />
              )}
            </button>
          </form>
          <small>La IA puede equivocarse. Verifica los datos importantes.</small>
        </section>
      )}

      <button
        type="button"
        className="study-assistant-trigger"
        onClick={() => setOpen((current) => !current)}
        aria-label={open ? "Cerrar tutor IA" : "Abrir tutor IA"}
        aria-expanded={open}
      >
        {open ? <X size={25} /> : <MessageCircle size={27} />}
        {!open && <span>¿Estudiamos?</span>}
      </button>
    </aside>
  );
}
