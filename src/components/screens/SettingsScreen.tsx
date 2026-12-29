import type { Settings } from "@/persistence/settings";

const OPTIONS: [Settings["autosaveDays"], string][] = [[0, "Mati"], [7, "Tiap 7 hari"], [30, "Tiap 30 hari"]];

export default function SettingsScreen({ settings, onChange }: { settings: Settings; onChange: (s: Settings) => void }) {
  return (
    <section className="panel">
      <h2 className="title">Simpan otomatis (hari game)</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {OPTIONS.map(([value, label]) => (
          <button key={value} aria-pressed={settings.autosaveDays === value}
            className={`btn ${settings.autosaveDays === value ? "btn-on" : ""}`}
            onClick={() => onChange({ autosaveDays: value })}>
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}
