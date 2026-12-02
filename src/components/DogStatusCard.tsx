import type { EventType } from "../types/core";
import { EVENT_DISPLAY } from "../lib/eventMeta.ts";
import { careUrgencyLabel } from "../lib/careStatus.ts";
import type { CareUrgency } from "../lib/careStatus.ts";
import { ChevronRightIcon } from "./Icons.tsx";

type DogStatusCardProps = {
  dogId?: string;
  dogName: string;
  dogImage: string;
  isDemo?: boolean;
  insightCount?: number;
  lastFedHours: string;
  lastWalkMinutes: string;
  lastToiletHours: string;
  lastMedsHours: string;
  numOfEventsToday: number;
  onLogEvent: () => void;
  onViewProfile: () => void;
  onQuickLog?: (eventType: EventType) => void;
  feedUrgency?: CareUrgency;
  walkUrgency?: CareUrgency;
  toiletUrgency?: CareUrgency;
  medsUrgency?: CareUrgency;
  quickLogPending?: string | null;
};

const QUICK_LOGS: {
  type: EventType;
  emoji: string;
  label: string;
  className: string;
}[] = [
  {
    type: "feed",
    emoji: "🍖",
    label: "Fed",
    className: "bg-amber-50 hover:bg-amber-100",
  },
  {
    type: "water",
    emoji: "💧",
    label: "Water",
    className: "bg-cyan-50 hover:bg-cyan-100",
  },
  {
    type: "walk",
    emoji: "🦮",
    label: "Walked",
    className: "bg-green-50 hover:bg-green-100",
  },
  {
    type: "toilet",
    emoji: "🌿",
    label: "Toilet",
    className: "bg-yellow-50 hover:bg-yellow-100",
  },
  {
    type: "meds",
    emoji: "💊",
    label: "Meds",
    className: "bg-rose-50 hover:bg-rose-100",
  },
  {
    type: "grooming",
    emoji: "✂️",
    label: "Grooming",
    className: "bg-orange-50 hover:bg-orange-100",
  },
];

function urgencyRing(urgency?: CareUrgency): string {
  if (urgency === "overdue") return "ring-2 ring-rose-400";
  if (urgency === "due-soon") return "ring-2 ring-amber-300";
  return "";
}

function UrgencyPill({ urgency }: { urgency?: CareUrgency }) {
  if (urgency === "overdue") {
    return (
      <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-rose-800">
        Overdue
      </span>
    );
  }
  if (urgency === "due-soon") {
    return (
      <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-900">
        Due soon
      </span>
    );
  }
  return null;
}

export default function DogStatusCard(props: DogStatusCardProps) {
  const isBusy = Boolean(props.quickLogPending);

  const statusItems: {
    key: EventType;
    label: string;
    value: string;
    urgency?: CareUrgency;
    bg: string;
    labelText: string;
    valueText: string;
  }[] = [
    {
      key: "feed",
      label: EVENT_DISPLAY.feed.label,
      value: props.lastFedHours,
      urgency: props.feedUrgency,
      bg: "bg-amber-50",
      labelText: "text-amber-800",
      valueText: "text-amber-700",
    },
    {
      key: "walk",
      label: EVENT_DISPLAY.walk.label,
      value: props.lastWalkMinutes,
      urgency: props.walkUrgency,
      bg: "bg-green-50",
      labelText: "text-green-800",
      valueText: "text-green-700",
    },
    {
      key: "toilet",
      label: EVENT_DISPLAY.toilet.label,
      value: props.lastToiletHours,
      urgency: props.toiletUrgency,
      bg: "bg-yellow-50",
      labelText: "text-yellow-800",
      valueText: "text-yellow-700",
    },
    {
      key: "meds",
      label: EVENT_DISPLAY.meds.label,
      value: props.lastMedsHours,
      urgency: props.medsUrgency,
      bg: "bg-rose-50",
      labelText: "text-rose-800",
      valueText: "text-rose-700",
    },
  ];

  return (
    <div className="w-full rounded-3xl border border-warm-brown/10 bg-white p-5 shadow-sm">
      <div className="mb-4">
        <button
          type="button"
          onClick={props.onViewProfile}
          className="group flex w-full items-center justify-between gap-3 rounded-2xl text-left transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-brown/40"
        >
          <span className="flex min-w-0 items-center gap-3.5">
            {props.dogImage ? (
              <img
                src={props.dogImage}
                alt={props.dogName}
                className="h-14 w-14 shrink-0 rounded-2xl border-2 border-warm-brown/15 object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-warm-brown/15 bg-light-tan text-2xl"
              >
                🐾
              </span>
            )}
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-1.5">
                <span className="block font-fraunces text-xl font-bold leading-tight text-warm-brown">
                  {props.dogName}
                </span>
                {props.isDemo && (
                  <span className="rounded-full bg-light-tan px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-warm-brown">
                    Demo
                  </span>
                )}
                {Boolean(props.insightCount) && (
                  <span className="rounded-full bg-[#eef3e9] px-1.5 py-0.5 text-[9px] font-bold text-[#52684b]">
                    {props.insightCount}{" "}
                    {props.insightCount === 1 ? "change" : "changes"}
                  </span>
                )}
              </span>
              <span className="mt-0.5 block text-xs text-text-muted">
                {props.numOfEventsToday}{" "}
                {props.numOfEventsToday === 1 ? "event" : "events"} today · View
                profile
              </span>
            </span>
          </span>
          <ChevronRightIcon className="h-5 w-5 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-warm-brown" />
        </button>
      </div>

      <ul className="mb-4 grid grid-cols-2 gap-2">
        {statusItems.map((item) => (
          <li
            key={item.key}
            className={`rounded-xl px-3 py-2 ${item.bg} ${urgencyRing(item.urgency)}`}
            title={careUrgencyLabel(item.urgency ?? "no-record")}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className={`text-xs font-semibold ${item.labelText}`}>
                {item.label}
              </span>
              <UrgencyPill urgency={item.urgency} />
            </div>
            <p className={`mt-0.5 truncate text-xs ${item.valueText}`}>
              {item.value}
              <span className="sr-only">
                {" "}
                ({careUrgencyLabel(item.urgency ?? "no-record")})
              </span>
            </p>
          </li>
        ))}
      </ul>

      {props.onQuickLog && (
        <div className="mb-3 grid grid-cols-3 gap-2">
          {QUICK_LOGS.map((quickLog) => {
            const isThisPending =
              props.dogId !== undefined &&
              props.quickLogPending === `${props.dogId}:${quickLog.type}`;

            return (
              <button
                key={quickLog.type}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  props.onQuickLog?.(quickLog.type);
                }}
                disabled={isBusy}
                aria-label={`Quick log: ${quickLog.label}`}
                aria-busy={isThisPending || isBusy}
                title={`Quick log: ${quickLog.label}`}
                className={`flex min-h-[52px] flex-col items-center justify-center rounded-xl py-2 transition-all active:scale-95 disabled:opacity-50 ${quickLog.className}`}
              >
                <span className="block text-lg leading-none" aria-hidden="true">
                  {quickLog.emoji}
                </span>
                <span className="mt-1 block text-[11px] font-semibold leading-none text-text-dark">
                  {isThisPending ? "Saving…" : quickLog.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <button
        type="button"
        className="w-full rounded-xl bg-light-tan py-2.5 text-sm font-semibold text-warm-brown transition-all duration-150 hover:opacity-85 active:scale-95"
        onClick={props.onLogEvent}
      >
        More details for {props.dogName}
      </button>
    </div>
  );
}
