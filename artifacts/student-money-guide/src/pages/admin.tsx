import { useEffect, useState, useMemo, type FormEvent } from "react";
import {
  ArrowLeft,
  Bot,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Download,
  Headphones,
  LockKeyhole,
  LogOut,
  MessageSquare,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  User,
  XCircle,
} from "lucide-react";
import "./admin.css";
import {
  getAgentBehaviorSettings,
  loginAdmin,
  logoutAdmin,
  updateAgentBehaviorSettings,
  getRecordedChats,
  clearRecordedChats,
} from "@workspace/api-client-react";
import {
  testApiKeyConnection,
  detectPersonaArchetype,
  defaultEmpathyStages,
  empathyStageMeta,
  getEmpathyStageIndex,
} from "../lib/coach-agent";

export const PERSONA_PRESETS = [
  {
    key: "penny_didi",
    label: "👩 Older Sister (Penny Didi)",
    persona: "Penny Didi, an encouraging, street-smart Older Sibling who follows the framework: Reassure first → understand the situation → make a realistic plan → let the student decide.",
    tone: "Caring older sister (didi), warm, plain-spoken, reassuring, and non-judgmental.",
    empathy: 7,
    goalOrientation: 6,
    goal: "Help students build healthy financial habits and identify their next small money step.",
  },
  {
    key: "rude_aunty",
    label: "👵 Desi Rude Aunty",
    persona: "Act like a strict, judgmental Desi Rude Aunty who uses Sharma ji ka beta for positive references (saving money, investing, cooking at home, budgeting) and Gupta ji ka beta for negative references (wasting money, outside food, impulse shopping, being broke), scolding the student while giving practical budget wisdom.",
    tone: "Rude, scolding, sharp, dramatic, nosy, yet grudgingly gives practical budget wisdom.",
    empathy: 2,
    goalOrientation: 9,
    goal: "Force the student to stop squandering money, cook at home, and save every single rupee.",
  },
];

import {
  getRecordedChatSessions,
  clearAllRecordedChats,
  deleteRecordedChatSession,
  exportChatsAsJSON,
  exportChatsAsCSV,
  isSyntheticTurn,
  type RecordedChatSession,
  type RecordedChatTurn,
} from "../lib/chat-recorder";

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

function normalizeEmpathyStages(raw: unknown): string[] {
  if (Array.isArray(raw) && raw.length === 5 && raw.every((s) => typeof s === "string")) {
    const firstStr = (raw[0] as string).toLowerCase();
    // If stored data contains the old pillar/spender titles, upgrade to defaultEmpathyStages
    if (
      firstStr.includes("unaware") ||
      firstStr.includes("spender") ||
      firstStr.includes("lifestyle") ||
      firstStr.includes("wealth builder") ||
      firstStr.includes("spending patterns")
    ) {
      return defaultEmpathyStages;
    }
    return raw as string[];
  }
  return defaultEmpathyStages;
}

function formatChatTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return isoString;
  }
}

const defaultSettings: Settings = {
  persona: "Penny Didi, an encouraging, street-smart Older Sibling who follows the framework: Reassure first → understand the situation → make a realistic plan → let the student decide.",
  tone: "Caring older sister (didi), warm, plain-spoken, reassuring, and non-judgmental.",
  scopeCoverage: "Student personal finance, budgeting, saving, college expense management, debt basics, and investing concepts.",
  scopeNotCover: "Non-financial questions, medical or legal advice, speculative gambling, or personal loan guarantees.",
  scopeDo: "Provide clear and direct answers, perform exact budget calculations when numbers are provided, and adhere strictly to the selected persona and effort level.",
  handover: "Handover only after the 2nd request of asking for a human agent or switching to a human. On the 1st request, acknowledge and invite them to let the AI coach assist them first, explaining that asking a second time will connect them. On the 2nd request, agree and execute the handover by saying \"I'll handover\" or \"I'll connect you to our human agent\".",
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
  const [activeTab, setActiveTab] = useState<"settings" | "chats">("settings");
  const [settings, setSettings] = useState<Settings | null>(null);
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Recorded chats state
  const [sessions, setSessions] = useState<RecordedChatSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStage, setFilterStage] = useState<number | "all">("all");
  const [filterProvider, setFilterProvider] = useState<string>("all");
  const [copiedSessionId, setCopiedSessionId] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);

  const loadSessions = async () => {
    let localSessions = getRecordedChatSessions().filter((s) => !isSyntheticTurn({ sessionId: s.sessionId }));
    try {
      const serverRes = await getRecordedChats();
      if (serverRes?.records && serverRes.records.length > 0) {
        const cleanServerRecords = serverRes.records.filter((r) => !isSyntheticTurn(r));
        const existingTurnIds = new Set(localSessions.flatMap((s) => s.turns.map((t) => t.id)));
        const missingTurns = cleanServerRecords.filter((c) => !existingTurnIds.has(c.id));
        if (missingTurns.length > 0) {
          const allTurns = [...localSessions.flatMap((s) => s.turns), ...missingTurns].filter((t) => !isSyntheticTurn(t));
          const sessionMap = new Map<string, RecordedChatTurn[]>();
          for (const turn of allTurns) {
            const list = sessionMap.get(turn.sessionId) || [];
            list.push(turn as RecordedChatTurn);
            sessionMap.set(turn.sessionId, list);
          }
          const mergedSessions: RecordedChatSession[] = [];
          for (const [sessId, sessTurns] of sessionMap.entries()) {
            sessTurns.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
            mergedSessions.push({
              sessionId: sessId,
              startedAt: sessTurns[0].createdAt,
              lastMessageAt: sessTurns[sessTurns.length - 1].createdAt,
              turns: sessTurns,
              primaryEmpathyStage: sessTurns[sessTurns.length - 1].empathyStage,
              provider: sessTurns[sessTurns.length - 1].provider,
              firstQuestion: sessTurns[0].studentMessage,
            });
          }
          mergedSessions.sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
          localSessions = mergedSessions;
        }
      }
    } catch {
      // Offline / standalone client mode
    }

    setSessions(localSessions);
    setSelectedSessionId((prev) => {
      if (prev && localSessions.some((s) => s.sessionId === prev)) return prev;
      return localSessions[0]?.sessionId ?? null;
    });
  };

  useEffect(() => {
    document.title = "Pennywise · Agent admin";
    let active = true;

    loadSessions();

    const handleRecordedTurn = () => {
      loadSessions();
    };
    window.addEventListener("pennywise:chat-recorded", handleRecordedTurn);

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
      window.removeEventListener("pennywise:chat-recorded", handleRecordedTurn);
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
      loadSessions();
    } catch (reason) {
      setError(
        statusCode(reason) === 401
          ? "That password did not match. (Default: admin)"
          : messageFromError(reason, "Sign-in failed. Please try again with 'admin'."),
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

  function applyPersonaPreset(presetKey: string) {
    if (!settings) return;
    const preset = PERSONA_PRESETS.find((p) => p.key === presetKey);
    if (!preset) return;
    setSettings({
      ...settings,
      persona: preset.persona,
      tone: preset.tone,
      empathy: preset.empathy,
      goalOrientation: preset.goalOrientation,
      goal: preset.goal,
    });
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
        scopeCoverage: settings.scopeCoverage ?? defaultSettings.scopeCoverage,
        scopeNotCover: settings.scopeNotCover ?? defaultSettings.scopeNotCover,
        scopeDo: settings.scopeDo ?? defaultSettings.scopeDo,
        handover: settings.handover ?? defaultSettings.handover,
        empathy: settings.empathy ?? defaultSettings.empathy,
        empathyStages: normalizeEmpathyStages(settings.empathyStages),
        goalOrientation: settings.goalOrientation ?? defaultSettings.goalOrientation,
        goal: settings.goal ?? defaultSettings.goal,
      };

      let activeSettings = null;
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
        activeSettings = fullSaved;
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
        activeSettings = localSaved;
      }

      if (activeSettings) {
        window.dispatchEvent(new CustomEvent('pennywise:settings-updated', { detail: activeSettings }));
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

  function downloadFile(content: string, filename: string, type: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleExportJSON() {
    const json = exportChatsAsJSON();
    const dateStr = new Date().toISOString().slice(0, 10);
    downloadFile(json, `pennywise-chat-transcripts-${dateStr}.json`, "application/json");
  }

  function handleExportCSV() {
    const csv = exportChatsAsCSV();
    const dateStr = new Date().toISOString().slice(0, 10);
    downloadFile(csv, `pennywise-chat-transcripts-${dateStr}.csv`, "text/csv;charset=utf-8;");
  }

  async function handleClearChats() {
    if (!window.confirm("Are you sure you want to permanently clear all recorded chat transcripts? This action cannot be undone.")) {
      return;
    }
    setClearing(true);
    try {
      clearAllRecordedChats();
      try {
        await clearRecordedChats();
      } catch {}
      setSessions([]);
      setSelectedSessionId(null);
      setNotice("All recorded chat logs have been cleared.");
    } catch {
      setError("Failed to clear chat logs. Please try again.");
    } finally {
      setClearing(false);
    }
  }

  function handleCopyTranscript(session: RecordedChatSession) {
    const text = session.turns
      .map(
        (t, idx) =>
          `[Turn ${idx + 1}] ${new Date(t.createdAt).toLocaleString()}\nStudent: ${t.studentMessage}\nPenny (Stage ${t.empathyStage} · Level ${t.empathyLevel} · ${t.provider}): ${t.coachReply}\n`
      )
      .join("\n---\n\n");
    navigator.clipboard.writeText(text);
    setCopiedSessionId(session.sessionId);
    setTimeout(() => setCopiedSessionId(null), 2200);
  }

  async function handleDeleteSession(session: RecordedChatSession) {
    const preview = session.firstQuestion
      ? `"${session.firstQuestion.slice(0, 36)}..."`
      : `Session ${session.sessionId.slice(-6)}`;
    const confirmed = window.confirm(
      `Delete conversation ${preview} (${session.turns.length} turns)? This action cannot be undone.`
    );
    if (!confirmed) return;

    try {
      deleteRecordedChatSession(session.sessionId);
      try {
        await fetch(`/api/admin/chats/${encodeURIComponent(session.sessionId)}`, {
          method: "DELETE",
          credentials: "include",
        });
      } catch {}

      setSessions((prev) => prev.filter((s) => s.sessionId !== session.sessionId));
      setSelectedSessionId((prev) => (prev === session.sessionId ? null : prev));
      setNotice("Conversation deleted successfully.");
      setTimeout(() => setNotice(""), 3000);
    } catch {
      setError("Failed to delete conversation.");
    }
  }

  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => {
      if (filterStage !== "all" && session.primaryEmpathyStage !== filterStage) {
        return false;
      }
      if (filterProvider !== "all" && session.provider !== filterProvider) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesQuery =
          session.firstQuestion.toLowerCase().includes(q) ||
          session.turns.some(
            (t) =>
              t.studentMessage.toLowerCase().includes(q) ||
              t.coachReply.toLowerCase().includes(q) ||
              (t.goal && t.goal.toLowerCase().includes(q))
          );
        if (!matchesQuery) return false;
      }
      return true;
    });
  }, [sessions, filterStage, filterProvider, searchQuery]);

  const activeSelectedSession = useMemo(() => {
    if (!selectedSessionId) {
      return filteredSessions[0] ?? null;
    }
    return filteredSessions.find((s) => s.sessionId === selectedSessionId) ?? filteredSessions[0] ?? null;
  }, [filteredSessions, selectedSessionId]);

  const totalTurnsCount = useMemo(() => {
    return sessions.reduce((acc, s) => acc + s.turns.length, 0);
  }, [sessions]);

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

      <div className={`admin-content ${activeTab === "chats" ? "admin-content-wide" : ""}`}>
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
            <p className="admin-intro">Enter the admin password to adjust Penny’s behavior and view transcripts.</p>
            <div style={{ marginTop: "-8px", marginBottom: "16px", fontSize: "14px", color: "var(--color-muted-foreground, #a1a1aa)" }}>
              🔑 Default password: <strong style={{ color: "var(--color-primary, #F89925)" }}>admin</strong>
            </div>
            <form className="admin-login-form" onSubmit={handleLogin}>
              <label htmlFor="admin-password">Admin password</label>
              <input
                autoComplete="current-password"
                id="admin-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="admin"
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
                <p className="admin-eyebrow">ADMIN DASHBOARD</p>
                <h1>{activeTab === "settings" ? "Shape Penny’s voice." : "Recorded student chats."}</h1>
                <p className="admin-intro">
                  {activeTab === "settings"
                    ? "Choose how Penny speaks and how strongly it guides students toward a next step."
                    : "Review transcripts of student questions, Penny’s answers, empathy stages, and guidance history."}
                </p>
              </div>
              <button className="admin-logout-button" onClick={handleLogout} type="button">
                <LogOut size={16} aria-hidden="true" />
                Sign out
              </button>
            </div>

            {/* Admin Tabs */}
            <nav className="admin-tabs-nav" aria-label="Admin Navigation Tabs">
              <button
                type="button"
                className={`admin-tab-button ${activeTab === "settings" ? "admin-tab-button-active" : ""}`}
                onClick={() => setActiveTab("settings")}
              >
                <SlidersHorizontal size={16} />
                <span>Agent settings</span>
              </button>
              <button
                type="button"
                className={`admin-tab-button ${activeTab === "chats" ? "admin-tab-button-active" : ""}`}
                onClick={() => {
                  setActiveTab("chats");
                  loadSessions();
                }}
              >
                <MessageSquare size={16} />
                <span>Recorded chats</span>
                <span className="admin-tab-badge">{totalTurnsCount}</span>
              </button>
            </nav>

            {activeTab === "settings" && (
              <form className="admin-settings-form" onSubmit={handleSave}>
                <section className="admin-framework-card">
                  <div className="admin-framework-header">
                    <span className="admin-framework-badge">Core Behavioral Framework</span>
                    <h2>Reassure first → Understand situation → Realistic plan → Student decides</h2>
                    <p>
                      Penny structures every conversation using this 4-step framework to reduce financial stress and preserve student agency.
                    </p>
                  </div>
                  <div className="admin-framework-steps">
                    <div className="admin-framework-step">
                      <span className="admin-framework-num">1</span>
                      <div>
                        <h4>Reassure first</h4>
                        <p>Open with emotional safety and validation to calm money anxiety.</p>
                      </div>
                    </div>
                    <div className="admin-framework-step">
                      <span className="admin-framework-num">2</span>
                      <div>
                        <h4>Understand the situation</h4>
                        <p>Reflect the student's context and explain the core concept in plain language.</p>
                      </div>
                    </div>
                    <div className="admin-framework-step">
                      <span className="admin-framework-num">3</span>
                      <div>
                        <h4>Make a realistic plan</h4>
                        <p>Offer a manageable, low-friction micro-step tailored to a student budget.</p>
                      </div>
                    </div>
                    <div className="admin-framework-step">
                      <span className="admin-framework-num">4</span>
                      <div>
                        <h4>Let the student decide</h4>
                        <p>Conclude with choices and agency—never pressure, command, or dictate.</p>
                      </div>
                    </div>
                  </div>

                  <div className="admin-framework-example">
                    <div className="admin-framework-example-badge">Gold Standard Reference Dialogue · Older Sibling</div>
                    <div className="admin-framework-chat-dialogue">
                      <div className="admin-framework-chat-msg student">
                        <span className="admin-framework-speaker">Student</span>
                        <p>“I got ₹5,000 this month and I've already spent ₹3,800. I still have two weeks left.”</p>
                      </div>
                      <div className="admin-framework-chat-msg penny">
                        <span className="admin-framework-speaker">AI · Older Sibling</span>
                        <p>“Okay, don't panic. You've got ₹1,200 left for two weeks — around ₹85 a day. Do you have any fixed expenses coming up? Let's account for those first and make a plan.”</p>
                      </div>
                      <div className="admin-framework-chat-msg student">
                        <span className="admin-framework-speaker">Student</span>
                        <p>“I have a metro recharge and a friend's birthday next week.”</p>
                      </div>
                      <div className="admin-framework-chat-msg penny">
                        <span className="admin-framework-speaker">AI · Older Sibling</span>
                        <p>“Got it. Let's set aside money for those first, then see what's left for food and other expenses. Want me to help you break it down?”</p>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="admin-section">
                  <div className="admin-section-heading">
                    <span className="admin-section-icon"><ShieldCheck size={19} /></span>
                    <div>
                      <h2>Persona</h2>
                      <p>Who Penny is when helping a student with money questions.</p>
                    </div>
                  </div>

                  <div className="admin-persona-presets">
                    <span className="admin-presets-label">Quick Persona Presets (1-Click Test):</span>
                    <div className="admin-presets-chips">
                      {PERSONA_PRESETS.map((preset) => {
                        const currentArchetype = detectPersonaArchetype(settings.persona, settings.tone);
                        const isSelected = currentArchetype === preset.key;
                        return (
                          <button
                            key={preset.key}
                            type="button"
                            className={`admin-preset-btn ${isSelected ? "admin-preset-btn-active" : ""}`}
                            onClick={() => applyPersonaPreset(preset.key)}
                            title={`Switch persona to ${preset.label}`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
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

                <section className="admin-section">
                  <div className="admin-section-heading">
                    <span className="admin-section-icon"><Compass size={19} /></span>
                    <div>
                      <h2>Scope</h2>
                      <p>Define what topics and boundaries the conversational agent handles.</p>
                    </div>
                  </div>

                  <div className="admin-scope-field">
                    <label htmlFor="agent-scope-coverage">
                      1. What should it cover
                    </label>
                    <textarea
                      id="agent-scope-coverage"
                      maxLength={1000}
                      rows={2}
                      value={settings.scopeCoverage ?? ""}
                      onChange={(event) => setSettings({ ...settings, scopeCoverage: event.target.value })}
                      placeholder="e.g., Student budgeting, savings plans, pocket money management, college expense tracking, and basic investing concepts..."
                    />
                    <span className="admin-character-count">{(settings.scopeCoverage ?? "").length}/1000</span>
                  </div>

                  <div className="admin-scope-field">
                    <label htmlFor="agent-scope-not-cover">
                      2. What it should not
                    </label>
                    <textarea
                      id="agent-scope-not-cover"
                      maxLength={1000}
                      rows={2}
                      value={settings.scopeNotCover ?? ""}
                      onChange={(event) => setSettings({ ...settings, scopeNotCover: event.target.value })}
                      placeholder="e.g., Non-financial questions, medical or legal advice, speculative crypto gambling, or personal loan guarantees..."
                    />
                    <span className="admin-character-count">{(settings.scopeNotCover ?? "").length}/1000</span>
                  </div>

                  <div className="admin-scope-field">
                    <label htmlFor="agent-scope-do">
                      3. What it should do
                    </label>
                    <textarea
                      id="agent-scope-do"
                      maxLength={1000}
                      rows={2}
                      value={settings.scopeDo ?? ""}
                      onChange={(event) => setSettings({ ...settings, scopeDo: event.target.value })}
                      placeholder="e.g., Give clear, direct answers, perform exact budget calculations when numbers are provided, offer realistic next steps, and follow the selected persona..."
                    />
                    <span className="admin-character-count">{(settings.scopeDo ?? "").length}/1000</span>
                  </div>
                </section>

                <section className="admin-section">
                  <div className="admin-section-heading">
                    <span className="admin-section-icon"><Headphones size={19} /></span>
                    <div>
                      <h2>Handover</h2>
                      <p>Set the rule for when and how the agent should hand over to a human assistant.</p>
                    </div>
                  </div>

                  <label htmlFor="agent-handover">
                    Handover rule &amp; timing
                  </label>
                  <p className="admin-field-helper">
                    Configure when the agent hands over. The agent recognizes when the user is asking to switch to a human (across any phrasing) and agrees only on the 2nd request (or configured threshold), executing the handover by saying &quot;I&apos;ll handover&quot; or &quot;I&apos;ll connect you to our human agent&quot;.
                  </p>
                  <textarea
                    id="agent-handover"
                    maxLength={1000}
                    rows={2}
                    value={settings.handover ?? ""}
                    onChange={(event) => setSettings({ ...settings, handover: event.target.value })}
                    placeholder="e.g., Handover only on the 2nd request of asking to switch to a human agent..."
                  />
                  <span className="admin-character-count">{(settings.handover ?? "").length}/1000</span>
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
                        <h3>The Five Empathy Stages</h3>
                        <p>
                          Configure the behavioral guidelines for each of the Five Empathy Stages. The agent dynamically executes the active stage based on the 0–10 Empathy slider.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="admin-secondary-button admin-reset-stages-button"
                        onClick={handleResetEmpathyStages}
                        title="Reset stage guidelines to default wording"
                      >
                        <RotateCcw size={13} aria-hidden="true" />
                        Reset to default stages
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
                                <span className="admin-stage-active-badge">Active stage</span>
                              )}
                            </div>
                            <p className="admin-stage-hint">{meta.hint}</p>
                            <div className="admin-stage-input-row">
                              <label htmlFor={`agent-empathy-stage-${index}`} className="admin-visually-hidden">
                                Stage {meta.stage} guideline
                              </label>
                              <textarea
                                id={`agent-empathy-stage-${index}`}
                                maxLength={500}
                                rows={2}
                                value={stageText}
                                onChange={(event) => updateEmpathyStage(index, event.target.value)}
                                placeholder={`Enter behavioral guideline for Stage ${meta.stage}: ${meta.title}...`}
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
                          border: '1px solid rgba(255, 255, 255, 0.12)',
                          background: '#0d0d10',
                          fontSize: '13px',
                          color: '#ffffff',
                        }}
                      >
                        <option value="gemini" style={{ background: '#141419', color: '#ffffff' }}>Google Gemini 2.0 Flash (Recommended · Free from Google AI Studio)</option>
                        <option value="openai" style={{ background: '#141419', color: '#ffffff' }}>OpenAI (GPT-4o-mini)</option>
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
                            border: '1px solid rgba(255, 255, 255, 0.12)',
                            background: '#0d0d10',
                            fontSize: '13px',
                            color: '#ffffff',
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
                            borderRadius: '999px',
                            fontSize: '13px',
                            fontWeight: 650,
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
                            background: testResult.success ? 'rgba(34, 197, 94, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                            border: `1px solid ${testResult.success ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                            color: testResult.success ? '#4ade80' : '#f87171',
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
            )}

            {activeTab === "chats" && (
              <section className="admin-recorded-chats-view">
                {/* 4 Stats Cards */}
                <div className="admin-chats-stats-grid">
                  <div className="admin-stat-card">
                    <span className="admin-stat-label">Total Conversations</span>
                    <strong className="admin-stat-value">{sessions.length}</strong>
                    <span className="admin-stat-sub">Unique chat sessions</span>
                  </div>
                  <div className="admin-stat-card">
                    <span className="admin-stat-label">Recorded Questions</span>
                    <strong className="admin-stat-value">{totalTurnsCount}</strong>
                    <span className="admin-stat-sub">Student turns logged</span>
                  </div>
                  <div className="admin-stat-card">
                    <span className="admin-stat-label">Active Empathy Stage</span>
                    <strong className="admin-stat-value">Stage {getEmpathyStageIndex(settings.empathy) + 1}</strong>
                    <span className="admin-stat-sub">
                      {empathyStageMeta[getEmpathyStageIndex(settings.empathy)].title} ({settings.empathy}/10)
                    </span>
                  </div>
                  <div className="admin-stat-card">
                    <span className="admin-stat-label">AI Engine</span>
                    <strong className="admin-stat-value">
                      {settings.apiKey ? (settings.apiProvider === "openai" ? "OpenAI" : "Gemini 2.0") : "Built-in"}
                    </strong>
                    <span className="admin-stat-sub">
                      {settings.apiKey ? "Cloud API enabled" : "Multi-stage engine"}
                    </span>
                  </div>
                </div>

                {/* Toolbar */}
                <div className="admin-chats-toolbar">
                  <div className="admin-chats-filters">
                    <div className="admin-search-box">
                      <Search size={15} aria-hidden="true" />
                      <input
                        type="search"
                        placeholder="Search questions or replies…"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>

                    <select
                      aria-label="Filter by Empathy Stage"
                      className="admin-chats-select"
                      value={filterStage}
                      onChange={(e) => setFilterStage(e.target.value === "all" ? "all" : Number(e.target.value))}
                    >
                      <option value="all">All empathy stages</option>
                      <option value={1}>Stage 1: Objective Clarity</option>
                      <option value={2}>Stage 2: Polite Acknowledgment</option>
                      <option value={3}>Stage 3: Emotional Validation</option>
                      <option value={4}>Stage 4: Warm Reassurance</option>
                      <option value={5}>Stage 5: Deep Compassion & Empowerment</option>
                    </select>

                    <select
                      aria-label="Filter by AI Provider"
                      className="admin-chats-select"
                      value={filterProvider}
                      onChange={(e) => setFilterProvider(e.target.value)}
                    >
                      <option value="all">All providers</option>
                      <option value="gemini">Gemini</option>
                      <option value="openai">OpenAI</option>
                      <option value="built-in">Built-in</option>
                    </select>
                  </div>

                  <div className="admin-chats-actions">
                    <button
                      type="button"
                      onClick={handleExportJSON}
                      className="admin-secondary-button admin-action-btn"
                      disabled={sessions.length === 0}
                      title="Download chat transcripts as JSON"
                    >
                      <Download size={14} aria-hidden="true" />
                      Export JSON
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCSV}
                      className="admin-secondary-button admin-action-btn"
                      disabled={sessions.length === 0}
                      title="Download chat transcripts as CSV spreadsheet"
                    >
                      <Download size={14} aria-hidden="true" />
                      Export CSV
                    </button>
                    <button
                      type="button"
                      onClick={handleClearChats}
                      className="admin-secondary-button admin-danger-btn"
                      disabled={clearing || sessions.length === 0}
                      title="Permanently erase recorded logs"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      Clear logs
                    </button>
                  </div>
                </div>

                {/* Session list & viewer */}
                {sessions.length === 0 ? (
                  <div className="admin-empty-chats-card">
                    <div className="admin-state-icon">
                      <MessageSquare size={24} />
                    </div>
                    <h2>No student chats recorded yet</h2>
                    <p>
                      Whenever students ask Penny questions on the guide, their questions, Penny’s answers,
                      empathy levels, and guidance context are automatically recorded here in real-time.
                    </p>
                    <a href="/" className="admin-primary-button" style={{ display: "inline-flex", margin: "16px auto 0" }}>
                      Go to Guide & Chat with Penny
                    </a>
                  </div>
                ) : filteredSessions.length === 0 ? (
                  <div className="admin-empty-chats-card">
                    <div className="admin-state-icon">
                      <Search size={24} />
                    </div>
                    <h2>No conversations match filters</h2>
                    <p>Try searching for a different keyword or resetting the stage/provider filters.</p>
                    <button
                      type="button"
                      className="admin-secondary-button"
                      style={{ marginTop: "14px" }}
                      onClick={() => {
                        setSearchQuery("");
                        setFilterStage("all");
                        setFilterProvider("all");
                      }}
                    >
                      Reset filters
                    </button>
                  </div>
                ) : (
                  <div className="admin-chats-split">
                    {/* Left Column: Sessions List */}
                    <div className="admin-sessions-sidebar">
                      <div className="admin-sessions-sidebar-header">
                        <span>Conversations ({filteredSessions.length})</span>
                      </div>
                      <div className="admin-sessions-list">
                        {filteredSessions.map((session) => {
                          const isSelected = activeSelectedSession?.sessionId === session.sessionId;
                          return (
                            <button
                              key={session.sessionId}
                              type="button"
                              className={`admin-session-item ${isSelected ? "admin-session-item-selected" : ""}`}
                              onClick={() => setSelectedSessionId(session.sessionId)}
                            >
                              <div className="admin-session-item-top">
                                <span className="admin-session-time">
                                  {formatChatTime(session.lastMessageAt)}
                                </span>
                                <span className="admin-session-stage-badge">
                                  Stage {session.primaryEmpathyStage}
                                </span>
                              </div>
                              <p className="admin-session-item-preview">
                                {session.firstQuestion}
                              </p>
                              <div className="admin-session-item-meta">
                                <span className="admin-meta-turns">
                                  {session.turns.length} {session.turns.length === 1 ? "question" : "questions"}
                                </span>
                                <span className="admin-meta-provider">
                                  {session.provider}
                                </span>
                                <button
                                  type="button"
                                  className="admin-session-delete-icon-btn"
                                  title="Delete this conversation"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void handleDeleteSession(session);
                                  }}
                                >
                                  <Trash2 size={12} aria-hidden="true" />
                                </button>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Right Column: Full Transcript */}
                    {activeSelectedSession && (
                      <div className="admin-transcript-panel">
                        <div className="admin-transcript-header">
                          <div>
                            <h3>Conversation Transcript</h3>
                            <p className="admin-transcript-meta-text">
                              Session <code>{activeSelectedSession.sessionId.slice(-10)}</code> · {activeSelectedSession.turns.length} {activeSelectedSession.turns.length === 1 ? "turn" : "turns"} · Started {formatChatTime(activeSelectedSession.startedAt)}
                            </p>
                          </div>
                          <div className="admin-transcript-actions">
                            <button
                              type="button"
                              className="admin-secondary-button admin-copy-btn"
                              onClick={() => handleCopyTranscript(activeSelectedSession)}
                            >
                              {copiedSessionId === activeSelectedSession.sessionId ? (
                                <>
                                  <Check size={14} aria-hidden="true" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy size={14} aria-hidden="true" />
                                  Copy transcript
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              className="admin-secondary-button admin-danger-btn admin-delete-session-btn"
                              onClick={() => void handleDeleteSession(activeSelectedSession)}
                              title="Delete this conversation"
                            >
                              <Trash2 size={14} aria-hidden="true" />
                              Delete conversation
                            </button>
                          </div>
                        </div>

                        <div className="admin-transcript-turns">
                          {activeSelectedSession.turns.map((turn, idx) => (
                            <div key={turn.id || idx} className="admin-turn-block">
                              <div className="admin-turn-header">
                                <span className="admin-turn-number">Turn {idx + 1}</span>
                                <span className="admin-turn-timestamp">{formatChatTime(turn.createdAt)}</span>
                              </div>

                              {/* Student Message */}
                              <div className="admin-turn-bubble admin-turn-student">
                                <div className="admin-bubble-sender">
                                  <User size={13} aria-hidden="true" />
                                  <span>Student</span>
                                </div>
                                <p className="admin-bubble-text">{turn.studentMessage}</p>
                              </div>

                              {/* Penny Message */}
                              <div className="admin-turn-bubble admin-turn-coach">
                                <div className="admin-bubble-sender">
                                  <Bot size={13} aria-hidden="true" />
                                  <span>Penny Didi</span>
                                  <span className="admin-badge-pill admin-badge-stage">
                                    Stage {turn.empathyStage} · Level {turn.empathyLevel}
                                  </span>
                                  <span className="admin-badge-pill admin-badge-provider">
                                    {turn.provider}
                                  </span>
                                </div>
                                <div className="admin-bubble-text" style={{ whiteSpace: "pre-wrap" }}>
                                  {turn.coachReply}
                                </div>
                                {turn.goal && (
                                  <div className="admin-bubble-footer">
                                    <span className="admin-goal-note">Guidance goal: {turn.goal}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
