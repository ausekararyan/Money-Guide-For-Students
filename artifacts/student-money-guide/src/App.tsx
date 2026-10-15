import { useState, useEffect, useRef, useMemo, Fragment, type FormEvent, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import AdminPage from '@/pages/admin';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Check, ChevronDown, Coins, Compass, GraduationCap, Heart, Leaf, Menu, MessageCircle, RotateCcw, Send, ShieldCheck, SlidersHorizontal, Sparkles, Wallet, X } from 'lucide-react';
import { askMoneyCoach } from '@workspace/api-client-react';
import {
  generateCoachResponseAsync,
  getEmpathyStageIndex,
  empathyStageMeta,
  getLastApiNotice,
  detectPersonaArchetype,
  sanitizeCoachReply,
  type AgentBehaviorSettings,
} from './lib/coach-agent';
import {
  getCurrentSessionId,
  startNewChatSession,
  getSavedActiveMessages,
  saveActiveMessages,
  recordChatTurn,
} from './lib/chat-recorder';

const queryClient = new QueryClient();

export interface PersonaProfile {
  archetype: string;
  name: string;
  avatarText: string;
  launcherText: string;
  statusRole: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
}

export const CHAT_PERSONAS = [
  {
    key: 'penny_didi' as const,
    label: '👩 Penny Didi',
    name: 'Penny Didi',
    persona: "Penny Didi, an encouraging, street-smart Older Sibling who follows the framework: Reassure first → understand the situation → make a realistic plan → let the student decide.",
    tone: "Caring older sister (didi), warm, plain-spoken, reassuring, and non-judgmental.",
    defaultEmpathy: 7,
  },
  {
    key: 'rude_aunty' as const,
    label: '👵 Desi Rude Aunty',
    name: 'Desi Rude Aunty',
    persona: "Act like a strict, judgmental Desi Rude Aunty who is brutally blunt, sarcastic, and dramatic. She compares the student to Sharma ji's son for good habits and Gupta ji's son for bad habits, scolds reckless spending and lack of savings, and demands accountability.",
    tone: "Rude, scolding, sharp, dramatic, nosy, yet grudgingly gives practical budget wisdom.",
    defaultEmpathy: 2,
  },
];

export function getPersonaProfile(persona?: string, tone?: string): PersonaProfile {
  const archetype = detectPersonaArchetype(persona, tone);
  if (archetype === 'rude_aunty') {
    return {
      archetype: 'rude_aunty',
      name: 'Desi Rude Aunty',
      avatarText: 'RA',
      launcherText: 'Chat with Aunty',
      statusRole: 'Strict Aunty',
      welcomeTitle: 'Hai Ram! What nonsense did you spend money on now? 🤨',
      welcomeSubtitle: 'What type of conversation are you interested to have? Pick your level below—or tell me how much you wasted!',
    };
  }
  return {
    archetype: 'penny_didi',
    name: 'Penny Didi',
    avatarText: 'PD',
    launcherText: 'Ask Penny Didi',
    statusRole: 'Older Sister & Coach',
    welcomeTitle: 'Hey! I’m Penny Didi 👋',
    welcomeSubtitle: 'Your street-smart older sister for all money questions. No stress, no panic, no judgment. What type of conversation are you interested to have today?',
  };
}

export type Message = { role: 'student' | 'coach'; text: string; options?: string[] };

export function getIntroMessageForProfile(profile: PersonaProfile): Message {
  if (profile.archetype === 'rude_aunty') {
    return {
      role: 'coach',
      text: 'Hai Ram! Sharam aati hai ya wo bhi bech khaa gaye?! I am your Desi Rude Aunty. Kis fuzool-kharchi pe aag lagayi is baar? 🤨 Jaldi sach sach hisaab batao!',
      options: ['Plan a budget', 'Save for a goal', 'Where does my money go?', 'Start investing'],
    };
  }
  return {
    role: 'coach',
    text: "Hey! I’m Penny, your money buddy for student life. 😊 I can help you plan a budget, save for something fun, or figure out where your money keeps disappearing. What’s on your mind?",
    options: ['Plan a budget', 'Save for a goal', 'Where does my money go?', 'Start investing'],
  };
}

export const INACTIVITY_CHECKIN_PHRASES: Record<string, string[]> = {
  rude_aunty: [
    "Kaha bhag gaye? Hisaab sun ke chakkar aa gaya kya? 🤨",
    "Darr gaye kya? Sharma ji ka beta toh ek second mein hisaab bata deta hai!",
    "Arey kaha gayab ho gaye? Mummy ko phone lagaau kya abhi?",
    "Sun rahe ho ya behosh ho gaye? Gupta ji ke bete ki tarah chup kyu baith gaye?",
    "Kaha chale gaye? Naya fuzool kharcha soch rahe ho kya?",
    "Bolti band ho gayi kya? Jawab do, main yahi khadi hu!",
    "Akal bech aaye ho kya bazaar mein?! Idhar aao aur hisaab batao!",
    "Kaha so gaye? Itni der mein Sharma ji ke bete ne do FD kar li!",
  ],
  penny_didi: [
    "Kaha reh gaye? Sab theek hai na? 😊",
    "Kaha gaye? Koi confusion hai toh batao, saath mein figure out karte hain!",
    "Still with me? Take your time, main yahi hu.",
    "Kaha chale gaye? Coffee break le rahe ho kya? 😄",
    "Sab theek? No pressure at all, jab ready ho tab reply karo!",
    "Thinking something over? Main sun rahi hu, take your time.",
    "Kaha gayab ho gaye? Don't worry, koi tricky math nahi karenge!",
    "Hey, still there? Let me know whenever you're ready to continue!",
  ],
  default: [
    "Still there? Take your time, I'm right here!",
    "Checking in—let me know whenever you're ready to continue.",
    "Are you still there? No rush at all, take your time!",
    "Still with me? Whenever you're ready, we can continue.",
  ],
};

export function isCheckInMessage(text: string): boolean {
  if (!text) return false;
  const lower = text.toLowerCase();
  if (
    lower.includes('are you still there') ||
    lower.includes('are you there') ||
    lower.includes('still there') ||
    lower.includes('still with me') ||
    lower.includes('kaha bhag gaye') ||
    lower.includes('darr gaye kya') ||
    lower.includes('daar gaye kya') ||
    lower.includes('kaha reh gaye') ||
    lower.includes('kaha gaye') ||
    lower.includes('kaha gayab ho gaye') ||
    lower.includes('kaha chale gaye') ||
    lower.includes('sun rahe ho') ||
    lower.includes('bolti band') ||
    lower.includes('checking in')
  ) {
    return true;
  }
  for (const list of Object.values(INACTIVITY_CHECKIN_PHRASES)) {
    if (list.some((p) => p.toLowerCase() === lower)) return true;
  }
  return false;
}

export function extractOptions(text: string): { cleanText: string; options: string[] } {
  if (!text) return { cleanText: '', options: [] };
  const trailingOptionsMatch = text.match(/(?:(?:\r?\n|\s)*(?:\[([^\]]+)\]))+$/);
  if (!trailingOptionsMatch) {
    return { cleanText: text.trim(), options: [] };
  }
  const matchStr = trailingOptionsMatch[0];
  const options: string[] = [];
  const itemRegex = /\[([^\]]+)\]/g;
  let m;
  while ((m = itemRegex.exec(matchStr)) !== null) {
    const val = m[1].trim();
    if (val) options.push(val);
  }
  const cleanText = text.slice(0, trailingOptionsMatch.index).trim();
  return { cleanText, options };
}

export function cleanSentenceOrBubble(s: string): string {
  if (!s) return '';
  let cleaned = s.trim();

  // Strip "Listen carefully to Aunty:" / "Listen to Aunty:" prefixes and headers anywhere
  cleaned = cleaned.replace(/^[ \t]*listen\s*(carefully)?\s*to\s*aunty('s\s*budget\s*rules)?:?\s*!*[\r\n]*/gmi, '').trim();
  cleaned = cleaned.replace(/^listen\s*(carefully)?\s*to\s*aunty('s\s*budget\s*rules)?:?\s*!*/gmi, '').trim();
  cleaned = cleaned.replace(/\blisten\s*(carefully)?\s*to\s*aunty('s\s*budget\s*rules)?:?\s*!*/gmi, '').trim();

  // Strip leading punctuation: bullets (•, ·, ◦, ▪, ‣), asterisks, dashes, commas, dots, semicolons, colons
  // Examples to clean:
  // "• Subtract" -> "Subtract"
  // ", ₹20,000" -> "₹20,000"
  // ". Subtract" -> "Subtract"
  // "- Step 1" -> "Step 1"
  // ", ) ₹5,000" -> "₹5,000"
  cleaned = cleaned.replace(/^[\s,.;:•·◦▪‣\-*+~>#|/]+/, '').trim();
  cleaned = cleaned.replace(/^[)\]}>]+/, '').trim();
  cleaned = cleaned.replace(/^[\s,.;:•·◦▪‣\-*+~>#|/]+/, '').trim();

  // Capitalize first character if lowercase ASCII letter
  if (cleaned.length > 0) {
    const firstChar = cleaned.charAt(0);
    if (firstChar >= 'a' && firstChar <= 'z') {
      cleaned = firstChar.toUpperCase() + cleaned.slice(1);
    }
  }

  return cleaned;
}

export function splitIntoSentences(rawText: string): string[] {
  const text = rawText.trim();
  if (!text) return [];

  const sentences: string[] = [];
  let current = '';
  let parenDepth = 0;
  let bracketDepth = 0;
  let inDoubleQuote = false;

  const abbrevRegex = /\b(e\.g|i\.e|etc|vs|rs|approx|est|mr|mrs|ms|dr|prof|st|no|vol|dept|univ|govt|co|inc|ltd|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)$/i;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const prevChar = i > 0 ? text[i - 1] : '';
    const nextChar = i < text.length - 1 ? text[i + 1] : '';

    if (char === '(') parenDepth++;
    else if (char === ')' && parenDepth > 0) parenDepth--;
    else if (char === '[') bracketDepth++;
    else if (char === ']' && bracketDepth > 0) bracketDepth--;
    else if (char === '"' || char === '“' || char === '”') {
      inDoubleQuote = !inDoubleQuote;
    }

    current += char;

    // Potential sentence boundary at . ? !
    if ((char === '.' || char === '!' || char === '?') && parenDepth === 0 && bracketDepth === 0 && !inDoubleQuote) {
      // Ignore ellipsis (...)
      if (char === '.' && (nextChar === '.' || prevChar === '.')) {
        continue;
      }

      // Ignore decimal numbers (e.g. 12.5 or .5)
      if (char === '.' && /\d/.test(nextChar) && /\d/.test(prevChar)) {
        continue;
      }

      // Ignore known abbreviations (e.g., i.e., etc., Rs., etc.)
      const wordsBefore = current.slice(0, -1).trim();
      if (char === '.' && abbrevRegex.test(wordsBefore)) {
        continue;
      }

      // Must be followed by whitespace/newline, or be end of text
      const isEnd = i === text.length - 1;
      const isFollowedBySpace = /\s/.test(nextChar);

      if (isEnd || isFollowedBySpace) {
        const remaining = text.slice(i + 1).trim();
        // Next sentence should begin with an alphanumeric character, quote, bracket, or currency symbol
        if (isEnd || remaining.length === 0 || /^[A-Za-z0-9"'"'“₹(\[]/i.test(remaining)) {
          const trimmed = current.trim();
          if (trimmed) {
            sentences.push(trimmed);
          }
          current = '';
          // Skip whitespace
          while (i + 1 < text.length && /\s/.test(text[i + 1])) {
            i++;
          }
        }
      }
    }
  }

  if (current.trim()) {
    sentences.push(current.trim());
  }

  return sentences;
}

function renderMessageBlocks(text: string) {
  if (!text) return null;

  // Split by double line breaks into paragraphs / sections
  const sections = text.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);

  if (sections.length === 0) {
    return <p className="penny-msg-para">{cleanSentenceOrBubble(text)}</p>;
  }

  return (
    <div className="penny-msg-blocks">
      {sections.map((section, sIdx) => {
        // Check if section contains numbered list items (e.g. 1., 2.)
        const lines = section.split('\n').map((l) => l.trim()).filter(Boolean);
        const isNumbered = lines.length > 1 && lines.every((l) => /^\d+[\.\)]\s+/.test(l));

        if (isNumbered) {
          return (
            <div key={sIdx} className="penny-block-list">
              {lines.map((line, lIdx) => {
                const cleanLine = cleanSentenceOrBubble(line.replace(/^\d+[\.\)]\s+/, ''));
                return (
                  <div key={lIdx} className="penny-block-item">
                    <span className="penny-block-bullet">{lIdx + 1}</span>
                    <span className="penny-block-text">{cleanLine}</span>
                  </div>
                );
              })}
            </div>
          );
        }

        // Check if section is a single step/card block (e.g. "Step 1: ...", "Rule: ...")
        const stepMatch = section.match(/^(Step\s+\d+:?|\d+[\.\)]\s+[A-Za-z\s]+:|[A-Z\s]{3,}:)\s*(.*)/i);
        if (stepMatch && !section.includes('\n')) {
          return (
            <div key={sIdx} className="penny-block-card">
              <span className="penny-block-tag">{stepMatch[1]}</span>
              <span className="penny-block-text">{cleanSentenceOrBubble(stepMatch[2])}</span>
            </div>
          );
        }

        // Regular structured paragraph block - cleaned so no leading punctuation or stray dots
        return (
          <p key={sIdx} className="penny-msg-para">
            {cleanSentenceOrBubble(section)}
          </p>
        );
      })}
    </div>
  );
}

export function splitAnswerIntoBubbles(text: string): string[] {
  if (!text || !text.trim()) return [];
  const normalized = sanitizeCoachReply(text).trim();
  const rawSections = normalized.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
  const bubbles: string[] = [];

  for (const section of rawSections) {
    const cleanSec = cleanSentenceOrBubble(section);
    if (!cleanSec) continue;

    const lines = cleanSec.split('\n').map((l) => l.trim()).filter(Boolean);
    const isMultiLineList = lines.length > 1 && lines.every((l) => /^(\d+[\.\)]|[-•*+]|[A-Za-z]\))\s+/.test(l));

    if (isMultiLineList) {
      const cleanedLines = lines
        .map((l) => cleanSentenceOrBubble(l))
        .filter(Boolean);
      if (cleanedLines.length > 0) {
        // Group list items into chunks of 2 items per bubble
        for (let i = 0; i < cleanedLines.length; i += 2) {
          const chunk = cleanedLines.slice(i, i + 2).join('\n');
          bubbles.push(chunk);
        }
      }
      continue;
    }

    const sentences = splitIntoSentences(cleanSec);

    if (sentences.length <= 2) {
      const cleaned = cleanSentenceOrBubble(cleanSec);
      if (cleaned) bubbles.push(cleaned);
      continue;
    }

    let currentChunk: string[] = [];
    for (let i = 0; i < sentences.length; i++) {
      const cleanSent = cleanSentenceOrBubble(sentences[i]);
      if (!cleanSent) continue;

      currentChunk.push(cleanSent);
      if (currentChunk.length === 2 || i === sentences.length - 1) {
        bubbles.push(currentChunk.join(' '));
        currentChunk = [];
      }
    }
  }

  return bubbles
    .map((b) => cleanSentenceOrBubble(b))
    .filter((b) => b.length > 0);
}

const prompts = [
  'Can I start a SIP with just ₹1,000 a month?',
  'Allowance month end tak kaise chalau?',
  'How do I stop buying random stuff I don’t need?',
  '35 tak financially free kaise hoon?',
];

function Coach() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>(() => {
    let initialPersona: string | undefined;
    let initialTone: string | undefined;
    try {
      const stored = localStorage.getItem('pennywise_agent_settings');
      if (stored) {
        const parsed = JSON.parse(stored);
        initialPersona = parsed.persona;
        initialTone = parsed.tone;
      }
    } catch {}
    const profile = getPersonaProfile(initialPersona, initialTone);
    const introMsg = getIntroMessageForProfile(profile);

    const saved = getSavedActiveMessages();
    if (saved && saved.length > 0) {
      // Upgrade any legacy intro message in storage to the new conversation-type greeting
      if (
        saved[0].role === 'coach' &&
        (saved[0].text.includes("What's on your mind today?") ||
          saved[0].text.includes("What’s on your mind today?") ||
          saved[0].text.includes("Don’t sit there crying") ||
          saved[0].text.includes("What money question can I help you with today?") ||
          saved[0].text.includes("Sharam aati hai") ||
          !saved[0].options ||
          saved[0].options.length === 0)
      ) {
        return [{ ...saved[0], text: introMsg.text, options: introMsg.options }, ...saved.slice(1)];
      }
      return saved;
    }
    return [introMsg];
  });
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);


  // Auto-open chatbot after 2.5s delay when user lands on webpage
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsOpen(true);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  // Listen for hash change or click on any link pointing to #coach
  useEffect(() => {
    const checkHash = () => {
      if (window.location.hash === '#coach') {
        setIsOpen(true);
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);

    const handleCustomOpen = () => setIsOpen(true);
    window.addEventListener('penny:open-chat', handleCustomOpen);

    const handleDocClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('a[href="#coach"]');
      if (target) {
        setIsOpen(true);
      }
    };
    document.addEventListener('click', handleDocClick);

    return () => {
      window.removeEventListener('hashchange', checkHash);
      window.removeEventListener('penny:open-chat', handleCustomOpen);
      document.removeEventListener('click', handleDocClick);
    };
  }, []);

  // Read current settings from storage into state so stage switching is immediately interactive
  const [coachSettings, setCoachSettings] = useState<AgentBehaviorSettings>(() => {
    let initial: AgentBehaviorSettings = {
      empathy: 7,
      goalOrientation: 6,
      goal: 'Help students build healthy financial habits and identify their next small money step.',
    };
    try {
      const stored = localStorage.getItem('pennywise_agent_settings');
      if (stored) {
        initial = { ...initial, ...JSON.parse(stored) };
      }
    } catch {}
    return initial;
  });

  // Keep ongoing active conversation saved across page refreshes
  useEffect(() => {
    saveActiveMessages(messages);
  }, [messages]);

  // Sync settings when storage updates, window regains focus, or admin updates settings
  useEffect(() => {
    let active = true;

    fetch('/api/coach/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((serverSettings) => {
        if (!active || !serverSettings || typeof serverSettings !== 'object') return;
        setCoachSettings((prev) => {
          const merged = { ...prev, ...serverSettings };
          try {
            localStorage.setItem('pennywise_agent_settings', JSON.stringify(merged));
          } catch {}
          return merged;
        });
      })
      .catch(() => {});

    const syncSettings = () => {
      try {
        const stored = localStorage.getItem('pennywise_agent_settings');
        if (stored) {
          const parsed = JSON.parse(stored);
          setCoachSettings((prev) => ({
            ...prev,
            ...parsed,
          }));
        }
      } catch {}
    };

    const handleCustomUpdate = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail && typeof customEvent.detail === 'object') {
        setCoachSettings((prev) => ({
          ...prev,
          ...customEvent.detail,
        }));
      } else {
        syncSettings();
      }
    };

    window.addEventListener('storage', syncSettings);
    window.addEventListener('focus', syncSettings);
    window.addEventListener('pennywise:settings-updated', handleCustomUpdate);
    return () => {
      active = false;
      window.removeEventListener('storage', syncSettings);
      window.removeEventListener('focus', syncSettings);
      window.removeEventListener('pennywise:settings-updated', handleCustomUpdate);
    };
  }, []);

  const currentStageIndex = getEmpathyStageIndex(coachSettings.empathy);
  const currentStage = empathyStageMeta[currentStageIndex];

  const personaProfile = useMemo(() => {
    return getPersonaProfile(coachSettings.persona, coachSettings.tone);
  }, [coachSettings.persona, coachSettings.tone]);

  // Ensure the chatbot always introduces itself when popping up if chat is empty
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([getIntroMessageForProfile(personaProfile)]);
    }
  }, [isOpen, messages.length, personaProfile]);

  // Keep single intro greeting synced if persona changes in admin or filter
  useEffect(() => {
    if (messages.length === 1 && messages[0].role === 'coach') {
      const intro = getIntroMessageForProfile(personaProfile);
      if (
        messages[0].text !== intro.text ||
        JSON.stringify(messages[0].options || []) !== JSON.stringify(intro.options || [])
      ) {
        setMessages([intro]);
      }
    }
  }, [personaProfile]);

  const selectedPersonaKeyRef = useRef<'penny_didi' | 'rude_aunty'>(
    detectPersonaArchetype(coachSettings.persona, coachSettings.tone) === 'rude_aunty'
      ? 'rude_aunty'
      : 'penny_didi'
  );

  const [responseLength, setResponseLength] = useState<'short' | 'medium' | 'detailed'>(() => {
    try {
      const stored = localStorage.getItem('pennywise_response_length');
      if (stored === 'short' || stored === 'medium' || stored === 'detailed') {
        return stored;
      }
    } catch {}
    return 'medium';
  });
  const responseLengthRef = useRef<'short' | 'medium' | 'detailed'>(responseLength);

  const handleSelectPersona = (key: 'penny_didi' | 'rude_aunty') => {
    selectedPersonaKeyRef.current = key;
    setIsFilterOpen(false);
    const chosen = CHAT_PERSONAS.find((p) => p.key === key);
    if (!chosen) return;
    let nextSettings: AgentBehaviorSettings = {
      ...coachSettings,
      persona: chosen.persona,
      tone: chosen.tone,
      empathy: chosen.defaultEmpathy,
      responseLength: responseLengthRef.current,
    };
    try {
      const stored = localStorage.getItem('pennywise_agent_settings');
      const parsed = stored ? JSON.parse(stored) : {};
      nextSettings = {
        ...nextSettings,
        ...parsed,
        persona: chosen.persona,
        tone: chosen.tone,
        empathy: chosen.defaultEmpathy,
        responseLength: responseLengthRef.current,
      };
      localStorage.setItem('pennywise_agent_settings', JSON.stringify(nextSettings));
    } catch {}
    setCoachSettings(nextSettings);

    // Update server settings asynchronously so server session knows the active persona
    fetch('/api/coach/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        persona: chosen.persona,
        tone: chosen.tone,
        empathy: chosen.defaultEmpathy,
        responseLength: responseLengthRef.current,
      }),
    }).catch(() => {});

    // If chat only contains introductory greeting, update it immediately to the selected persona
    if (messages.length <= 1 && (!messages[0] || messages[0].role === 'coach')) {
      const newProfile = getPersonaProfile(chosen.persona, chosen.tone);
      setMessages([getIntroMessageForProfile(newProfile)]);
    } else if (messages.length > 1) {
      // Mid-conversation switch: add in-character transition message
      const transitionText = key === 'rude_aunty'
        ? "Desi Rude Aunty yaha aa gayi hai! Ab mujhse hisaab suno. Batao aage kya kharcha chal raha hai tumhara?!"
        : "Penny Didi here! 👋 Taking over now. No stress, no panic—tell me what you want to figure out next!";
      setMessages((prev) => [...prev, { role: 'coach', text: transitionText }]);
    }
  };

  const handleSelectLength = (len: 'short' | 'medium' | 'detailed') => {
    responseLengthRef.current = len;
    setResponseLength(len);
    setIsFilterOpen(false);
    try {
      localStorage.setItem('pennywise_response_length', len);
      const stored = localStorage.getItem('pennywise_agent_settings');
      const parsed = stored ? JSON.parse(stored) : {};
      const updated = { ...parsed, responseLength: len };
      localStorage.setItem('pennywise_agent_settings', JSON.stringify(updated));
    } catch {}
    setCoachSettings((prev) => ({ ...prev, responseLength: len }));

    fetch('/api/coach/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ responseLength: len }),
    }).catch(() => {});
  };

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const activeTurnRef = useRef(0);
  const checkinIndexRef = useRef<Record<string, number>>({});
  const lastInactivityTurnRef = useRef<number>(-1);

  useEffect(() => {
    if (!isFilterOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setIsFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isFilterOpen]);

  const handleNewChat = () => {
    activeTurnRef.current += 1;
    lastInactivityTurnRef.current = -1;
    startNewChatSession();
    setMessages([getIntroMessageForProfile(personaProfile)]);
    setDraft('');
    setError(null);
    setBusy(false);
  };

  const chatWindowRef = useRef<HTMLDivElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const isInitialMount = useRef(true);

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    if (chatWindowRef.current) {
      chatWindowRef.current.scrollTo({
        top: chatWindowRef.current.scrollHeight,
        behavior,
      });
    }
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({
        behavior,
        block: 'nearest',
      });
    }
  };

  // 1. Once user writes a prompt, during thinking, or when Penny answers, scroll down to latest message
  useEffect(() => {
    if (!isOpen) return;
    if (isInitialMount.current) {
      isInitialMount.current = false;
      scrollToBottom('auto');
      return;
    }
    scrollToBottom('smooth');
    const timer = setTimeout(() => scrollToBottom('smooth'), 60);
    return () => clearTimeout(timer);
  }, [messages, busy, isOpen]);

  // 2. If there is no input from the user, dynamically send a persona-familiar check-in after 45 secs (e.g. "Kaha bhag gaye", "Darr gaye kya", "Kaha reh gaye")
  useEffect(() => {
    if (busy || messages.length === 0) return;
    // Only check after student has entered at least one message
    const hasStudentMessage = messages.some((m) => m.role === 'student');
    if (!hasStudentMessage) return;
    const lastMessage = messages[messages.length - 1];
    // Only check when waiting for student response after a coach reply
    if (lastMessage.role !== 'coach') return;
    // Only send ONE inactivity message for the current turn
    if (lastInactivityTurnRef.current === messages.length) return;
    if (isCheckInMessage(lastMessage.text)) return;

    const timer = setTimeout(() => {
      // Pick next check-in phrase dynamically for active persona so it doesn't repeat same words
      const archetype = personaProfile.archetype || detectPersonaArchetype(coachSettings.persona, coachSettings.tone);
      const pool = INACTIVITY_CHECKIN_PHRASES[archetype] || INACTIVITY_CHECKIN_PHRASES.default;
      const prevIdx = checkinIndexRef.current[archetype] ?? -1;
      const nextIdx = (prevIdx + 1) % pool.length;
      checkinIndexRef.current[archetype] = nextIdx;
      const checkinText = pool[nextIdx];

      lastInactivityTurnRef.current = messages.length + 1;

      setMessages((current) => [
        ...current,
        {
          role: 'coach',
          text: checkinText,
        },
      ]);

      // Record this turn in the chat recorder for complete transcripts
      const stageIdx = getEmpathyStageIndex(coachSettings.empathy);
      const stageMeta = empathyStageMeta[stageIdx];
      void recordChatTurn({
        sessionId: getCurrentSessionId(),
        studentMessage: '(No input for 45s)',
        coachReply: checkinText,
        empathyLevel: coachSettings.empathy,
        empathyStage: stageMeta.stage,
        stageTitle: stageMeta.title,
        goalOrientation: coachSettings.goalOrientation,
        goal: coachSettings.goal,
        provider: 'built-in',
        model: `Inactivity Check-in (${archetype})`,
      });
    }, 45000);

    return () => clearTimeout(timer);
  }, [
    messages,
    busy,
    draft,
    personaProfile,
    coachSettings.persona,
    coachSettings.tone,
    coachSettings.empathy,
    coachSettings.goalOrientation,
    coachSettings.goal,
    currentStage.stage,
    currentStage.title,
  ]);

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || busy) return;
    lastInactivityTurnRef.current = -1;
    setMessages((current) => [...current, { role: 'student', text: clean }]);
    setDraft('');
    setError(null);
    setBusy(true);

    const activeKey = selectedPersonaKeyRef.current || (personaProfile.archetype === 'rude_aunty' ? 'rude_aunty' : 'penny_didi');
    const chosenPersona = CHAT_PERSONAS.find((p) => p.key === activeKey) || CHAT_PERSONAS[0];
    const activeLen = responseLengthRef.current || responseLength;

    // Always construct fresh settings with the active companion and active response length
    let freshSettings: AgentBehaviorSettings = {
      ...coachSettings,
      persona: chosenPersona.persona,
      tone: chosenPersona.tone,
      empathy: chosenPersona.defaultEmpathy,
      responseLength: activeLen,
    };
    try {
      const stored = localStorage.getItem('pennywise_agent_settings');
      if (stored) {
        const parsed = JSON.parse(stored);
        freshSettings = {
          ...coachSettings,
          ...parsed,
          persona: chosenPersona.persona,
          tone: chosenPersona.tone,
          empathy: chosenPersona.defaultEmpathy,
          responseLength: activeLen,
        };
      }
    } catch {}

    const history = [
      ...messages.slice(-11).map((message) => ({
        role: message.role === 'student' ? 'user' as const : 'assistant' as const,
        content: message.text,
      })),
      { role: 'user' as const, content: clean },
    ];

    let reply = '';
    let usedProvider: 'gemini' | 'openai' | 'built-in' = 'built-in';
    let usedModel = `${chosenPersona.name} Engine`;

    try {
      // First attempt: call server askMoneyCoach (handles API keys and server fallback)
      try {
        const response = await askMoneyCoach({ messages: history, settings: freshSettings } as any);
        const serverReply = typeof response === 'object' && response && 'reply' in response ? response.reply : null;
        if (serverReply) {
          reply = serverReply;
          usedProvider = freshSettings.apiKey ? (freshSettings.apiKey.startsWith('sk-') ? 'openai' : 'gemini') : 'built-in';
          usedModel = `Server Engine (${chosenPersona.name})`;
        } else {
          throw new Error('No reply');
        }
      } catch {
        // Fallback to client async generator if server is unavailable
        reply = await generateCoachResponseAsync(clean, history, freshSettings);
        usedProvider = 'built-in';
        usedModel = `Client Engine (${chosenPersona.name})`;
      }

      reply = sanitizeCoachReply(reply);

      // Extract trailing bracketed options e.g. [Option 1] [Option 2]
      const { cleanText, options } = extractOptions(reply);
      const textToSplit = cleanText || reply;

      // Split reply into parts (max 2 sentences per bubble) and deliver sequentially
      const bubbles = splitAnswerIntoBubbles(textToSplit);
      const bubblesToDeliver = bubbles.length > 0 ? bubbles : [textToSplit];
      const currentTurnId = ++activeTurnRef.current;

      for (let i = 0; i < bubblesToDeliver.length; i++) {
        if (activeTurnRef.current !== currentTurnId) break;
        if (i > 0) {
          // Brief typing pause between consecutive bubbles
          await new Promise((resolve) => setTimeout(resolve, 550));
          if (activeTurnRef.current !== currentTurnId) break;
        }
        const part = bubblesToDeliver[i];
        const isLastBubble = i === bubblesToDeliver.length - 1;
        setMessages((current) => [
          ...current,
          {
            role: 'coach',
            text: part,
            options: isLastBubble && options.length > 0 ? options : undefined,
          },
        ]);
      }

      // Record the conversation turn for admin inspection, audit & persistence
      const stageIdx = getEmpathyStageIndex(freshSettings.empathy);
      const stageMeta = empathyStageMeta[stageIdx];
      void recordChatTurn({
        sessionId: getCurrentSessionId(),
        studentMessage: clean,
        coachReply: reply,
        empathyLevel: freshSettings.empathy,
        empathyStage: stageMeta.stage,
        stageTitle: stageMeta.title,
        goalOrientation: freshSettings.goalOrientation,
        goal: freshSettings.goal,
        provider: usedProvider,
        model: `${usedModel} [${responseLength}]`,
      });
    } finally {
      setBusy(false);
    }
  };
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); void sendMessage(draft); };

  const hasApiKey = Boolean(coachSettings.apiKey && coachSettings.apiKey.trim().length > 0);
  const providerLabel = coachSettings.apiKey?.startsWith('sk-') ? 'OpenAI' : 'Gemini';

  // Floating launcher when closed at bottom right
  if (!isOpen) {
    return (
      <aside className="penny-chat-widget" aria-label="Penny Didi Chatbot Widget">
        <button
          type="button"
          className="penny-launcher"
          onClick={() => setIsOpen(true)}
          aria-label={`Open ${personaProfile.name} chatbot`}
          data-testid="button-open-penny"
        >
          <span className="penny-launcher-avatar">
            {personaProfile.avatarText}
            <span className="penny-launcher-status" />
          </span>
          <span className="penny-launcher-text">{personaProfile.launcherText}</span>
          <Sparkles size={15} className="penny-launcher-sparkle" aria-hidden="true" />
        </button>
      </aside>
    );
  }

  // Generic Floating Chatbot Window at bottom right
  return (
    <aside
      className="penny-chat-widget"
      id="coach"
      aria-label={`${personaProfile.name} Money Coach`}
      data-testid="section-money-coach"
    >
      <div className="penny-chat-window">
        {/* Header */}
        <div className="penny-chat-header">
          <div className="penny-header-left">
            <div className="penny-header-avatar">
              {personaProfile.avatarText}
              <span className="penny-avatar-status" />
            </div>
            <div>
              <div className="penny-header-title">{personaProfile.name}</div>
              <div className="penny-header-status">
                {hasApiKey ? `✨ ${providerLabel} AI · Active` : `${personaProfile.statusRole} · Always Online`}
              </div>
            </div>
          </div>

          <div className="penny-header-right">
            <div className="penny-header-actions">
              <button
                type="button"
                onClick={handleNewChat}
                className="penny-header-btn"
                title="Start a new chat thread (past chats stay saved)"
                aria-label="Start new chat"
              >
                <RotateCcw size={14} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="penny-header-btn"
                title="Close chat"
                aria-label="Close chat"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Filter Toolbar (Replaces Companion Bar) */}
        <div className="penny-filter-bar" ref={filterRef}>
          <div className="penny-filter-bar-content">
            <button
              type="button"
              className={`penny-filter-btn ${isFilterOpen ? 'penny-filter-btn-active' : ''}`}
              onClick={() => setIsFilterOpen((prev) => !prev)}
              aria-expanded={isFilterOpen}
              aria-label="Filter Companion and Response Length"
            >
              <SlidersHorizontal size={13} />
              <span>Filter</span>
              <ChevronDown size={13} className={`penny-filter-arrow ${isFilterOpen ? 'penny-filter-arrow-open' : ''}`} />
            </button>

            {/* Active filter summary badges */}
            <div className="penny-filter-summary">
              <span className="penny-filter-pill" title="Active Companion">
                {personaProfile.archetype === 'rude_aunty' ? '🧕 Desi Rude Aunty' : '👶 Penny Didi'}
              </span>
              <span className="penny-filter-pill penny-filter-pill-length" title="Active Response Length">
                {responseLength.charAt(0).toUpperCase() + responseLength.slice(1)}
              </span>
            </div>
          </div>

          {/* Filter Popover Dropdown Menu */}
          {isFilterOpen && (
            <div className="penny-filter-menu" role="menu">
              {/* 1. Companion Selection */}
              <div className="penny-filter-group">
                <div className="penny-filter-group-title">
                  <span>COMPANION</span>
                </div>
                <div className="penny-filter-options-stack">
                  {CHAT_PERSONAS.map((p) => {
                    const isActive = personaProfile.archetype === p.key;
                    return (
                      <button
                        key={p.key}
                        type="button"
                        className={`penny-filter-card-btn ${isActive ? 'penny-filter-card-btn-active' : ''}`}
                        onClick={() => {
                          handleSelectPersona(p.key);
                        }}
                      >
                        <div className="penny-filter-card-row">
                          <span className="penny-filter-card-title">{p.label}</span>
                          {isActive && <Check size={14} className="penny-filter-check" />}
                        </div>
                        <span className="penny-filter-card-sub">
                          {p.key === 'rude_aunty'
                            ? 'Tough love, witty reality checks & budget orders'
                            : 'Warm, encouraging, street-smart older sister'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="penny-filter-sep" />

              {/* 2. Response Length Selection */}
              <div className="penny-filter-group">
                <div className="penny-filter-group-title">
                  <span>RESPONSE LENGTH</span>
                </div>
                <div className="penny-filter-options-stack">
                  {[
                    { key: 'short', label: 'Short', desc: 'Punchy takeaway (~25–35 words)' },
                    { key: 'medium', label: 'Medium', desc: 'Balanced blocks (~45–65 words)' },
                    { key: 'detailed', label: 'Detailed', desc: 'Structured step-by-step (~90–130 words)' },
                  ].map((item) => {
                    const isActive = responseLength === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        className={`penny-filter-card-btn ${isActive ? 'penny-filter-card-btn-active' : ''}`}
                        onClick={() => {
                          handleSelectLength(item.key as 'short' | 'medium' | 'detailed');
                        }}
                      >
                        <div className="penny-filter-card-row">
                          <span className="penny-filter-card-title">{item.label}</span>
                          {isActive && <Check size={14} className="penny-filter-check" />}
                        </div>
                        <span className="penny-filter-card-sub">{item.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Messages Body */}
        <div
          className="penny-chat-body"
          ref={chatWindowRef}
          aria-live="polite"
          data-testid="chat-transcript"
        >
          {messages.map((message, index) => {
            const isStudent = message.role === 'student';
            const prevMsg = index > 0 ? messages[index - 1] : null;
            const isConsecutive = prevMsg && prevMsg.role === message.role;

            return (
              <Fragment key={`${message.role}-${index}`}>
                <div
                  className={`penny-msg-row ${isStudent ? 'penny-msg-student' : 'penny-msg-coach'} ${isConsecutive ? 'penny-msg-consecutive' : ''}`}
                  data-testid={`chat-message-${index}`}
                >
                  <div
                    className={`penny-msg-avatar ${isConsecutive ? 'penny-msg-avatar-blank' : ''}`}
                    aria-hidden={isConsecutive ? 'true' : undefined}
                  >
                    {!isConsecutive ? (isStudent ? 'You' : personaProfile.avatarText) : null}
                  </div>
                  <div className="penny-msg-bubble">
                    {renderMessageBlocks(message.text)}
                    {message.options && message.options.length > 0 && (
                      <div className="penny-action-chips">
                        {message.options.map((opt, optIdx) => (
                          <button
                            key={optIdx}
                            type="button"
                            className="penny-action-chip"
                            onClick={() => sendMessage(opt)}
                            disabled={busy}
                          >
                            <span>{opt}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </Fragment>
            );
          })}

          {/* Quick starter questions under the introductory message */}
          {messages.length <= 1 && (
            <div className="penny-intro-chips-container">
              <div className="penny-welcome-chips-label">POPULAR QUESTIONS</div>
              <div className="penny-welcome-chips">
                {prompts.map((prompt, index) => (
                  <button
                    key={prompt}
                    type="button"
                    className="penny-chip"
                    onClick={() => sendMessage(prompt)}
                    data-testid={`button-prompt-${index}`}
                  >
                    <span>{prompt}</span>
                    <ArrowUpRight size={13} />
                  </button>
                ))}
              </div>
            </div>
          )}


          {busy && (
            <div className="penny-msg-row penny-msg-coach">
              <div className="penny-msg-avatar">{personaProfile.avatarText}</div>
              <div className="penny-msg-bubble">
                <div className="penny-msg-typing" aria-label={`${personaProfile.name} is typing`}>
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            </div>
          )}

          <div ref={chatBottomRef} style={{ height: 1, width: '100%' }} aria-hidden="true" />
        </div>

        {error && <p className="chat-error" style={{ margin: '0 12px 6px' }} role="alert">{error}</p>}

        {/* Chat Input Form */}
        <form className="penny-input-form" onSubmit={submit}>
          <label className="sr-only" htmlFor="penny-input">Ask {personaProfile.name} a question</label>
          <input
            id="penny-input"
            value={draft}
            maxLength={1500}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Ask ${personaProfile.name} anything…`}
            data-testid="input-coach-question"
          />
          <button
            aria-label="Send question"
            type="submit"
            disabled={!draft.trim() || busy}
            data-testid="button-send-question"
          >
            <Send size={15} />
          </button>
        </form>

        <div className="penny-disclaimer">
          <ShieldCheck size={12} /> For learning, not personal financial, tax, or investment advice.
        </div>
      </div>
    </aside>
  );
}

function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const faqs = [
    ['Do I need a lot of money to get started?', 'Not at all. Learning is the first step, and tiny habits count. You can practice making a plan with the money you already have, even if the amount changes month to month.'],
    ['Is this financial advice?', 'No. Pennywise is an educational guide. It can help explain concepts and questions to ask, but it does not know your full situation or recommend what you should do.'],
    ['What if I’m already behind?', 'You are not alone, and you do not have to solve everything today. Start with the next due date and the next conversation. Your school’s student support or financial aid team can often point you toward local help.'],
  ];
  return <main>
    <header className="site-header"><a className="brand" href="#home" data-testid="link-brand"><span className="brand-mark"><Coins size={20}/></span><span>pennywise<span className="brand-period">.</span></span></a><button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} data-testid="button-mobile-menu">{menuOpen ? <X/> : <Menu/>}</button><nav className={menuOpen ? 'nav-open' : ''} aria-label="Main navigation"><a href="#start" onClick={() => setMenuOpen(false)} data-testid="link-get-started">Get started</a><a href="#learn" onClick={() => setMenuOpen(false)} data-testid="link-learn">Explore the basics</a><a href="#coach" onClick={() => setMenuOpen(false)} data-testid="link-coach">Ask Penny</a><a href="#faq" onClick={() => setMenuOpen(false)} data-testid="link-faq">FAQ</a></nav><a className="nav-cta" href="#coach" data-testid="button-nav-ask">Ask a question <ArrowUpRight size={15}/></a></header>

    <section className="hero" id="home"><div className="hero-grain"/><div className="hero-copy"><p className="eyebrow"><span className="eyebrow-dot"/> YOUR MONEY, YOUR PACE</p><h1>Money stuff<br/>doesn’t have to<br/><em>feel like a lot.</em></h1><p className="hero-description">A friendly starting point for the money questions nobody covered in class. Learn a little. Try one small thing. Build from there.</p><div className="hero-actions"><a href="#start" className="button-primary" data-testid="button-start-exploring">Find your first step <ArrowRight size={17}/></a><a href="#coach" className="button-text" data-testid="button-talk-to-penny"><span className="play-icon"><MessageCircle size={15}/></span> Ask Penny a question</a></div><div className="hero-proof"><div className="proof-avatars"><span>J</span><span>M</span><span>A</span><span>+</span></div><p>Made for the <strong>figuring-it-out</strong> years</p></div></div>
    <div className="hero-art" aria-label="Illustrated plant growing from a coin pot" role="img" data-testid="hero-illustration"><div className="art-sun"/><div className="art-note note-one"><span>little by little</span><ArrowDown size={13}/></div><div className="art-note note-two"><span>you’ve got this</span><Heart size={13}/></div><svg className="plant-svg" viewBox="0 0 510 550" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M245 353C245 284 241 220 226 161M246 300C282 257 305 220 313 175M238 254C204 224 178 189 169 143M254 337C287 307 324 289 362 279" stroke="#285D4C" strokeWidth="8" strokeLinecap="round"/><path d="M224 184C173 172 144 132 148 89C194 86 233 118 230 164C229 173 227 180 224 184Z" fill="#9BBE94" stroke="#285D4C" strokeWidth="5"/><path d="M307 194C304 147 333 112 376 105C389 148 371 191 330 204C322 207 313 204 307 194Z" fill="#BED1A6" stroke="#285D4C" strokeWidth="5"/><path d="M178 198C139 221 94 209 71 176C104 145 149 147 177 177C183 183 183 192 178 198Z" fill="#E59E75" stroke="#285D4C" strokeWidth="5"/><path d="M355 288C375 249 419 234 457 251C445 293 408 316 368 303C360 301 355 295 355 288Z" fill="#9BBE94" stroke="#285D4C" strokeWidth="5"/><path d="M247 347C195 334 170 353 167 391C202 402 236 385 247 347Z" fill="#BED1A6" stroke="#285D4C" strokeWidth="5"/><path d="M203 356L219 542H310L328 356H203Z" fill="#D9835B" stroke="#285D4C" strokeWidth="6"/><path d="M203 357C233 369 300 370 328 357" stroke="#285D4C" strokeWidth="7"/><path d="M216 418C248 429 282 429 316 418" stroke="#EBA98A" strokeWidth="5"/><circle cx="263" cy="467" r="24" fill="#F4D9A5" stroke="#285D4C" strokeWidth="4"/><path d="M257 467H269M263 459V475" stroke="#285D4C" strokeWidth="3" strokeLinecap="round"/><path d="M166 542H342" stroke="#285D4C" strokeWidth="7" strokeLinecap="round"/></svg><div className="art-caption"><span className="caption-line"/>A little growth adds up.</div><div className="art-dot dot-a"/><div className="art-dot dot-b"/></div><div className="hero-bottom"><span>01 / A BETTER PLACE TO BEGIN</span><a href="#start" aria-label="Scroll to get started" data-testid="link-scroll-start">SCROLL TO EXPLORE <ArrowDown size={13}/></a></div></section>

    <section className="start-section" id="start"><div className="section-head"><p className="eyebrow"><span className="eyebrow-dot"/> SMALL STEPS, REAL LIFE</p><h2>You don’t need it<br/><em>all figured out.</em></h2><p className="section-description">Just pick the thing that’s on your mind. There’s no wrong place to begin.</p></div><div className="start-layout"><div className="path-list"><a href="#learn" className="path-row" data-testid="link-path-budget"><span className="path-icon budget"><Wallet size={21}/></span><span className="path-copy"><small>01 / THE EVERYDAY</small><strong>Make a money plan</strong><span>Give your money a place to go, without giving up everything fun.</span></span><ArrowUpRight className="path-arrow" size={20}/></a><a href="#learn" className="path-row" data-testid="link-path-save"><span className="path-icon save"><Leaf size={21}/></span><span className="path-copy"><small>02 / YOUR SAFETY NET</small><strong>Start a savings habit</strong><span>Build a little breathing room, one realistic amount at a time.</span></span><ArrowUpRight className="path-arrow" size={20}/></a><a href="#learn" className="path-row" data-testid="link-path-debt"><span className="path-icon debt"><Compass size={21}/></span><span className="path-copy"><small>03 / FIND YOUR FOOTING</small><strong>Understand your debt</strong><span>Make sense of balances, interest, and what to tackle first.</span></span><ArrowUpRight className="path-arrow" size={20}/></a><a href="#learn" className="path-row" data-testid="link-path-invest"><span className="path-icon invest"><ArrowUpRight size={21}/></span><span className="path-copy"><small>04 / THINKING AHEAD</small><strong>Explore investing basics</strong><span>Learn the language and the risks before you make a move.</span></span><ArrowUpRight className="path-arrow" size={20}/></a></div><aside className="side-note"><div className="note-stamp"><GraduationCap size={21}/><span>REAL TALK</span></div><p className="side-quote">A budget isn’t about saying no to everything. It’s about making room for the things that matter—<em>on purpose.</em></p><div className="quote-credit"><span className="credit-avatar"><Check size={14}/></span><div><strong>A plan, not a punishment</strong><span>Room for real life, too</span></div></div><div className="note-footer"><span>THERE’S NO PERFECT START</span><span>JUST YOURS <ArrowRight size={13}/></span></div></aside></div></section>

    <section className="learn-section" id="learn"><div className="learn-top"><div><p className="eyebrow"><span className="eyebrow-dot"/> THE MONEY BASICS, MADE HUMAN</p><h2>Let’s make money<br/><em>make sense.</em></h2></div><p className="learn-intro">You don’t need a finance degree. A few good building blocks can make the next decision feel a lot less mysterious.</p></div><div className="learn-grid"><article className="learn-card card-plan"><div className="learn-card-index">01 <span>GET GROUNDED</span></div><div className="learn-graphic plan-graphic"><div className="plan-paper"><div className="paper-heading">THIS MONTH</div><div className="paper-line"><i/><span>Rent + bills</span><b>$640</b></div><div className="paper-line"><i/><span>Food + life</span><b>$285</b></div><div className="paper-line"><i/><span>Future you</span><b>$35</b></div><div className="paper-total"><span>Still yours</span><strong>$120</strong></div></div><div className="paper-sticker"><Check size={18}/></div></div><h3>A budget that bends</h3><p>A budget isn’t a punishment. It’s a snapshot of your priorities—with room for real life.</p><a href="#coach" className="learn-link" data-testid="link-budget-coach">Talk through a budget <ArrowRight size={15}/></a></article><article className="learn-card card-save"><div className="learn-card-index">02 <span>MAKE ROOM</span></div><div className="learn-graphic save-graphic"><div className="jar"><span className="jar-label">JUST IN CASE</span><div className="jar-coins"><i/><i/><i/><i/><i/></div></div><div className="jar-caption">$5 at a time</div><div className="leaf-sprig"></div></div><h3>A cushion of your own</h3><p>Even a small emergency fund can turn a surprise expense into a speed bump.</p><a href="#coach" className="learn-link" data-testid="link-savings-coach">Explore saving <ArrowRight size={15}/></a></article><article className="learn-card card-invest"><div className="learn-card-index">03 <span>LOOK AHEAD</span></div><div className="learn-graphic invest-graphic"><div className="growth-label">TIME HORIZON</div><svg viewBox="0 0 270 122" role="img" aria-label="Illustration of an uneven upward trend, showing investing can fluctuate"><path d="M7 98C38 78 38 89 64 77S100 92 123 62 157 78 178 48 211 60 230 29 248 36 264 10" fill="none" stroke="#285D4C" strokeWidth="4" strokeLinecap="round"/><path d="M8 98C38 78 38 89 64 77S100 92 123 62 157 78 178 48 211 60 230 29 248 36 264 10V120H8Z" fill="url(#chart-fill)" opacity=".53"/><defs><linearGradient id="chart-fill" x1="135" y1="10" x2="135" y2="120" gradientUnits="userSpaceOnUse"><stop stopColor="#9BBE94"/><stop offset="1" stopColor="#9BBE94" stopOpacity="0"/></linearGradient></defs><circle cx="123" cy="62" r="5" fill="#D9835B"/><circle cx="230" cy="29" r="5" fill="#D9835B"/></svg><div className="chart-axis"><span>NOW</span><span>OVER TIME</span></div><div className="chart-note">Not a straight line. That’s normal.</div></div><h3>Plant the long game</h3><p>Learn how risk, time, and diversification fit together—before choosing your own path.</p><a href="#coach" className="learn-link" data-testid="link-investing-coach">Learn the language <ArrowRight size={15}/></a></article></div><div className="learn-footnote"><BookOpen size={16}/><span>No quizzes. No pressure. Learn one useful thing and call it a win.</span><a href="#coach" data-testid="link-learn-ask">Ask what you’re wondering <ArrowRight size={14}/></a></div></section>

    <section className="coach-band"><div className="coach-band-copy"><p className="eyebrow light-eyebrow"><span className="eyebrow-dot"/> NO QUESTION TOO BASIC</p><h2>Ask the thing<br/>you’ve been <em>Googling.</em></h2><p>Whether it’s “what even is interest?” or “how do I make my paycheck last?”—you can start with the question, not the jargon.</p><a href="#coach" className="button-cream" data-testid="button-ask-penny">Meet your money coach <ArrowRight size={16}/></a><div className="coach-reassurance"><ShieldCheck size={16}/> Just education, always. Your choices stay yours.</div></div><div className="coach-preview"><div className="preview-head"><div className="preview-avatar"><Coins size={17}/></div><div><strong>Penny</strong><span>YOUR MONEY EXPLAINER</span></div><span className="preview-live"><i/> HERE</span></div><div className="preview-bubble user-bubble">I only have $20 left until Friday. What do I do?</div><div className="preview-bubble reply-bubble"><span className="reply-kicker">A GOOD FIRST QUESTION</span>First, take a breath. What essentials still need covering before Friday—like food or getting to class? We can map the next few days together, one step at a time.<span className="bubble-spark"></span></div><div className="preview-input">Ask anything, really… <Send size={15}/></div><div className="preview-caption">A patient sounding board, whenever you need one.</div></div><div className="band-flower flower-left"></div><div className="band-flower flower-right"></div></section>

    <section className="values-section"><div className="values-heading"><p className="eyebrow"><span className="eyebrow-dot"/> A NOTE FROM PENNYWISE</p><h2>Money is personal.<br/><em>Learning can be, too.</em></h2><p>There isn’t one right timeline, one right income, or one right way to get started. This is a place to learn without feeling behind.</p></div><div className="values-list"><div className="value-row"><span className="value-number">01</span><div><strong>We speak human.</strong><p>Plain words first. We’ll explain the finance-y ones when they matter.</p></div><Heart size={19}/></div><div className="value-row"><span className="value-number">02</span><div><strong>Small counts.</strong><p>A first question is progress. So is saving five dollars. Both matter.</p></div><Coins size={19}/></div><div className="value-row"><span className="value-number">03</span><div><strong>You stay in charge.</strong><p>Learn the trade-offs, ask better questions, choose what fits you.</p></div><ShieldCheck size={19}/></div></div></section>

    <section className="faq-section" id="faq"><div className="faq-intro"><p className="eyebrow"><span className="eyebrow-dot"/> A FEW THINGS YOU MIGHT WONDER</p><h2>Fair questions.<br/><em>Honest answers.</em></h2><a href="#coach" className="faq-ask" data-testid="link-faq-ask">Still wondering? Ask Penny <ArrowRight size={15}/></a></div><div className="faq-list">{faqs.map(([question, answer], index) => <div className={`faq-item ${activeFaq === index ? 'faq-active' : ''}`} key={question}><button type="button" className="faq-question" onClick={() => setActiveFaq(activeFaq === index ? null : index)} aria-expanded={activeFaq === index} data-testid={`button-faq-${index}`}><span><small>0{index + 1}</small>{question}</span><ChevronDown size={18}/></button>{activeFaq === index && <p className="faq-answer" data-testid={`text-faq-answer-${index}`}>{answer}</p>}</div>)}</div></section>

    <section className="closing"><div className="closing-seal"><Sparkles size={20}/></div><p className="eyebrow light-eyebrow">YOU’RE ALREADY GETTING STARTED</p><h2>Curiosity looks<br/><em>good on you.</em></h2><p>One useful question can change how the whole thing feels.</p><a href="#coach" className="button-cream" data-testid="button-closing-ask">Let’s talk money <ArrowRight size={16}/></a><span className="closing-small">NO JUDGMENT. NO FINANCE BRO ENERGY.</span></section>

    <footer className="site-footer"><a className="brand footer-brand" href="#home" data-testid="link-footer-brand"><span className="brand-mark"><Coins size={19}/></span><span>pennywise<span className="brand-period">.</span></span></a><p>A softer place to start with money.</p><div className="footer-links"><a href="#learn" data-testid="link-footer-learn">The basics</a><a href="#coach" data-testid="link-footer-coach">Ask Penny</a><a href="#faq" data-testid="link-footer-faq">FAQ</a></div><span className="footer-note">© 2025 PENNYWISE · LEARN AT YOUR OWN PACE</span></footer>
    <Coach />
  </main>;
}

function Router() { return <RoutedErrorBoundary><Switch><Route path="/" component={Home}/><Route path="/admin" component={AdminPage}/><Route component={NotFound}/></Switch></RoutedErrorBoundary>; }
function RoutedErrorBoundary({ children }: { children: ReactNode }) { const [location] = useLocation(); return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>; }
function App() { return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><Router/></WouterRouter><Toaster/></TooltipProvider></QueryClientProvider>; }
export default App;
