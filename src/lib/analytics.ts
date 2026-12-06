import type { PostHog } from "posthog-js";
import { env } from "./env.ts";

export type UtmParams = Partial<
  Record<
    "utm_source" | "utm_medium" | "utm_campaign" | "utm_content" | "utm_term" | "ref",
    string
  >
>;

export type AnalyticsEventName =
  | "auth_signed_in"
  | "household_created"
  | "household_joined"
  | "dog_added"
  | "care_event_logged"
  | "routine_completed"
  | "invite_copied"
  | "pricing_viewed"
  | "checkout_started"
  | "billing_portal_opened"
  | "account_deleted";

const UTM_KEYS: (keyof UtmParams)[] = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "ref",
];

const UTM_STORAGE_KEY = "loggi:utms:v1";
const MAX_UTM_LENGTH = 120;

let client: PostHog | null = null;
let initializing = false;
const pendingCalls: Array<(ph: PostHog) => void> = [];

function enqueue(fn: (ph: PostHog) => void): void {
  if (client) {
    fn(client);
    return;
  }
  if (!env.posthogKey) return;
  if (pendingCalls.length < 50) {
    pendingCalls.push(fn);
  }
}

export function parseUtmParams(search: string): UtmParams {
  const params = new URLSearchParams(search);
  const result: UtmParams = {};

  for (const key of UTM_KEYS) {
    const raw = params.get(key)?.trim();
    if (raw) {
      result[key] = raw.slice(0, MAX_UTM_LENGTH);
    }
  }

  return result;
}

export function getStoredUtms(): UtmParams {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage.getItem(UTM_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const utms: UtmParams = {};
    for (const key of UTM_KEYS) {
      const value = (parsed as Record<string, unknown>)[key];
      if (typeof value === "string" && value.trim()) {
        utms[key] = value.trim().slice(0, MAX_UTM_LENGTH);
      }
    }
    return utms;
  } catch {
    return {};
  }
}

export function captureInitialUtms(): UtmParams {
  if (typeof window === "undefined") return {};
  const incoming = parseUtmParams(window.location.search);
  const existing = getStoredUtms();
  const merged: UtmParams = { ...existing, ...incoming };

  if (Object.keys(merged).length > 0) {
    try {
      window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // Storage unavailable (private mode or blocked).
    }
  }

  return merged;
}

export function initAnalytics(): void {
  if (initializing || client || typeof window === "undefined") return;

  const utms = captureInitialUtms();
  const key = env.posthogKey;
  if (!key) return;

  initializing = true;
  const initialUrl = window.location.href;

  void import("posthog-js")
    .then(({ default: posthog }) => {
      posthog.init(key, {
        api_host: env.posthogHost,
        persistence: "memory",
        person_profiles: "identified_only",
        capture_pageview: false,
        capture_pageleave: true,
        autocapture: false,
        capture_exceptions: true,
      });

      if (Object.keys(utms).length > 0) {
        posthog.register(utms);
      }

      posthog.capture("$pageview", {
        $current_url: initialUrl,
        ...utms,
      });

      client = posthog;
      while (pendingCalls.length > 0) {
        const next = pendingCalls.shift();
        next?.(posthog);
      }
    })
    .catch((error) => {
      console.warn("Could not load analytics:", error);
      initializing = false;
    });
}

export function identifyUser(userId: string): void {
  if (!userId) return;
  enqueue((ph) => ph.identify(userId));
}

export function resetAnalytics(): void {
  enqueue((ph) => ph.reset());
}

export function trackEvent(
  name: AnalyticsEventName,
  properties: Record<string, string | number | boolean | null | undefined> = {},
): void {
  const payload = { ...getStoredUtms(), ...properties };
  enqueue((ph) => ph.capture(name, payload));
}

export function trackScreen(screen: string): void {
  if (typeof window === "undefined") return;
  const payload = {
    $current_url: `${window.location.origin}/#${screen}`,
    screen,
    ...getStoredUtms(),
  };
  enqueue((ph) => ph.capture("$pageview", payload));
}

export function captureError(
  error: unknown,
  context?: Record<string, unknown>,
): void {
  enqueue((ph) => ph.captureException(error, context));
}
