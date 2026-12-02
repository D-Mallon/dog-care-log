import { useMemo, useState } from "react";
import type {
  CareEvent,
  CareSchedule,
  Dog,
  HouseholdMember,
  WeightLog,
} from "../types/core.ts";
import { buildHealthBaseline } from "../lib/healthBaseline.ts";

type OnboardingStep = {
  id: string;
  label: string;
  detail: string;
  done: boolean;
  action: "addDog" | "logEvent" | "schedules" | "household" | "insights";
  actionLabel: string;
};

type OnboardingChecklistProps = {
  dogs: Dog[];
  events: CareEvent[];
  schedules: CareSchedule[];
  members: HouseholdMember[];
  weightLogs: WeightLog[];
  onNavigate: (screen: OnboardingStep["action"]) => void;
};

const DISMISS_KEY = "loggi:onboarding-dismissed";

export default function OnboardingChecklist({
  dogs,
  events,
  schedules,
  members,
  weightLogs,
  onNavigate,
}: OnboardingChecklistProps) {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [expanded, setExpanded] = useState(false);

  const steps = useMemo<OnboardingStep[]>(() => {
    const hasInsight = dogs.some((dog) => {
      const report = buildHealthBaseline(
        dog,
        events.filter((event) => event.dogId === dog.dogId),
        weightLogs.filter((weight) => weight.dogId === dog.dogId),
      );
      return report.dataQuality !== "insufficient";
    });

    return [
      {
        id: "dog",
        label: "Add your first dog",
        detail: "Their name, breed and a photo are enough to begin.",
        done: dogs.length > 0,
        action: "addDog",
        actionLabel: "Add a dog",
      },
      {
        id: "event",
        label: "Log one care moment",
        detail: "A feed, a walk or a toilet break. One tap is enough.",
        done: events.length > 0,
        action: "logEvent",
        actionLabel: "Log care",
      },
      {
        id: "routine",
        label: "Set a simple routine",
        detail: "Add the meals and walks you want the household to share.",
        done: schedules.length > 0,
        action: "schedules",
        actionLabel: "Set routine",
      },
      {
        id: "invite",
        label: "Invite someone who helps",
        detail: "A partner, family member or sitter can share the load.",
        done: members.filter((member) => member.status === "active").length > 1,
        action: "household",
        actionLabel: "Invite",
      },
      {
        id: "insight",
        label: "See your first insight",
        detail: "A few days of logs turn into useful pattern observations.",
        done: hasInsight,
        action: "insights",
        actionLabel: "View insights",
      },
    ];
  }, [dogs, events, schedules, members, weightLogs]);

  const completed = steps.filter((step) => step.done).length;
  const remaining = steps.filter((step) => !step.done);

  if (dismissed || remaining.length === 0) return null;

  function handleDismiss() {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Storage unavailable.
    }
  }

  const visibleSteps = expanded ? remaining : remaining.slice(0, 1);

  return (
    <section className="mb-5 rounded-3xl border border-warm-brown/10 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
            Getting started · {completed} of {steps.length}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {remaining.length > 1 && (
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              className="text-xs font-semibold text-warm-brown hover:opacity-75"
            >
              {expanded ? "Less" : `All ${remaining.length} steps`}
            </button>
          )}
          <button
            type="button"
            onClick={handleDismiss}
            className="text-xs font-medium text-text-muted hover:text-warm-brown"
          >
            Hide
          </button>
        </div>
      </div>

      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-light-tan">
        <div
          className="h-full rounded-full bg-warm-brown transition-all"
          style={{ width: `${(completed / steps.length) * 100}%` }}
        />
      </div>

      <ul className="mt-3 space-y-2">
        {visibleSteps.map((step) => (
          <li
            key={step.id}
            className="flex items-center gap-3 rounded-2xl bg-cream/70 px-3 py-2.5"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text-dark">
                {step.label}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-text-muted">
                {step.detail}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(step.action)}
              className="min-h-[38px] shrink-0 rounded-xl bg-warm-brown px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
            >
              {step.actionLabel}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
