"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCreatePlan } from "@/hooks/use-plans";
import { MAX_DAYS, MAX_PER_DAY, MAX_WISHES } from "@/lib/outfits/schemas";
import { BANDS, type Band, type DaySettings, type DayWeather } from "@/lib/outfits/types";
import { LABELS, OCCASIONS, type Occasion } from "@/lib/wardrobe/enums";
import { cn } from "@/lib/utils";
import { AiWorking } from "./ai-working";
import { Chip } from "./chip";

const BAND_LABEL: Record<Band, string> = { hot: "Hot", warm: "Warm", mild: "Mild", cool: "Cool" };

export function daySummary(d: DaySettings): string {
  return `${BAND_LABEL[d.weather.band]}, ${LABELS.occasion[d.occasion].toLowerCase()}, ${d.count} ${d.count === 1 ? "outfit" : "outfits"}`;
}

/** One line of pills that scrolls sideways, bleeding to the edge of its card or panel. */
function ScrollRow({ label, inset, children }: { label: string; inset: "card" | "panel"; children: React.ReactNode }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&>*]:shrink-0",
        inset === "card" ? "-mx-5 px-5" : "-mx-4 px-4",
      )}
    >
      {children}
    </div>
  );
}

function WeatherPicker({ value, onChange, inset }: { value: DayWeather; onChange: (w: DayWeather) => void; inset: "card" | "panel" }) {
  return (
    <ScrollRow label="Weather" inset={inset}>
      {BANDS.map((b) => (
        <Chip key={b} selected={value.band === b} onClick={() => onChange({ ...value, band: b })}>
          {BAND_LABEL[b]}
        </Chip>
      ))}
    </ScrollRow>
  );
}

function OccasionPicker({ value, onChange, inset }: { value: Occasion; onChange: (o: Occasion) => void; inset: "card" | "panel" }) {
  return (
    <ScrollRow label="What for" inset={inset}>
      {OCCASIONS.map((o) => (
        <Chip key={o} selected={value === o} onClick={() => onChange(o)}>
          {LABELS.occasion[o]}
        </Chip>
      ))}
    </ScrollRow>
  );
}

function CountPicker({ max, value, onChange, label }: { max: number; value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.max(max, 3)}, minmax(0, 1fr))` }} role="group" aria-label={label}>
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          aria-pressed={value === n}
          onClick={() => onChange(n)}
          className={cn(
            "flex h-12 min-w-0 items-center justify-center rounded-full text-base font-semibold outline-none focus-visible:ring-3 focus-visible:ring-foreground/25",
            value === n ? "bg-primary text-primary-foreground" : "bg-secondary",
          )}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

const DEFAULT_DAY: DaySettings = { weather: { band: "warm", rainy: false, humid: false }, occasion: "casual", count: 1 };

/** Where, how many days, outfits per day, weather, occasion; Advanced sets each day separately. */
export function PlannerForm({ onCreated }: { onCreated: (id: string) => void }) {
  const [place, setPlace] = useState("");
  const [wishes, setWishes] = useState("");
  const [dayCount, setDayCount] = useState(1);
  const [base, setBase] = useState<DaySettings>(DEFAULT_DAY);
  const [advanced, setAdvanced] = useState(false);
  const [perDay, setPerDay] = useState<DaySettings[]>([]);
  const [openDay, setOpenDay] = useState<number | null>(0);
  const create = useCreatePlan();

  // In Advanced mode each day starts from the shared settings and can then be changed.
  const days = Array.from({ length: dayCount }, (_, i) => (advanced ? (perDay[i] ?? base) : base));
  const setDay = (i: number, d: DaySettings) =>
    setPerDay((list) => {
      const next = Array.from({ length: dayCount }, (_, j) => list[j] ?? base);
      next[i] = d;
      return next;
    });

  return (
    <div className="flex flex-col gap-6 rounded-[28px] bg-card p-5">
      <label className="flex flex-col gap-3">
        <span className="text-base font-semibold">Where are you going?</span>
        <input
          value={place}
          onChange={(e) => setPlace(e.target.value)}
          maxLength={80}
          placeholder="Optional, like Jaffna or a wedding"
          className="h-14 rounded-full bg-secondary px-5 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-foreground/25"
        />
      </label>

      <Section title="How many days?">
        <CountPicker max={MAX_DAYS} value={dayCount} onChange={setDayCount} label="Days" />
      </Section>

      <button
        type="button"
        role="switch"
        aria-checked={advanced}
        onClick={() => setAdvanced((a) => !a)}
        className="flex min-h-14 items-center justify-between gap-3 rounded-[20px] bg-secondary px-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-foreground/25"
      >
        <span className="flex flex-col">
          <span className="text-base font-semibold">Set each day separately</span>
          <span className="text-sm text-muted-foreground">Different outfits, weather or occasion per day</span>
        </span>
        <span className={cn("relative h-8 w-14 shrink-0 rounded-full transition-colors", advanced ? "bg-primary" : "bg-border")}>
          <span className={cn("absolute top-1 size-6 rounded-full bg-card shadow transition-[left]", advanced ? "left-7" : "left-1")} />
        </span>
      </button>

      {!advanced ? (
        <>
          <Section title="Outfits per day">
            <CountPicker max={MAX_PER_DAY} value={base.count} onChange={(count) => setBase({ ...base, count })} label="Outfits per day" />
          </Section>
          <Section title="Weather">
            <WeatherPicker inset="card" value={base.weather} onChange={(weather) => setBase({ ...base, weather })} />
          </Section>
          <Section title="What for?">
            <OccasionPicker inset="card" value={base.occasion} onChange={(occasion) => setBase({ ...base, occasion })} />
          </Section>
        </>
      ) : (
        <ul className="flex flex-col gap-2">
          {days.map((d, i) => (
            <li key={i} className="overflow-hidden rounded-[20px] bg-secondary">
              <button
                type="button"
                aria-expanded={openDay === i}
                onClick={() => setOpenDay(openDay === i ? null : i)}
                className="flex min-h-14 w-full items-center justify-between gap-3 px-4 text-left outline-none focus-visible:bg-foreground/5"
              >
                <span className="flex flex-col">
                  <span className="text-base font-semibold">Day {i + 1}</span>
                  <span className="text-sm text-muted-foreground">{daySummary(d)}</span>
                </span>
                <ChevronDown className={cn("size-5 shrink-0 transition-transform", openDay === i && "rotate-180")} aria-hidden />
              </button>
              {openDay === i && (
                <div className="flex flex-col gap-5 bg-card px-4 py-4">
                  <Section title="Outfits">
                    <CountPicker max={MAX_PER_DAY} value={d.count} onChange={(count) => setDay(i, { ...d, count })} label={`Day ${i + 1} outfits`} />
                  </Section>
                  <Section title="Weather">
                    <WeatherPicker inset="panel" value={d.weather} onChange={(weather) => setDay(i, { ...d, weather })} />
                  </Section>
                  <Section title="What for?">
                    <OccasionPicker inset="panel" value={d.occasion} onChange={(occasion) => setDay(i, { ...d, occasion })} />
                  </Section>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <label className="flex flex-col gap-3">
        <span className="text-base font-semibold">Any ideas?</span>
        <textarea
          value={wishes}
          onChange={(e) => setWishes(e.target.value)}
          maxLength={MAX_WISHES}
          rows={2}
          placeholder="Optional, like long sleeves in the morning"
          className="resize-none rounded-[20px] bg-secondary px-5 py-4 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-foreground/25"
        />
      </label>

      {create.error && <p role="alert" className="animate-in text-destructive fade-in">{create.error.message}</p>}
      {create.isPending ? (
        <AiWorking
          className="animate-in duration-300 fade-in zoom-in-95"
          title="Planning your outfits"
          steps={[
            "Checking what suits the weather…",
            "Matching colours and patterns…",
            "Asking the AI to pick the best…",
            "Writing why each one works…",
            "This can take up to 40 seconds",
          ]}
        />
      ) : (
        <Button
          size="xl"
          onClick={() =>
            create.mutate(
              { place: place.trim() || undefined, wishes: wishes.trim() || undefined, days },
              { onSuccess: (plan) => onCreated(plan.id) },
            )
          }
        >
          {dayCount === 1 ? "Plan my outfits" : `Plan ${dayCount} days`}
        </Button>
      )}
    </div>
  );
}
