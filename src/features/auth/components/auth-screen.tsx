"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { api } from "@/lib/api-client";

type AuthMode = "login" | "register";

export function AuthScreen({ notice = "" }: { notice?: string }) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    setSubmitting(true);
    try {
      if (mode === "login") {
        await authClient.signIn.email({ email, password });
      } else {
        await authClient.signUp.email({ email, password, name: fullName.trim() });
      }
      const { data: session } = await authClient.getSession();
      if (session?.user) {
        // Verify the database and create the profile before entering the library.
        await api("/api/profile");
        window.location.assign("/");
      } else {
        setMessage("Cuenta creada. Si Neon solicita verificar el correo, abrí el enlace recibido y luego iniciá sesión.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo completar el acceso.");
    } finally {
      setSubmitting(false);
    }
  }

  function toggleMode() {
    setMode((currentMode) =>
      currentMode === "login" ? "register" : "login",
    );
    setMessage("");
    setShowPassword(false);
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-brand">
            <span className="brand-mark-2">
              <img src="/favicon.png" alt="Blog IA" width={24} height={24} />
            </span>
            <h1>Blog IA</h1>
          </div>

          <h2>{mode === "login" ? "Iniciar sesión" : "Crear cuenta"}</h2>

          <form onSubmit={submit} className="auth-form">
            {mode === "register" && (
              <label>
                Nombre
                <input
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Tu nombre"
                  autoComplete="name"
                  required
                />
              </label>
            )}

            <label>
              Correo electrónico
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nombre@correo.com"
                autoComplete="email"
                required
              />
            </label>

            <label>
              Contraseña
              <span className="password-field">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={
                    mode === "login" ? "Tu contraseña" : "Mínimo 8 caracteres"
                  }
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={
                    showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                  title={
                    showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </span>
            </label>

            {(message || notice) && <p className="form-message" role="alert">{message || notice}</p>}

            <button
              className="button button-primary button-wide"
              disabled={submitting}
            >
              {submitting
                ? "Procesando..."
                : mode === "login"
                  ? "Ingresar"
                  : "Registrarme"}
              {!submitting && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="auth-switch">
            {mode === "login"
              ? "¿No tenés una cuenta?"
              : "¿Ya tenés una cuenta?"}
            <button type="button" onClick={toggleMode}>
              {mode === "login" ? "Registrarme" : "Iniciar sesión"}
            </button>
          </p>

        </div>
      </section>
    </main>
  );
}
