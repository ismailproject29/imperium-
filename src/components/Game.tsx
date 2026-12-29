"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { setSpeed } from "@/core/actions";
import { formatGameDate } from "@/core/date";
import type { Speed } from "@/core/types";
import { saveGame } from "@/persistence/saves";
import { DEFAULT_SETTINGS, loadSettings, storeSettings, type Settings } from "@/persistence/settings";
import { updateGame, useGame } from "@/state/store";
import { useGameLoop } from "@/state/useGameLoop";
import MainMenu from "./screens/MainMenu";
import FlagView from "./FlagView";
import Founding from "./screens/Founding";
import Institutions from "./screens/Institutions";
import Achievements from "./screens/Achievements";
import Budget from "./screens/Budget";
import Cabinet from "./screens/Cabinet";
import Command from "./screens/Command";
import Construction from "./screens/Construction";
import Economy from "./screens/Economy";
import EventCenter from "./screens/EventCenter";
import IsoMap from "./screens/IsoMap";
import Ministers from "./screens/Ministers";
import Population from "./screens/Population";
import CountryProfile from "./screens/CountryProfile";
import MapScreen from "./screens/MapScreen";
import Office from "./screens/Office";
import Overview from "./screens/Overview";
import SaveLoad from "./screens/SaveLoad";
import SettingsScreen from "./screens/SettingsScreen";

const SCREENS = {
  overview: "Ikhtisar", iso: "Peta Isometrik", map: "Peta Wilayah", office: "Kantor Presiden", cabinet: "Kabinet", ministers: "Menteri", budget: "Anggaran",
  economy: "Ekonomi", population: "Penduduk", construction: "Konstruksi", events: "Peristiwa", institutions: "Institusi", achievements: "Prestasi",
  profile: "Profil Negara", saves: "Arsip", settings: "Pengaturan",
} as const;
type Screen = keyof typeof SCREENS;
const SPEEDS: [Speed, string][] = [["paused", "Jeda"], ["normal", "Normal"], ["fast", "Cepat"]];

export default function Game() {
  useGameLoop();
  const game = useGame();
  const [screen, setScreen] = useState<Screen>("overview");
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [notice, setNotice] = useState("");
  const autosavedAt = useRef({ id: "", day: 0 });

  useEffect(() => setSettings(loadSettings()), []);

  useEffect(() => {
    if (!game) return;
    const mark = autosavedAt.current;
    if (mark.id !== game.id || game.clock.day < mark.day) {
      autosavedAt.current = { id: game.id, day: game.clock.day };
      return;
    }
    if (settings.autosaveDays && game.clock.day - mark.day >= settings.autosaveDays) {
      autosavedAt.current = { id: game.id, day: game.clock.day };
      saveGame("auto", game)
        .then(() => setNotice(`Simpan otomatis: ${formatGameDate(game.clock.day)}`))
        .catch(() => setNotice("Simpan otomatis gagal. Periksa penyimpanan browser."));
    }
  }, [game, settings.autosaveDays]);

  const changeSettings = useCallback((next: Settings) => {
    setSettings(next);
    storeSettings(next);
  }, []);

  if (!game) return <MainMenu onStart={() => setScreen("overview")} />;
  if (!game.politics) return <Founding key={game.id} game={game} />;
  const { identity } = game.politics;
  const open = game.nation!.events.filter((e) => !e.resolved);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 p-4">
      <header className="panel flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <FlagView flag={identity.flag} className="h-10 w-15 rounded-sm border border-slate-600" />
          <div>
            <p className="title">{game.country.name}</p>
            <p className="text-sm text-slate-400">{formatGameDate(game.clock.day)}</p>
          </div>
        </div>
        <div className="flex gap-2" role="group" aria-label="Kecepatan waktu">
          {SPEEDS.map(([speed, label]) => (
            <button key={speed} aria-pressed={game.clock.speed === speed}
              className={`btn ${game.clock.speed === speed ? "btn-on" : ""}`}
              onClick={() => updateGame((g) => setSpeed(g, speed))}>
              {label}
            </button>
          ))}
        </div>
      </header>

      {open.length > 0 && (
        <button className={`panel text-left text-sm ${open.some((e) => e.critical) ? "border-red-400 text-red-200" : "text-amber-200"}`} onClick={() => setScreen("events")}>
          {open.length} peristiwa menunggu keputusan: {open.at(-1)!.title} →
        </button>
      )}

      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {(Object.keys(SCREENS) as Screen[]).map((key) => (
          <button key={key} className={`btn shrink-0 ${screen === key ? "btn-on" : ""}`} onClick={() => setScreen(key)}>
            {SCREENS[key]}{key === "events" && open.length > 0 ? ` (${open.length})` : ""}
          </button>
        ))}
      </nav>

      <main>
        {screen === "overview" && <Overview game={game} />}
        {screen === "map" && <MapScreen world={game.world} projects={game.nation!.projects} />}
        {screen === "profile" && <CountryProfile world={game.world} currency={identity.symbol} />}
        {screen === "institutions" && <Institutions game={game} />}
        {screen === "iso" && <IsoMap key={game.id} game={game} />}
        {screen === "office" && <><Command game={game} /><div className="mt-4"><Office game={game} /></div></>}
        {screen === "cabinet" && <Cabinet game={game} />}
        {screen === "ministers" && <Ministers game={game} />}
        {screen === "budget" && <Budget game={game} />}
        {screen === "economy" && <Economy game={game} />}
        {screen === "population" && <Population game={game} />}
        {screen === "construction" && <Construction game={game} />}
        {screen === "events" && <EventCenter game={game} />}
        {screen === "achievements" && <Achievements game={game} />}
        {screen === "saves" && <SaveLoad game={game} />}
        {screen === "settings" && <SettingsScreen settings={settings} onChange={changeSettings} />}
      </main>

      <p className="text-center text-xs text-slate-500" role="status">{notice}</p>
    </div>
  );
}
