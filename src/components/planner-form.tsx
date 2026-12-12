"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCreatePlan } from "@/hooks/use-plans";
import { MAX_DAYS, MAX_PER_DAY } from "@/lib/outfits/schemas";
import { BANDS, type Band, type DaySettings, type DayWeather } from "@/lib/outfits/types";
import { LABELS, OCCASIONS, type Occasion } from "@/lib/wardrobe/enums";
import { cn } from "@/lib/utils";
import { Chip, ChipRow } from "./chip";

const BAND_LABEL: Record<Band, string> = { hot: "Hot", warm: "Warm", mild: "Mild", cool: "Cool" };

export function daySummary(d: DaySettings): string {
  const weather = [BAND_LABEL[d.weather.band], d.weather.humid && "humid", d.weather.rainy && "rainy"].filter(Boolean).join(", ");
  return `${weather}, ${LABELS.occasion[d.occasion].toLowerCase()}, ${d.count} ${d.count === 1 ? "outfit" : "outfits"}`;
}

/** Weather chips plus Rainy and Humid toggles. */
function WeatherPicker({ value, onChange }: { value: DayWeather; onChange: (w: DayWeather) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <ChipRow>
        {BANDS.map((b) => (
          <Chip key={b} selected={value.band === b} onClick={() => onChange({ ...value, band: b })}>
            {BAND_LABEL[b]}
          </Chip>
        ))}
      </ChipRow>
      <ChipRow>
        <Chip selected={value.rainy} onClick={() => onChange({ ...value, rainy: !value.rainy })}>
          Rainy
        </Chip>
        <Chip selected={value.humid} onClick={() => onChange({ ...value, humid: !value.humid })}>
          Humid
        </Chip>
      </ChipRow>
    </div>
  );
}

function OccasionPicker({ value, onChange }: { value: Occasion; onChange: (o: Occasion) => void }) {
  return (
    <ChipRow>
      {OCCASIONS.map((o) => (
        <Chip key={o} selected={value === o} onClick={() => onChange(o)}>
          {LABELS.occasion[o]}
        </Chip>
      ))}
    </ChipRow>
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
            <WeatherPicker value={base.weather} onChange={(weather) => setBase({ ...base, weather })} />
          </Section>
          <Section title="What for?">
            <OccasionPicker value={base.occasion} onChange={(occasion) => setBase({ ...base, occasion })} />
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
                    <WeatherPicker value={d.weather} onChange={(weather) => setDay(i, { ...d, weather })} />
                  </Section>
                  <Section title="What for?">
                    <OccasionPicker value={d.occasion} onChange={(occasion) => setDay(i, { ...d, occasion })} />
                  </Section>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {create.error && <p role="alert" className="text-destructive">{create.error.message}</p>}
      <Button
        size="xl"
        disabled={create.isPending}
        onClick={() =>
          create.mutate({ place: place.trim() || undefined, days }, { onSuccess: (plan) => onCreated(plan.id) })
        }
      >
        {create.isPending ? "Putting outfits together…" : dayCount === 1 ? "Plan my outfits" : `Plan ${dayCount} days`}
      </Button>
      {create.isPending && (
        <p className="-mt-3 text-center text-sm text-muted-foreground" role="status">
          This can take up to 40 seconds.
        </p>
      )}
    </div>
  );
}
