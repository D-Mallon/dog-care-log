import { Auth } from "@supabase/auth-ui-react";
import { ThemeSupa } from "@supabase/auth-ui-shared";
import { supabase } from "../lib/supabase.ts";
import { env } from "../lib/env.ts";
import { useEffect, useState } from "react";
import type { LegalTab } from "./LegalScreen.tsx";

type AuthView =
  | "sign_in"
  | "sign_up"
  | "forgotten_password"
  | "update_password";

type AuthScreenProps = {
  initialView?: AuthView;
  onPasswordUpdated?: () => void;
  onOpenLegal?: (tab: LegalTab) => void;
};

export default function AuthScreen({
  initialView = "sign_in",
  onPasswordUpdated,
  onOpenLegal,
}: AuthScreenProps) {
  const [view, setView] = useState<AuthView>(initialView);
  const redirectTo =
    env.appUrl ||
    (typeof window !== "undefined" ? window.location.origin : undefined);

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  useEffect(() => {
    // Supabase emits PASSWORD_RECOVERY while processing the reset redirect.
    // App also inspects the URL on mount because the event can fire before
    // this component exists.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setView("update_password");
      }
      if (event === "USER_UPDATED") {
        setView("sign_in");
        onPasswordUpdated?.();
      }
    });

    return () => subscription.unsubscribe();
  }, [onPasswordUpdated]);

  return (
    <div className="min-h-[calc(100dvh-7.5rem)] bg-auth-pattern flex flex-col items-center justify-center px-4 py-6">
      <div className="text-center mb-6 max-w-md">
        <div className="w-16 h-16 rounded-3xl bg-warm-brown flex items-center justify-center mx-auto mb-3 text-3xl shadow-sm">
          🐾
        </div>
        <span className="inline-flex items-center rounded-full bg-light-tan px-3 py-1 text-[11px] font-semibold text-warm-brown mb-2">
          Free for your first dog · Founding households welcome
        </span>
        <h1 className="text-4xl font-bold font-fraunces text-warm-brown m-0">
          Loggi
        </h1>
        <p className="text-sm text-text-muted mt-2 leading-relaxed">
          Welcoming a new puppy home or sharing dog care over the holidays? Keep
          everyone in the house on the same page — no more “did anyone feed
          him?”
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-1.5 text-[11px] font-medium text-warm-brown">
          <span className="rounded-full border border-warm-brown/15 bg-white/90 px-2.5 py-1">
            🍖 Shared care log
          </span>
          <span className="rounded-full border border-warm-brown/15 bg-white/90 px-2.5 py-1">
            🌿 Puppy potty windows
          </span>
          <span className="rounded-full border border-warm-brown/15 bg-white/90 px-2.5 py-1">
            👨‍👩‍👧 Family & sitter handover
          </span>
        </div>
      </div>

      <div className="w-full max-w-md bg-white rounded-3xl p-8 border border-warm-brown/10 shadow-card">
        <Auth
          supabaseClient={supabase}
          view={view}
          redirectTo={redirectTo}
          appearance={{
            theme: ThemeSupa,
            variables: {
              default: {
                colors: {
                  brand: "#6d4f38",
                  brandAccent: "#8b674c",
                  brandButtonText: "white",
                  inputBackground: "#faf6ef",
                  inputBorder: "rgba(109, 79, 56, 0.2)",
                  inputBorderFocus: "#6d4f38",
                  inputBorderHover: "#8b674c",
                  inputText: "#2f261f",
                  inputLabelText: "#756557",
                  inputPlaceholder: "#8a7868",
                },
                radii: {
                  borderRadiusButton: "12px",
                  buttonBorderRadius: "12px",
                  inputBorderRadius: "12px",
                },
                fonts: {
                  bodyFontFamily: "DM Sans, sans-serif",
                  buttonFontFamily: "DM Sans, sans-serif",
                  inputFontFamily: "DM Sans, sans-serif",
                  labelFontFamily: "DM Sans, sans-serif",
                },
              },
            },
          }}
          providers={[]}
        />
      </div>

      {onOpenLegal && (
        <p className="mt-6 max-w-md text-center text-xs leading-relaxed text-text-muted">
          By using Loggi you agree to our{" "}
          <button
            type="button"
            onClick={() => onOpenLegal("terms")}
            className="font-semibold text-warm-brown underline underline-offset-2 hover:opacity-70"
          >
            Terms of service
          </button>{" "}
          and{" "}
          <button
            type="button"
            onClick={() => onOpenLegal("privacy")}
            className="font-semibold text-warm-brown underline underline-offset-2 hover:opacity-70"
          >
            Privacy policy
          </button>
          .
        </p>
      )}

      {view === "update_password" && (
        <button
          type="button"
          onClick={() => {
            setView("sign_in");
            onPasswordUpdated?.();
          }}
          className="mt-5 text-xs font-medium text-text-muted underline underline-offset-2 hover:text-warm-brown"
        >
          Cancel password update
        </button>
      )}
    </div>
  );
}
