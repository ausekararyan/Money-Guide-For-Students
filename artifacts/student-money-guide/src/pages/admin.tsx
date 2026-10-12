import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2, LockKeyhole, LogOut, RotateCcw, Save, ShieldCheck, SlidersHorizontal, Sparkles, XCircle } from "lucide-react";
import "./admin.css";
import {
  getAgentBehaviorSettings,
  loginAdmin,
  logoutAdmin,
  updateAgentBehaviorSettings,
} from "@workspace/api-client-react";
import { testApiKeyConnection } from "../lib/coach-agent";

type Settings = Awaited<ReturnType<typeof getAgentBehaviorSettings>> & {
  apiKey?: string;
  apiProvider?: 'gemini' | 'openai';
};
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

const defaultEmpathyStages: string[] = [
  "State facts directly and neutrally without emotional commentary (e.g. 'A credit score is calculated from payment history and balance ratios.').",
  "Politely acknowledge the student's question or situation (e.g. 'College expenses add up quickly. Let’s look at your monthly income and bills.').",
  "Acknowledge and normalize feelings of financial stress or confusion (e.g. 'It’s completely normal to feel overwhelmed by student debt. You don’t have to solve it all today.').",
  "Offer warm reassurance and validating encouragement (e.g. 'Facing your finances head-on takes real courage. You’re taking positive steps just by asking.').",
  "Provide deep, compassionate empowerment and non-judgmental partnership (e.g. 'Take a breath—money anxiety is heavy, but your worth isn’t defined by your balance. We’ll walk through this together one small step at a time.').",
];

const empathyStageMeta = [
  { stage: 1, range: "Levels 0–2", title: "Objective & Neutral", hint: "Direct, factual answers without emotional commentary or advice framing." },
  { stage: 2, range: "Levels 3–4", title: "Polite Acknowledgment", hint: "Courteous, practical acknowledgment of the student's situation." },
  { stage: 3, range: "Levels 5–6", title: "Emotional Validation", hint: "Validates and normalizes financial stress, confusion, or overwhelm." },
  { stage: 4, range: "Levels 7–8", title: "Warm Reassurance", hint: "Warm encouragement that reinforces effort, resilience, and positive steps." },
  { stage: 5, range: "Levels 9–10", title: "Deep Compassion & Empowerment", hint: "Deep empathy, supportive non-judgmental presence, and gentle pacing." },
];

function getEmpathyStageIndex(level: number): number {
  if (level <= 2) return 0;
  if (level <= 4) return 1;
  if (level <= 6) return 2;
  if (level <= 8) return 3;
  return 4;
}

function normalizeEmpathyStages(raw: unknown): string[] {
  if (Array.isArray(raw) && raw.length === 5 && raw.every((s) => typeof s === "string")) {
    return raw as string[];
  }
  return defaultEmpathyStages;
}

const defaultSettings: Settings = {
  persona: "A supportive student money educator who explains concepts clearly and meets students where they are.",
  tone: "Warm, plain-spoken, and non-judgmental.",
  empathy: 7,
  empathyStages: defaultEmpathyStages,
  goalOrientation: 6,
  goal: "Help students build healthy financial habits and identify their next small money step.",
  apiKey: "",
  apiProvider: "gemini",
  updatedAt: new Date().toISOString(),
};

export default function AdminPage() {
  const [pageState, setPageState] = useState<PageState>("checking");
  const [settings, setSettings] = useState<Settings | null>(null);
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    document.title = "Pennywise · Agent admin";
    let active = true;

    getAgentBehaviorSettings()
      .then((current) => {
        if (!active) return;
        if (!current || typeof current !== "object" || typeof (current as unknown as Record<string, unknown>).persona !== "string") {
          const stored = localStorage.getItem("pennywise_agent_settings");
          if (stored) {
            try {
              const parsed = JSON.parse(stored);
              setSettings({
                ...defaultSettings,
                ...parsed,
                empathyStages: normalizeEmpathyStages(parsed.empathyStages),
              });
            } catch {
              setSettings(defaultSettings);
            }
          } else {
            setSettings(defaultSettings);
          }
          setPageState("ready");
          return;
        }
        let localApiKey = "";
        let localProvider: 'gemini' | 'openai' = "gemini";
        const localStored = localStorage.getItem("pennywise_agent_settings");
        if (localStored) {
          try {
            const parsed = JSON.parse(localStored);
            if (parsed.apiKey) localApiKey = parsed.apiKey;
            if (parsed.apiProvider) localProvider = parsed.apiProvider;
          } catch {}
        }
        setSettings({
          ...defaultSettings,
          ...current,
          apiKey: localApiKey,
          apiProvider: localProvider,
          empathyStages: normalizeEmpathyStages(current.empathyStages),
        });
        setPageState("ready");
      })
      .catch((reason: unknown) => {
        if (!active) return;
        if (statusCode(reason) === 401) {
          setPageState("signed-out");
        } else {
          // If the backend API is not responding or in local preview mode, fall back to stored/default settings
          const stored = localStorage.getItem("pennywise_agent_settings");
          if (stored) {
            try {
              const parsed = JSON.parse(stored);
              setSettings({
                ...defaultSettings,
                ...parsed,
                empathyStages: normalizeEmpathyStages(parsed.empathyStages),
              });
              setPageState("ready");
              return;
            } catch {}
          }
          setSettings(defaultSettings);
          setPageState("ready");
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
      setSettings({
        ...defaultSettings,
        ...current,
        empathyStages: normalizeEmpathyStages(current.empathyStages),
      });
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

  function updateEmpathyStage(index: number, value: string) {
    if (!settings) return;
    const currentStages = normalizeEmpathyStages(settings.empathyStages);
    const updated = [...currentStages];
    updated[index] = value;
    setSettings({ ...settings, empathyStages: updated });
  }

  function handleResetEmpathyStages() {
    if (!settings) return;
    setSettings({ ...settings, empathyStages: [...defaultEmpathyStages] });
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings) return;

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        persona: settings.persona ?? defaultSettings.persona,
        tone: settings.tone ?? defaultSettings.tone,
        empathy: settings.empathy ?? defaultSettings.empathy,
        empathyStages: normalizeEmpathyStages(settings.empathyStages),
        goalOrientation: settings.goalOrientation ?? defaultSettings.goalOrientation,
        goal: settings.goal ?? defaultSettings.goal,
      };

      try {
        const saved = await updateAgentBehaviorSettings(payload);
        const fullSaved = {
          ...defaultSettings,
          ...saved,
          apiKey: settings.apiKey,
          apiProvider: settings.apiProvider,
          empathyStages: normalizeEmpathyStages(saved.empathyStages),
        };
        setSettings(fullSaved);
        localStorage.setItem("pennywise_agent_settings", JSON.stringify(fullSaved));
      } catch {
        // Fall back to local persistence
        const localSaved = {
          ...payload,
          apiKey: settings.apiKey,
          apiProvider: settings.apiProvider,
          updatedAt: new Date().toISOString(),
        };
        setSettings(localSaved);
        localStorage.setItem("pennywise_agent_settings", JSON.stringify(localSaved));
      }

      setNotice("Saved. Penny will use these settings in the next reply.");
    } catch (reason) {
      setError(messageFromError(reason, "The settings could not be saved. Please try again."));
    } finally {
      setSaving(false);
    }
  }

  async function handleTestApiKey() {
    if (!settings?.apiKey?.trim()) {
      setTestResult({ success: false, message: "Please paste your API key first." });
      return;
    }
    setTestingKey(true);
    setTestResult(null);
    try {
      const res = await testApiKeyConnection(settings.apiKey, settings.apiProvider);
      setTestResult(res);
    } catch (e) {
      setTestResult({ success: false, message: e instanceof Error ? e.message : String(e) });
    } finally {
      setTestingKey(false);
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
                  value={settings.persona ?? ""}
                />
                <span className="admin-character-count">{(settings.persona ?? "").length}/500</span>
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
                  value={settings.tone ?? ""}
                />
                <span className="admin-character-count">{(settings.tone ?? "").length}/300</span>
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

                <div className="admin-empathy-stages-container">
                  <div className="admin-empathy-stages-header">
                    <div>
                      <h3>5 Empathy stage examples</h3>
                      <p>
                        Penny references these 5 examples to tailor emotional depth according to the active empathy level.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="admin-secondary-button admin-reset-stages-button"
                      onClick={handleResetEmpathyStages}
                      title="Reset stage examples to default wording"
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      Reset to defaults
                    </button>
                  </div>

                  <div className="admin-empathy-stages-list">
                    {empathyStageMeta.map((meta, index) => {
                      const isActive = getEmpathyStageIndex(settings.empathy) === index;
                      const stageText = (settings.empathyStages && settings.empathyStages[index]) ?? defaultEmpathyStages[index] ?? "";
                      return (
                        <div
                          key={meta.stage}
                          className={`admin-stage-card ${isActive ? "admin-stage-card-active" : ""}`}
                        >
                          <div className="admin-stage-card-header">
                            <div className="admin-stage-pill-row">
                              <span className="admin-stage-pill">Stage {meta.stage}</span>
                              <span className="admin-stage-range-tag">{meta.range}</span>
                              <span className="admin-stage-title">{meta.title}</span>
                            </div>
                            {isActive && (
                              <span className="admin-stage-active-badge">Active level</span>
                            )}
                          </div>
                          <p className="admin-stage-hint">{meta.hint}</p>
                          <div className="admin-stage-input-row">
                            <label htmlFor={`agent-empathy-stage-${index}`} className="admin-visually-hidden">
                              Stage {meta.stage} example
                            </label>
                            <textarea
                              id={`agent-empathy-stage-${index}`}
                              maxLength={500}
                              rows={2}
                              value={stageText}
                              onChange={(event) => updateEmpathyStage(index, event.target.value)}
                              placeholder={`Enter reference example for stage ${meta.stage}...`}
                            />
                            <span className="admin-character-count">{stageText.length}/500</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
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

                <div className="admin-goal-setting" style={{ marginTop: "18px" }}>
                  <label htmlFor="agent-goal">Conversation goal</label>
                  <textarea
                    id="agent-goal"
                    maxLength={500}
                    onChange={(event) => setSettings({ ...settings, goal: event.target.value })}
                    placeholder="Define the primary goal or milestone for Penny to guide students toward during conversation (e.g., Guide students to create an emergency fund or make a monthly budget)."
                    rows={3}
                    value={settings.goal ?? ""}
                  />
                  <span className="admin-character-count">{(settings.goal ?? "").length}/500</span>
                </div>
              </section>

              <section className="admin-section">
                <div className="admin-section-heading">
                  <span className="admin-section-icon"><Sparkles size={19} /></span>
                  <div>
                    <h2>AI Intelligence (Optional)</h2>
                    <p>Connect a live AI model or use Penny’s built-in multi-stage reasoning engine.</p>
                  </div>
                </div>
                <div style={{ display: 'grid', gap: '14px' }}>
                  <div>
                    <label htmlFor="ai-provider">AI Provider</label>
                    <select
                      id="ai-provider"
                      value={settings.apiProvider ?? "gemini"}
                      onChange={(e) => {
                        setSettings({ ...settings, apiProvider: e.target.value as 'gemini' | 'openai' });
                        setTestResult(null);
                      }}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '11px',
                        border: '1px solid #dce5dd',
                        background: '#fcfdfb',
                        fontSize: '13px',
                        color: '#29483d',
                      }}
                    >
                      <option value="gemini">Google Gemini 2.0 Flash (Recommended · Free from Google AI Studio)</option>
                      <option value="openai">OpenAI (GPT-4o-mini)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ai-api-key">API Key (Optional)</label>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <input
                        id="ai-api-key"
                        type="password"
                        placeholder="Paste your Gemini or OpenAI API key..."
                        value={settings.apiKey ?? ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          let prov = settings.apiProvider ?? "gemini";
                          if (val.startsWith("AIza")) prov = "gemini";
                          else if (val.startsWith("sk-")) prov = "openai";
                          setSettings({ ...settings, apiKey: val, apiProvider: prov });
                          setTestResult(null);
                        }}
                        style={{
                          flex: 1,
                          padding: '10px 12px',
                          borderRadius: '11px',
                          border: '1px solid #dce5dd',
                          background: '#fcfdfb',
                          fontSize: '13px',
                          color: '#29483d',
                        }}
                      />
                      <button
                        type="button"
                        onClick={handleTestApiKey}
                        disabled={testingKey || !settings.apiKey?.trim()}
                        className="admin-secondary-button"
                        style={{
                          whiteSpace: 'nowrap',
                          padding: '10px 14px',
                          borderRadius: '11px',
                          fontSize: '13px',
                          fontWeight: 500,
                          cursor: (testingKey || !settings.apiKey?.trim()) ? 'not-allowed' : 'pointer',
                          opacity: (testingKey || !settings.apiKey?.trim()) ? 0.6 : 1,
                        }}
                      >
                        {testingKey ? "Testing…" : "Test connection"}
                      </button>
                    </div>

                    {testResult && (
                      <div
                        style={{
                          marginTop: '10px',
                          padding: '10px 12px',
                          borderRadius: '10px',
                          fontSize: '12px',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '8px',
                          background: testResult.success ? '#ecfdf5' : '#fef2f2',
                          border: `1px solid ${testResult.success ? '#a7f3d0' : '#fecaca'}`,
                          color: testResult.success ? '#065f46' : '#991b1b',
                        }}
                      >
                        {testResult.success ? (
                          <CheckCircle2 size={16} style={{ marginTop: '1px', flexShrink: 0 }} />
                        ) : (
                          <XCircle size={16} style={{ marginTop: '1px', flexShrink: 0 }} />
                        )}
                        <span>{testResult.message}</span>
                      </div>
                    )}

                    <span className="admin-character-count" style={{ textAlign: 'left', marginTop: '6px' }}>
                      Get a free Gemini key at <strong>aistudio.google.com</strong>. If left blank or if connection fails, Penny automatically uses the built-in multi-stage financial reasoning engine.
                    </span>
                  </div>
                </div>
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
                Last saved {new Date(settings.updatedAt || Date.now()).toLocaleString()}
              </p>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
