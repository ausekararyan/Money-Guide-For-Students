import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, LockKeyhole, LogOut, Save, ShieldCheck, SlidersHorizontal } from "lucide-react";
import "./admin.css";
import {
  getAgentBehaviorSettings,
  loginAdmin,
  logoutAdmin,
  updateAgentBehaviorSettings,
} from "@workspace/api-client-react";

type Settings = Awaited<ReturnType<typeof getAgentBehaviorSettings>>;
type PageState = "checking" | "signed-out" | "ready" | "error";

function statusCode(error: unknown): number | undefined {
  if (typeof error === "object" && error !== null && "status" in error) {
    const status = (error as { status?: unknown }).status;
    return typeof status === "number" ? status : undefined;
  }
  return undefined;
}

function messageFromError(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null && "data" in error) {
    const data = (error as { data?: unknown }).data;
    if (typeof data === "object" && data !== null && "error" in data) {
      const message = (data as { error?: unknown }).error;
      if (typeof message === "string") return message;
    }
  }
  return fallback;
}

export default function AdminPage() {
  const [pageState, setPageState] = useState<PageState>("checking");
  const [settings, setSettings] = useState<Settings | null>(null);
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    document.title = "Pennywise · Agent admin";
    let active = true;

    getAgentBehaviorSettings()
      .then((current) => {
        if (!active) return;
        setSettings(current);
        setPageState("ready");
      })
      .catch((reason: unknown) => {
        if (!active) return;
        if (statusCode(reason) === 401) {
          setPageState("signed-out");
        } else {
          setError(messageFromError(reason, "Penny's settings could not be loaded. Try again shortly."));
          setPageState("error");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthBusy(true);
    setError("");
    setNotice("");

    try {
      await loginAdmin({ password });
      const current = await getAgentBehaviorSettings();
      setSettings(current);
      setPassword("");
      setPageState("ready");
    } catch (reason) {
      setError(
        statusCode(reason) === 401
          ? "That password did not match."
          : messageFromError(reason, "Sign-in failed. Please try again."),
      );
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings) return;

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const saved = await updateAgentBehaviorSettings({
        persona: settings.persona,
        tone: settings.tone,
        empathy: settings.empathy,
        goalOrientation: settings.goalOrientation,
      });
      setSettings(saved);
      setNotice("Saved. Penny will use these settings in the next reply.");
    } catch (reason) {
      setError(messageFromError(reason, "The settings could not be saved. Please try again."));
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    setError("");
    setNotice("");
    try {
      await logoutAdmin();
      setSettings(null);
      setPageState("signed-out");
    } catch (reason) {
      setError(messageFromError(reason, "Sign-out failed. Please try again."));
    }
  }

  return (
    <main className="admin-page">
      <header className="admin-topbar">
        <a className="admin-wordmark" href="/" aria-label="Pennywise home">
          <span className="admin-wordmark-icon"><span /></span>
          pennywise
        </a>
        <a className="admin-back-link" href="/">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to guide
        </a>
      </header>

      <div className="admin-content">
        {pageState === "checking" && (
          <section className="admin-state-card" aria-live="polite">
            <span className="admin-loader" aria-hidden="true" />
            <p>Checking admin access…</p>
          </section>
        )}

        {pageState === "error" && (
          <section className="admin-state-card" role="alert">
            <div className="admin-state-icon"><ShieldCheck size={22} /></div>
            <h1>Settings unavailable</h1>
            <p>{error}</p>
            <button className="admin-primary-button" onClick={() => window.location.reload()}>
              Try again
            </button>
          </section>
        )}

        {pageState === "signed-out" && (
          <section className="admin-login-card">
            <div className="admin-state-icon"><LockKeyhole size={22} /></div>
            <p className="admin-eyebrow">PRIVATE WORKSPACE</p>
            <h1>Sign in to Pennywise</h1>
            <p className="admin-intro">Enter the shared admin password to adjust Penny’s behavior.</p>
            <form className="admin-login-form" onSubmit={handleLogin}>
              <label htmlFor="admin-password">Admin password</label>
              <input
                autoComplete="current-password"
                id="admin-password"
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
              {error && <p className="admin-feedback admin-feedback-error" role="alert">{error}</p>}
              <button className="admin-primary-button" disabled={authBusy} type="submit">
                {authBusy ? "Signing in…" : "Sign in"}
              </button>
            </form>
          </section>
        )}

        {pageState === "ready" && settings && (
          <>
            <div className="admin-heading-row">
              <div>
                <p className="admin-eyebrow">AGENT SETTINGS</p>
                <h1>Shape Penny’s voice.</h1>
                <p className="admin-intro">
                  Choose how Penny speaks and how strongly it guides students toward a next step.
                </p>
              </div>
              <button className="admin-logout-button" onClick={handleLogout} type="button">
                <LogOut size={16} aria-hidden="true" />
                Sign out
              </button>
            </div>

            <form className="admin-settings-form" onSubmit={handleSave}>
              <section className="admin-section">
                <div className="admin-section-heading">
                  <span className="admin-section-icon"><ShieldCheck size={19} /></span>
                  <div>
                    <h2>Persona</h2>
                    <p>Who Penny is when helping a student with money questions.</p>
                  </div>
                </div>
                <label htmlFor="agent-persona">Describe Penny’s role</label>
                <textarea
                  id="agent-persona"
                  maxLength={500}
                  onChange={(event) => setSettings({ ...settings, persona: event.target.value })}
                  required
                  rows={3}
                  value={settings.persona}
                />
                <span className="admin-character-count">{settings.persona.length}/500</span>
              </section>

              <section className="admin-section">
                <div className="admin-section-heading">
                  <span className="admin-section-icon"><SlidersHorizontal size={19} /></span>
                  <div>
                    <h2>Tone</h2>
                    <p>Set the language and overall feel of Penny’s replies.</p>
                  </div>
                </div>
                <label htmlFor="agent-tone">Describe the tone</label>
                <textarea
                  id="agent-tone"
                  maxLength={300}
                  onChange={(event) => setSettings({ ...settings, tone: event.target.value })}
                  required
                  rows={2}
                  value={settings.tone}
                />
                <span className="admin-character-count">{settings.tone.length}/300</span>
              </section>

              <section className="admin-section admin-scale-section">
                <div className="admin-section-heading">
                  <span className="admin-section-icon"><span className="admin-scale-glyph">0–10</span></span>
                  <div>
                    <h2>Empathy scale</h2>
                    <p>Set how much emotional acknowledgment and support Penny uses.</p>
                  </div>
                </div>
                <div className="admin-slider-value">
                  <label htmlFor="agent-empathy">Empathy</label>
                  <output htmlFor="agent-empathy">{settings.empathy}<span>/10</span></output>
                </div>
                <input
                  className="admin-range"
                  id="agent-empathy"
                  max={10}
                  min={0}
                  onChange={(event) => setSettings({ ...settings, empathy: Number(event.target.value) })}
                  type="range"
                  value={settings.empathy}
                />
                <div className="admin-range-ends"><span>Brief and neutral</span><span>Warm and validating</span></div>
              </section>

              <section className="admin-section admin-scale-section">
                <div className="admin-section-heading">
                  <span className="admin-section-icon"><span className="admin-scale-glyph">0–10</span></span>
                  <div>
                    <h2>Response direction</h2>
                    <p>Choose between a more passive response and actively guiding toward a goal.</p>
                  </div>
                </div>
                <div className="admin-slider-value">
                  <label htmlFor="agent-goal-orientation">Passive ↔ Goal-oriented</label>
                  <output htmlFor="agent-goal-orientation">{settings.goalOrientation}<span>/10</span></output>
                </div>
                <input
                  className="admin-range"
                  id="agent-goal-orientation"
                  max={10}
                  min={0}
                  onChange={(event) => setSettings({ ...settings, goalOrientation: Number(event.target.value) })}
                  type="range"
                  value={settings.goalOrientation}
                />
                <div className="admin-range-ends"><span>Passive: explain and explore</span><span>Goal-oriented: suggest a next step</span></div>
                <p className="admin-scale-note">At every level, suggestions remain optional and Penny will not pressure students.</p>
              </section>

              <div className="admin-save-row">
                <div aria-live="polite">
                  {error && <p className="admin-feedback admin-feedback-error" role="alert">{error}</p>}
                  {notice && <p className="admin-feedback admin-feedback-success">{notice}</p>}
                </div>
                <button className="admin-primary-button admin-save-button" disabled={saving} type="submit">
                  <Save size={16} aria-hidden="true" />
                  {saving ? "Saving…" : "Save settings"}
                </button>
              </div>
              <p className="admin-updated-at">
                Last saved {new Date(settings.updatedAt).toLocaleString()}
              </p>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
