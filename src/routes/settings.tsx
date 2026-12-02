import { createFileRoute } from "@tanstack/react-router";
import { Database, Keyboard, LayoutPanelLeft, Lock, Palette, VenetianMask, Zap } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { CHRISTMAS_THEMES, isChristmasAvailable } from "@/lib/christmas";
import {
  CLOAK_PRESETS,
  DEFAULT_SETTINGS,
  PANIC_TARGETS,
  useIntonix,
  type BackgroundMode,
  type ThemeId,
} from "@/lib/intonix-store";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — IntonixUB" },
      {
        name: "description",
        content:
          "Customize IntonixUB with themes, interactive backgrounds, tab cloaking, panic keybinds and local data tools.",
      },
      { property: "og:title", content: "Settings — IntonixUB" },
      {
        property: "og:description",
        content: "Themes, tab cloaking, panic keybinds and save data — all in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

const THEMES: { id: ThemeId; label: string; swatch: string }[] = [
  { id: "intonix", label: "Electric Night", swatch: "linear-gradient(135deg,#090712,#7c3aed 45%,#ec4899 72%,#22d3ee)" },
  { id: "oled", label: "Midnight OLED", swatch: "linear-gradient(135deg,#000,#3d3d3d)" },
  { id: "cyberpunk", label: "Cyberpunk", swatch: "linear-gradient(135deg,#2b0f3a,#ff2e88)" },
  { id: "nord", label: "Nord", swatch: "linear-gradient(135deg,#3b4252,#88c0d0)" },
  { id: "catppuccin", label: "Catppuccin", swatch: "linear-gradient(135deg,#302d41,#f5c2e7)" },
  { id: "light", label: "Light Mode", swatch: "linear-gradient(135deg,#f4f6fb,#3a6df0)" },
  { id: "dracula", label: "Dracula", swatch: "linear-gradient(135deg,#282a36,#bd93f9)" },
  { id: "gruvbox", label: "Gruvbox", swatch: "linear-gradient(135deg,#282828,#d79921)" },
  { id: "solarized", label: "Solarized", swatch: "linear-gradient(135deg,#073642,#2aa198)" },
  { id: "synthwave", label: "Synthwave", swatch: "linear-gradient(135deg,#24113c,#ff4fa3)" },
  { id: "neoncity", label: "Neon City", swatch: "linear-gradient(135deg,#0c0620,#7c3aed 50%,#f472b6)" },
  { id: "forest", label: "Forest", swatch: "linear-gradient(135deg,#102a24,#34d399)" },
  { id: "rosewater", label: "Rosewater", swatch: "linear-gradient(135deg,#351a2a,#fb7185)" },
  { id: "mono", label: "Monochrome", swatch: "linear-gradient(135deg,#101010,#e5e5e5)" },
  { id: "abyss", label: "Abyss", swatch: "linear-gradient(135deg,#031525,#22d3ee)" },
  { id: "ember", label: "Ember", swatch: "linear-gradient(135deg,#291410,#f97316)" },
  { id: "paper", label: "Paper", swatch: "linear-gradient(135deg,#faf7ed,#a16207)" },
];

const BACKGROUNDS: { id: BackgroundMode; label: string }[] = [
  { id: "solid", label: "Solid color" },
  { id: "mesh", label: "Gradient mesh" },
  { id: "particles", label: "Animated particles" },
  { id: "aurora", label: "Aurora ribbons" },
  { id: "grid", label: "Neon grid" },
  { id: "image", label: "Custom image" },
];

function SettingsPage() {
  const {
    settings,
    setSettings,
    resetSettings,
    clearData,
    exportData,
    importData,
    favorites,
    recent,
  } = useIntonix();
  const { session } = useAuth();
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(""), 2600);
  };

  return (
    <div className="relative z-10 mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-extrabold md:text-4xl">Settings</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Everything is stored locally on this device and applies instantly.
      </p>

      {notice && (
        <p className="mt-4 rounded-xl glass px-4 py-2 text-sm text-primary">{notice}</p>
      )}

      {/* Proxy engine */}
      <Card icon={<Zap className="size-4 text-primary" />} title="Proxy engine">
        {session ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {([
              { id: "wisp", label: "Wisp Turbo", desc: "Fast tunnel, best for video and live sites." },
              { id: "uv", label: "Ultraviolet (standard)", desc: "Reliable fallback through the standard engine." },
            ] as const).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => { setSettings({ transport: o.id }); flash(`Now using ${o.label}. Reopen the console to apply.`); }}
                className={`rounded-xl border p-3 text-left transition-colors ${settings.transport === o.id ? "border-primary bg-primary/10" : "border-border hover:bg-secondary/60"}`}
              >
                <p className="text-sm font-semibold">{o.label}</p>
                <p className="mt-1 text-xs text-muted-foreground">{o.desc}</p>
              </button>
            ))}
          </div>
        ) : (
          <p className="flex items-center gap-2 rounded-xl border border-border p-3 text-sm text-muted-foreground">
            <Lock className="size-4" /> Engine switching is locked to signed-in accounts. Guests use Ultraviolet.
          </p>
        )}
      </Card>

      {/* Cloaking */}
      <Card icon={<VenetianMask className="size-4 text-primary" />} title="Tab cloaking & stealth">
        <div className="grid gap-3 sm:grid-cols-3">
          {CLOAK_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() =>
                setSettings({
                  cloakTitle: preset.id === "none" ? "" : preset.title,
                  cloakFavicon: preset.id === "none" ? "/favicon.svg" : preset.favicon,
                })
              }
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${
                settings.cloakTitle === preset.title || (preset.id === "none" && !settings.cloakTitle)
                  ? "border-primary/60 glow"
                  : "border-border bg-secondary/50 hover:border-primary/40"
              }`}
            >
              <img src={preset.favicon} alt="" className="size-4 rounded" />
              <span className="truncate">{preset.id === "none" ? "No cloak" : preset.title}</span>
            </button>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Custom tab title">
            <input
              value={settings.cloakTitle}
              onChange={(e) => setSettings({ cloakTitle: e.target.value })}
              placeholder="IntonixUB"
              className="input"
            />
          </Field>
          <Field label="Custom favicon URL">
            <input
              value={settings.cloakFavicon}
              onChange={(e) => setSettings({ cloakFavicon: e.target.value })}
              placeholder="https://example.com/icon.png"
              className="input"
            />
          </Field>
        </div>
      </Card>

      {/* Navigation & motion */}
      <Card icon={<LayoutPanelLeft className="size-4 text-primary" />} title="Navigation & motion">
        <Field label="Navigation style">
          <div className="grid grid-cols-2 gap-2">
            {(["top", "sidebar"] as const).map((mode) => (
              <Button
                key={mode}
                variant={settings.navMode === mode ? "default" : "outline"}
                onClick={() => setSettings({ navMode: mode })}
                className="spring-press"
              >
                {mode === "top" ? "Top bar" : "Sidebar"}
              </Button>
            ))}
          </div>
        </Field>
        <label className="mt-4 flex items-center justify-between gap-3 text-sm">
          <span>Theme animations (skyline, snow). Turn off to use your background choice instead.</span>
          <input
            type="checkbox"
            className="size-5 shrink-0 accent-primary"
            checked={settings.themeFx}
            onChange={(e) => setSettings({ themeFx: e.target.checked })}
          />
        </label>
      </Card>

      {/* Appearance */}
      <Card icon={<Palette className="size-4 text-primary" />} title="Appearance & themes">
        {isChristmasAvailable() && CHRISTMAS_THEMES.map((theme) => (
          <Button
            key={theme.id}
            variant="outline"
            aria-pressed={settings.theme === theme.id}
            onClick={() => setSettings({ theme: theme.id })}
            className="holiday-picker mb-4 flex h-auto w-full flex-wrap justify-between gap-3 overflow-hidden rounded-lg px-4 py-4 text-left"
          >
            <span className="flex items-center gap-3">
              <span className={`${theme.swatch} block size-12 shrink-0 rounded-md`} aria-hidden="true" />
              <span className="flex flex-col items-start gap-1"><span className="font-display font-bold">Christmas · {theme.label}</span><span className="text-xs text-muted-foreground">Limited edition · 2026</span></span>
            </span>
            <span className="text-xs font-semibold text-primary">{settings.theme === theme.id ? "Selected" : "Select theme"}</span>
          </Button>
        ))}
        <div className="grid gap-3 sm:grid-cols-3">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              onClick={() => setSettings({ theme: theme.id })}
              className={`overflow-hidden rounded-xl border text-left transition-colors ${
                settings.theme === theme.id
                  ? "border-primary/60 glow"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <span className="block h-14 w-full" style={{ backgroundImage: theme.swatch }} aria-hidden />
              <span className="block px-3 py-2 text-sm font-medium">{theme.label}</span>
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Accent color">
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={settings.accent ?? "#7c3aed"}
                onChange={(e) => setSettings({ accent: e.target.value })}
                aria-label="Accent color"
                className="size-10 cursor-pointer rounded-lg border border-input bg-transparent"
              />
              <button
                type="button"
                onClick={() => setSettings({ accent: null })}
                className="rounded-lg bg-secondary/70 px-3 py-2 text-xs font-medium"
              >
                Use theme default
              </button>
            </div>
          </Field>

          <Field label="Background style">
            <div className="flex flex-wrap gap-2">
              {BACKGROUNDS.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setSettings({ background: bg.id })}
                  className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                    settings.background === bg.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary/70"
                  }`}
                >
                  {bg.label}
                </button>
              ))}
            </div>
          </Field>
        </div>

        {settings.background === "image" && (
          <Field label="Background image URL" className="mt-4">
            <input
              value={settings.backgroundImage}
              onChange={(e) => setSettings({ backgroundImage: e.target.value })}
              placeholder="https://images.example.com/wallpaper.jpg"
              className="input"
            />
          </Field>
        )}
      </Card>

      {/* Keybinds */}
      <Card icon={<Keyboard className="size-4 text-primary" />} title="Keybinds & emergency redirect">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Panic key">
            <button
              type="button"
              onClick={() => setListening(true)}
              onKeyDown={(e) => {
                if (!listening) return;
                e.preventDefault();
                setSettings({ panicKey: e.key });
                setListening(false);
                flash(`Panic key set to "${e.key}".`);
              }}
              className={`w-full rounded-xl border px-4 py-3 font-mono text-sm ${
                listening ? "border-primary/60 glow" : "border-input bg-secondary/50"
              }`}
            >
              {listening ? "Press any key…" : settings.panicKey}
            </button>
          </Field>

          <Field label="Redirect destination">
            <select
              value={settings.panicUrl}
              onChange={(e) => setSettings({ panicUrl: e.target.value })}
              className="input"
            >
              {PANIC_TARGETS.map((target) => (
                <option key={target.id} value={target.url}>
                  {target.label}
                </option>
              ))}
              {!PANIC_TARGETS.some((t) => t.url === settings.panicUrl) && (
                <option value={settings.panicUrl}>Custom</option>
              )}
            </select>
          </Field>
        </div>
        <Field label="Custom redirect URL" className="mt-4">
          <input
            value={settings.panicUrl}
            onChange={(e) => setSettings({ panicUrl: e.target.value })}
            className="input"
          />
        </Field>
      </Card>

      {/* Data */}
      <Card icon={<Database className="size-4 text-primary" />} title="Data & storage">
        <p className="text-sm text-muted-foreground">
          {favorites.length} favorite{favorites.length === 1 ? "" : "s"} · {recent.length} recently
          played
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Action disabled={saving} onClick={async () => {
            setSaving(true);
            try { await exportData(); flash("Save exported."); }
            catch { flash("Could not export cookies. Please try again."); }
            finally { setSaving(false); }
          }}>Export save data</Action>
          <Action disabled={saving} onClick={() => fileRef.current?.click()}>Import save data</Action>
          <Action
            onClick={() => {
              clearData();
              flash("Local cache cleared.");
            }}
          >
            Clear local cache
          </Action>
          <Action
            danger
            onClick={() => {
              resetSettings();
              flash("Preferences reset to defaults.");
            }}
          >
            Reset preferences
          </Action>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept=".intonixsave,.json,application/json"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const input = e.target;
            setSaving(true);
            try {
              const ok = await importData(await file.text());
              flash(ok ? "Save data and cookies imported. Reopen console tabs to apply." : "That save could not be imported.");
            } catch { flash("That file could not be read."); }
            finally { input.value = ""; setSaving(false); }
          }}
        />
        <p className="mt-3 text-xs text-muted-foreground">
          Save files contain website cookies and may grant access to signed-in accounts. Keep them private.
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          Defaults: {DEFAULT_SETTINGS.theme} theme, panic key {DEFAULT_SETTINGS.panicKey}.
        </p>
      </Card>
    </div>
  );
}

function Card({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-6 rounded-2xl glass p-5">
      <h2 className="mb-4 flex items-center gap-2 font-display text-base font-bold">
        {icon} {title}
      </h2>
      {children}
    </section>
  );
}

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </span>
      {children}
    </label>
  );
}

function Action({
  children,
  onClick,
  danger,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <Button
      type="button"
      onClick={onClick}
      disabled={disabled}
      variant="secondary"
      className={`rounded-xl px-4 py-2 text-sm font-semibold transition-transform hover:scale-[1.03] ${
        danger
          ? "border border-destructive/50 text-destructive"
          : "bg-secondary/70 text-foreground"
      }`}
    >
      {children}
    </Button>
  );
}
