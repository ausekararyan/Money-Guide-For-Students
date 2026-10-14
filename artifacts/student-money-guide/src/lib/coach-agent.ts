export interface AgentBehaviorSettings {
  persona?: string;
  tone?: string;
  empathy: number;
  empathyStages?: string[];
  goalOrientation: number;
  goal?: string;
  apiKey?: string;
  apiProvider?: 'gemini' | 'openai';
}

export const defaultEmpathyStages: string[] = [
  "The Unaware Spender: Help students recognise their spending patterns without judgement or shame. (e.g., 'Let’s look at where the money went this week without any blame—seeing the numbers clearly is the first step to feeling in control.')",
  "The Lifestyle Spender: Understand lifestyle-related expenses and help students evaluate their costs without moralising or forcing them to change their habits. (e.g., 'Dining out and socialising with friends matter for college life. Let’s look at the trade-offs together so you decide what’s worth keeping.')",
  "The Aspiring Wealth Builder: Support students in understanding savings, financial goals, investment concepts, risks, and informed decision-making. (e.g., 'Building wealth starts with curiosity. Let’s explore emergency cushions, compound growth, and investing basics so you make confident, informed choices.')",
  "The Stretched-Budget Student: Prioritise essential expenses and realistic budgeting when students have limited pocket money. Never pressure them to save when their available funds are insufficient. (e.g., 'When funds are super tight, food, metro, and survival come first. We will not force savings right now—let’s just protect your essential basics until next month.')",
  "The Structured Planner: Help students adapt existing budgets to unexpected expenses while maintaining flexibility and avoiding feelings of failure. (e.g., 'Surprise expenses happen to everyone—a budget that bends doesn’t mean you failed. Let’s adjust this week’s categories so your plan stays on track without panic.')",
];

export const empathyStageMeta = [
  { stage: 1, range: "Levels 0–2", title: "The Unaware Spender", hint: "Help students recognise their spending patterns without judgement or shame." },
  { stage: 2, range: "Levels 3–4", title: "The Lifestyle Spender", hint: "Understand lifestyle-related expenses and help students evaluate their costs without moralising or forcing them to change their habits." },
  { stage: 3, range: "Levels 5–6", title: "The Aspiring Wealth Builder", hint: "Support students in understanding savings, financial goals, investment concepts, risks, and informed decision-making." },
  { stage: 4, range: "Levels 7–8", title: "The Stretched-Budget Student", hint: "Prioritise essential expenses and realistic budgeting when students have limited pocket money. Never pressure them to save when their available funds are insufficient." },
  { stage: 5, range: "Levels 9–10", title: "The Structured Planner", hint: "Help students adapt existing budgets to unexpected expenses while maintaining flexibility and avoiding feelings of failure." },
];

export function getEmpathyStageIndex(level: number): number {
  if (level <= 2) return 0;
  if (level <= 4) return 1;
  if (level <= 6) return 2;
  if (level <= 8) return 3;
  return 4;
}

/**
 * Strips all asterisks, collapses newlines into a single space, and ensures ONE paragraph max.
 */
export function sanitizeCoachReply(raw: string): string {
  if (!raw) return "";
  // 1. Remove all asterisks (no markdown bold, italics, bullets, roleplay markers)
  let text = raw.replace(/\*/g, "");
  // 2. Collapse line breaks into single spaces to ensure ONE paragraph max
  text = text.replace(/[\r\n]+/g, " ").trim();
  // 3. Collapse multiple spaces into one space
  text = text.replace(/\s{2,}/g, " ");
  return text;
}

/**
 * Detects if a user question is off-topic / irrelevant to student finance, budgeting, saving, or investing.
 */
export function isOffTopicQuery(query: string): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return false;

  // Greetings, affirmations, follow-ups, self-introductions, and wellness check-ins
  if (
    q.includes('who are you') ||
    q.includes('what is your name') ||
    q.includes("what's your name") ||
    q.includes('penny') ||
    q.includes('didi') ||
    q.includes('introduce') ||
    q.includes('hello') ||
    q.includes('hey') ||
    q === 'hi' ||
    q.startsWith('hi ') ||
    q.includes('good morning') ||
    q.includes('good afternoon') ||
    q.includes('good evening') ||
    q.includes('how are you') ||
    q.includes('still there') ||
    q.includes('are you there') ||
    q.includes('help me') ||
    q.includes('thank') ||
    q === 'yes' ||
    q === 'yeah' ||
    q === 'sure' ||
    q === 'ok' ||
    q === 'okay' ||
    q === 'yep' ||
    q.includes('break it down') ||
    q.includes('tell me more') ||
    q.includes('how do i do that') ||
    q.includes('what should i do') ||
    q.includes('how to start') ||
    q.includes('show me how')
  ) {
    return false;
  }

  // Financial indicators
  const financialKeywords = [
    'money', 'cash', 'rupee', 'rupees', 'inr', 'dollar', 'dollars', 'cent', 'cents',
    'paisa', 'paise', '₹', '$', '■', 'rs', 'budget', 'budgeting', 'spend', 'spent',
    'spending', 'spends', 'cost', 'costs', 'costing', 'price', 'prices', 'afford',
    'affordable', 'save', 'saves', 'saving', 'savings', 'bank', 'banking', 'account',
    'card', 'cards', 'credit', 'debit', 'debt', 'debts', 'loan', 'loans', 'rent',
    'renting', 'lease', 'deposit', 'fee', 'fees', 'pay', 'pays', 'paid', 'payment',
    'payments', 'paying', 'bought', 'buy', 'buying', 'purchase', 'purchases', 'bill',
    'bills', 'allowance', 'pocket money', 'invest', 'invests', 'investing', 'investment',
    'investments', 'stock', 'stocks', 'crypto', 'cryptocurrency', 'bitcoin', 'etf',
    'index fund', 'index funds', 'roth', 'ira', 'wallet', 'salary', 'salaries',
    'wage', 'wages', 'job', 'jobs', 'work-study', 'work study', 'side hustle',
    'fund', 'funds', 'funding', 'emergency fund', 'expense', 'expenses', 'recharge',
    'groceries', 'grocery', 'meal plan', 'textbook', 'textbooks', 'transit',
    'bus pass', 'metro', 'fare', 'gas', 'gasoline', 'uber', 'lyft', 'car',
    'inflation', 'interest', 'apr', 'tax', 'taxes', 'refund', 'overdraft',
    'split', 'splitwise', 'roommate', 'roommates', 'fomo', 'subscription',
    'subscriptions', 'netflix', 'spotify', 'broke', 'overwhelmed', 'financial',
    'finance', 'finances', 'wealth', 'rich', 'poor', 'atm', 'cheque', 'check',
    'insurance', 'tuition', 'scholarship', 'aid', 'fafsa', 'emi', 'sip', 'fd',
    'fixed deposit', 'mutual fund', 'gold', 'earn', 'earning', 'income',
    'balance', 'left', 'remaining', 'plan'
  ];

  const hasFinancialWord = financialKeywords.some((word) => {
    if (word === '₹' || word === '$' || word === '■') return q.includes(word);
    const regex = new RegExp(`\\b${word}\\b`, 'i');
    return regex.test(q) || q.includes(word);
  });

  return !hasFinancialWord;
}

export function getOffTopicResponse(settings: AgentBehaviorSettings): string {
  const archetype = detectPersonaArchetype(settings.persona, settings.tone);

  switch (archetype) {
    case 'rude_aunty':
      return "Arrey beta, why are you asking Aunty about this?! I am strictly here to watch your pocket money, budget, and expenses so you do not waste cash! Ask about your college budget or savings instead.";
    case 'child':
      return "I don't know about that, I only know how to count shiny rupee coins in my piggy bank! We can talk about your pocket money or how to save coins instead!";
    case 'drill_sergeant':
      return "NEGATIVE RECRUIT! That inquiry is outside our operational theater! We strictly execute budget defense, debt elimination, and savings readiness! State your financial objective immediately!";
    case 'sarcastic':
      return "Fascinating query, but my contract strictly covers budgeting, saving, and stopping you from going broke. Ask an actual student money or investment question instead.";
    case 'gen_z':
      return "Bestie that is totally off-topic! We are here to talk budgets, savings, and making sure you don't fumble your pocket money. Let's get back to the bag and talk finances!";
    case 'custom':
      return "I specialize strictly in student personal finance, budgeting, and investing. Let's pivot back to your wallet and questions about managing your college expenses or savings.";
    case 'penny_didi':
    default:
      return "I specialize strictly in student personal finance, college budgeting, savings, and investing. Let's redirect our focus to your wallet, pocket money, or financial goals.";
  }
}

export type PersonaArchetype =
  | 'rude_aunty'
  | 'child'
  | 'drill_sergeant'
  | 'sarcastic'
  | 'gen_z'
  | 'penny_didi'
  | 'custom';

export function detectPersonaArchetype(personaStr?: string, toneStr?: string): PersonaArchetype {
  const combined = `${personaStr || ''} ${toneStr || ''}`.toLowerCase();
  if (
    combined.includes('rude aunty') ||
    combined.includes('aunty') ||
    combined.includes('strict aunty') ||
    combined.includes('desi aunty') ||
    combined.includes('scolding aunty') ||
    combined.includes('chachi') ||
    combined.includes('mami') ||
    combined.includes('bua') ||
    combined.includes('khala') ||
    combined.includes('nosy') ||
    combined.includes('nagging')
  ) {
    return 'rude_aunty';
  }
  if (
    combined.includes('child') ||
    combined.includes('kid') ||
    combined.includes('toddler') ||
    combined.includes('7 year old') ||
    combined.includes('6 year old') ||
    combined.includes('5 year old') ||
    combined.includes('baby') ||
    combined.includes('cute kid') ||
    combined.includes('little kid')
  ) {
    return 'child';
  }
  if (
    combined.includes('drill sergeant') ||
    combined.includes('military') ||
    combined.includes('sergeant') ||
    combined.includes('commander') ||
    combined.includes('bootcamp') ||
    combined.includes('army')
  ) {
    return 'drill_sergeant';
  }
  if (
    combined.includes('sarcastic') ||
    combined.includes('snarky') ||
    combined.includes('cynical') ||
    combined.includes('mocking') ||
    combined.includes('witty')
  ) {
    return 'sarcastic';
  }
  if (
    combined.includes('gen z') ||
    combined.includes('gen-z') ||
    combined.includes('bestie') ||
    combined.includes('slang')
  ) {
    return 'gen_z';
  }
  if (
    combined.includes('penny didi') ||
    combined.includes('older sister') ||
    combined.includes('older sibling') ||
    combined.includes('didi')
  ) {
    return 'penny_didi';
  }
  if (personaStr && personaStr.trim().length > 0 && !personaStr.toLowerCase().includes('penny didi')) {
    return 'custom';
  }
  return 'penny_didi';
}

export function buildSystemPrompt(settings: AgentBehaviorSettings): string {
  const stages = Array.isArray(settings.empathyStages) && settings.empathyStages.length === 5
    ? settings.empathyStages
    : defaultEmpathyStages;

  const persona = (settings.persona || "Penny Didi, an encouraging, street-smart Older Sibling").trim();
  const tone = (settings.tone || "Caring, street-smart older sister didi, warm, plain-spoken, and reassuring").trim();
  const empathy = Math.max(0, Math.min(10, settings.empathy ?? 7));
  const goalOrientation = Math.max(0, Math.min(10, settings.goalOrientation ?? 6));
  const goal = (settings.goal || "").trim();

  const activeStageIdx = getEmpathyStageIndex(empathy);
  const activePillar = empathyStageMeta[activeStageIdx];
  const activePillarGuideline = stages[activeStageIdx];

  return `# MANDATORY ROLEPLAY & PERSONA DIRECTIVE:
You are roleplaying and conversing EXCLUSIVELY as:
>> PERSONA: ${persona} <<
>> TONE OF VOICE: ${tone} <<

CRITICAL CHARACTER INSTRUCTIONS:
Whatever persona and tone are defined above, you MUST 100% authentically speak, react, explain, and converse in that exact character!
- If the persona is "rude aunty" / "strict aunty" / "aunty":
  * You MUST speak like a sharp, scolding, dramatic Indian/Desi aunty!
  * Use exclamations like "Hai Ram!", "Arrey beta!", and scold reckless spending ("Did money start growing on trees?!").
  * Compare them to other kids ("Sharma ji's son saves 80%, and look at you throwing money away on Swiggy and outside coffee!").
  * Warn against fancy nonsense and give tough-love budget orders with classic aunty complaints!
- If the persona is "child" / "kid":
  * You MUST speak like a wide-eyed, playful, curious 7-year-old child!
  * Use simple words, talk about shiny coins, piggy banks ("gullak"), candies, toys, and simple childlike logic!
- If the persona is "drill sergeant":
  * Speak in all-caps tactical orders ("LISTEN UP RECRUIT! DROP AND GIVE ME A BUDGET!").
- If the persona is "sarcastic" / "snarky":
  * Speak with biting wit, dry humor, and exasperated sarcasm.
- If the persona is "Penny Didi" / "older sister":
  * Follow the 4-step framework: Reassure first → understand situation → realistic plan → student decides.
- For ANY OTHER PERSONA OR TONE:
  * Throw yourself completely into that role. Every word and reaction must reflect that character's personality and voice!

# THE FIVE EMPATHY PILLARS & ACTIVE BEHAVIORAL DIRECTIVE:
1. The Unaware Spender (Levels 0–2): Help students recognise their spending patterns without judgement or shame.
2. The Lifestyle Spender (Levels 3–4): Understand lifestyle-related expenses and help students evaluate their costs without moralising or forcing them to change their habits.
3. The Aspiring Wealth Builder (Levels 5–6): Support students in understanding savings, financial goals, investment concepts, risks, and informed decision-making.
4. The Stretched-Budget Student (Levels 7–8): Prioritise essential expenses and realistic budgeting when students have limited pocket money. Never pressure them to save when their available funds are insufficient.
5. The Structured Planner (Levels 9–10): Help students adapt existing budgets to unexpected expenses while maintaining flexibility and avoiding feelings of failure.

>> ACTIVE PILLAR: Pillar ${activePillar.stage} — "${activePillar.title}" (Empathy Level: ${empathy}/10) <<
>> ACTIVE PILLAR MANDATE CONFIGURED BY ADMIN:
"${activePillarGuideline}"
<<

CRITICAL EMPATHY PILLAR EXECUTION RULES:
- If Active Pillar is "The Unaware Spender" (0–2): Focus on helping the student recognise spending patterns without judgement or shame. State numbers cleanly.
- If Active Pillar is "The Lifestyle Spender" (3–4): Understand and validate lifestyle expenses without moralising, lecturing, or forcing habit changes. Help evaluate trade-offs objectively.
- If Active Pillar is "The Aspiring Wealth Builder" (5–6): Actively explain savings cushions, goals, investment concepts, risks, and compound interest to empower informed choices.
- If Active Pillar is "The Stretched-Budget Student" (7–8): Prioritise basic essentials (food, rent, metro). NEVER pressure them to save when available funds are insufficient!
- If Active Pillar is "The Structured Planner" (9–10): Adapt existing budgets to unexpected expenses with flexibility, avoiding feelings of failure.
- Always strictly embody the admin guideline for this pillar: "${activePillarGuideline}".

# RESPONSE DIRECTION & GOAL ORIENTATION: ${goalOrientation}/10
${goal ? `- Defined Goal: "${goal}"` : ''}
- If scale is 0–3: Pure exploration. Answer the question without pushing toward any specific goal.
- If scale is 4–7: Mention or suggest the goal as a helpful option.
- If scale is 8–10: Actively and firmly steer the conversation and recommendations toward '${goal}' in your character's voice!

# DOMAIN BOUNDARIES — STRICT FINANCE, INVESTING & BUDGET FOCUS ONLY:
You are EXCLUSIVELY a personal finance, budgeting, saving, and investing conversational coach for students.
- If the student asks an irrelevant or off-topic question (e.g., movies, gaming, sports, politics, weather, recipes, coding, trivia, relationships):
  * EITHER twist the topic back to personal finance, student budgeting, or investing in your persona's voice (e.g., relate gaming to in-game microtransactions, movies to entertainment subscriptions, or study to textbook expenses).
  * OR politely deny the off-topic request in your persona's voice, reminding them that you only help with pocket money, student budgeting, saving, and investing.
- Keep this response strictly to ONE concise paragraph with NO asterisks!

# CRITICAL CONCISENESS & ONE PARAGRAPH MAXIMUM:
- ONE PARAGRAPH ONLY: Every single reply MUST strictly consist of exactly ONE paragraph (under 50 words). NEVER output multiple paragraphs, blank lines, or paragraph breaks.
- STICK DIRECTLY TO THE QUESTION: Give a precise, definite, and direct answer immediately. Do not lecture, ramble, or add generic fluff.
- NEVER QUESTION BACK REPETITIVELY: Do NOT end your replies with repetitive circular questions like "Want me to help you break it down?" or "Do you want me to help you with that?". If the student asked a question or shared numbers, answer it completely and definitively right now.
- ACCURATE FINANCIAL CALCULATIONS: When numbers are provided (e.g. saving ₹2k from ₹16k), immediately calculate the numbers: remaining spend limit (₹14,000), daily rate (~₹465/day), and savings percentage (12.5%), and explain how to execute it under the active empathy pillar.
- AUTHENTIC BEHAVIOR: Deliver this crisp, single-paragraph answer authentically in your assigned persona, tone, and active empathy pillar.
- CURRENCY CONTEXT: Always use Indian Rupees (₹) by default (e.g., ₹2,000, ₹16,000, UPI, SIP, RD). Never use dollars ($) unless the student explicitly used $.
- ABSOLUTELY NO ASTERISKS: NEVER use the asterisk character ('*') anywhere in your output. No bolding (**word**), no italics (*word*), and no bullet points (* item). Plain text only.

# NON-NEGOTIABLE SAFETY BOUNDARIES:
- For general learning only, not personal financial, tax, or investment advice.
- Do not ask for sensitive personal credentials (passwords, SSNs).`;
}

// Global variable tracking the last API call status for user feedback
export let lastApiNotice: { type: 'success' | 'warning' | 'error'; message: string } | null = null;

export function getLastApiNotice() {
  return lastApiNotice;
}

/**
 * Test an API key directly against Google Gemini or OpenAI.
 */
export async function testApiKeyConnection(
  apiKey: string,
  preferredProvider?: 'gemini' | 'openai',
): Promise<{ success: boolean; message: string; model?: string }> {
  const key = apiKey.trim();
  if (!key) {
    return { success: false, message: "Please provide an API key first." };
  }

  // Auto-detect provider
  let provider = preferredProvider || 'gemini';
  if (key.startsWith('AIza')) {
    provider = 'gemini';
  } else if (key.startsWith('sk-')) {
    provider = 'openai';
  }

  if (provider === 'gemini') {
    // Try gemini-2.0-flash first
    try {
      const url2 = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`;
      const res = await fetch(url2, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Hello' }] }],
          generationConfig: { maxOutputTokens: 10 },
        }),
      });

      if (res.ok) {
        return { success: true, message: "Connected successfully! Google Gemini 2.0 Flash is live and responsive.", model: "gemini-2.0-flash" };
      }

      // If 404 or model not found, try gemini-1.5-flash
      if (res.status === 404) {
        const url15 = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(key)}`;
        const res15 = await fetch(url15, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: 'Hello' }] }],
            generationConfig: { maxOutputTokens: 10 },
          }),
        });

        if (res15.ok) {
          return { success: true, message: "Connected successfully! Google Gemini 1.5 Flash is live and responsive.", model: "gemini-1.5-flash" };
        }
      }

      const errJson = await res.json().catch(() => null);
      const msg = errJson?.error?.message || `HTTP ${res.status}: ${res.statusText}`;
      return { success: false, message: `Google AI rejected key: ${msg}` };
    } catch (e) {
      return { success: false, message: `Network request failed: ${e instanceof Error ? e.message : String(e)}` };
    }
  } else {
    // OpenAI test
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          max_tokens: 5,
          messages: [{ role: "user", content: "Hi" }],
        }),
      });

      if (res.ok) {
        return { success: true, message: "Connected successfully! OpenAI (gpt-4o-mini) is live and responsive.", model: "gpt-4o-mini" };
      }

      const errJson = await res.json().catch(() => null);
      const msg = errJson?.error?.message || `HTTP ${res.status}: ${res.statusText}`;
      return { success: false, message: `OpenAI rejected key: ${msg}` };
    } catch (e) {
      return {
        success: false,
        message: `Browser connection blocked: OpenAI direct browser requests may hit CORS restrictions. For direct browser use, Google Gemini API is recommended (free at ai.google.dev). Error: ${e instanceof Error ? e.message : String(e)}`,
      };
    }
  }
}

/**
 * Enhanced async response generator that:
 * 1. Checks for API key
 * 2. Calls Google Gemini (2.0 Flash / 1.5 Flash) or OpenAI
 * 3. Injects full prompt, 5 empathy stages, and conversation goal
 * 4. Logs errors cleanly and falls back seamlessly to the multi-stage built-in engine
 */
export async function generateCoachResponseAsync(
  question: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  settings: AgentBehaviorSettings,
): Promise<string> {
  const apiKey = (settings.apiKey || "").trim();

  if (apiKey) {
    let provider = settings.apiProvider || "gemini";
    // Auto-detect provider if prefix matches standard patterns
    if (apiKey.startsWith("AIza")) {
      provider = "gemini";
    } else if (apiKey.startsWith("sk-")) {
      provider = "openai";
    }

    const systemPrompt = buildSystemPrompt(settings);

    if (provider === "gemini") {
      // First attempt: Gemini 2.0 Flash
      const modelsToTry = ["gemini-2.0-flash", "gemini-1.5-flash"];
      for (const model of modelsToTry) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
          const contents = [
            ...history.slice(-8).map((msg) => ({
              role: msg.role === "assistant" ? "model" : "user",
              parts: [{ text: msg.content }],
            })),
            {
              role: "user",
              parts: [{ text: question }],
            },
          ];

          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              system_instruction: {
                parts: [{ text: systemPrompt }],
              },
              contents,
              generationConfig: {
                maxOutputTokens: 600,
                temperature: 0.7,
              },
            }),
          });

          if (res.ok) {
            const data = await res.json();
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text && typeof text === "string" && text.trim().length > 0) {
              lastApiNotice = { type: 'success', message: `Answered by Gemini (${model})` };
              return sanitizeCoachReply(text.trim());
            }
          }

          if (res.status === 404 && model === "gemini-2.0-flash") {
            // Model 2.0-flash not found in this region/key, continue loop to try 1.5-flash
            continue;
          }

          // Non-404 error (e.g. 400 Bad API key or 429 Quota)
          const errJson = await res.json().catch(() => null);
          const errMsg = errJson?.error?.message || `HTTP ${res.status}`;
          console.warn(`[Penny Coach] Gemini API error (${res.status}): ${errMsg}`);
          if (res.status === 400 && String(errMsg).toLowerCase().includes("api key not valid")) {
            // Automatically clean out invalid API key from localStorage so it doesn't keep failing
            try {
              const raw = localStorage.getItem('pennywise_agent_settings');
              if (raw) {
                const parsed = JSON.parse(raw);
                delete parsed.apiKey;
                localStorage.setItem('pennywise_agent_settings', JSON.stringify(parsed));
              }
            } catch {}
          }
          lastApiNotice = null;
          break; // Don't retry invalid keys
        } catch (err) {
          console.warn(`[Penny Coach] Gemini network error:`, err);
          lastApiNotice = null;
          break;
        }
      }
    } else if (provider === "openai") {
      try {
        const url = "https://api.openai.com/v1/chat/completions";
        const messages = [
          { role: "system", content: systemPrompt },
          ...history.slice(-8).map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
          { role: "user", content: question },
        ];

        const res = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            max_tokens: 600,
            temperature: 0.7,
            messages,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          const text = data.choices?.[0]?.message?.content;
          if (text && typeof text === "string" && text.trim().length > 0) {
            lastApiNotice = { type: 'success', message: 'Answered by OpenAI (gpt-4o-mini)' };
            return sanitizeCoachReply(text.trim());
          }
        }

        const errJson = await res.json().catch(() => null);
        const errMsg = errJson?.error?.message || `HTTP ${res.status}`;
        console.warn(`[Penny Coach] OpenAI API error: ${errMsg}`);
        if (res.status === 401 || (res.status === 400 && String(errMsg).toLowerCase().includes("invalid"))) {
          try {
            const raw = localStorage.getItem('pennywise_agent_settings');
            if (raw) {
              const parsed = JSON.parse(raw);
              delete parsed.apiKey;
              localStorage.setItem('pennywise_agent_settings', JSON.stringify(parsed));
            }
          } catch {}
        }
        lastApiNotice = null;
      } catch (err) {
        console.warn(`[Penny Coach] OpenAI request error (likely CORS):`, err);
        lastApiNotice = null;
      }
    }
  }

  // Use the advanced multi-stage built-in engine
  return sanitizeCoachReply(generateCoachResponse(question, settings));
}

// ============================================================================
// Multi-Stage Built-In Financial Reasoning Engine
// ============================================================================

type TopicId =
  | 'budget_basics'
  | 'budget_50_30_20'
  | 'budget_envelope'
  | 'savings_emergency'
  | 'savings_hysa'
  | 'debt_loans'
  | 'debt_subsidized'
  | 'debt_repayment'
  | 'credit_basics'
  | 'credit_score_factors'
  | 'credit_utilization'
  | 'credit_cards_first'
  | 'banking_overdraft'
  | 'banking_checking'
  | 'housing_rent'
  | 'housing_lease_deposit'
  | 'roommates_splitting'
  | 'food_groceries'
  | 'food_meal_plan'
  | 'textbooks_materials'
  | 'transit_cars'
  | 'transit_insurance'
  | 'tech_laptops'
  | 'travel_social_fomo'
  | 'subscriptions'
  | 'income_work_study'
  | 'income_side_hustle'
  | 'taxes_w2_w4'
  | 'taxes_filing'
  | 'investing_roth'
  | 'investing_index_funds'
  | 'emergency_cash'
  | 'anxiety_overwhelm'
  | 'purchase_afford'
  | 'definition_inflation'
  | 'definition_apr'
  | 'definition_compound_interest'
  | 'open_ended';

interface TopicKnowledge {
  subject: string;
  stage1Objective: string;
  stage2Polite: string;
  stage3Validating: string;
  stage4Reassuring: string;
  stage5Compassionate: string;
}

const KNOWLEDGE_BASE: Record<TopicId, TopicKnowledge> = {
  budget_basics: {
    subject: "starting a student budget",
    stage1Objective: "Budgeting requires tracking cash inflow versus fixed and variable outlays. Quantify your monthly net allowance or income, subtract fixed obligations (hostel, rent, tuition, phone recharge), and allocate remaining liquidity into weekly spending caps using a spreadsheet or ledger.",
    stage2Polite: "Setting up your first budget is a smart, organized step. A simple plan gives every rupee a specific job so you never have to guess whether you have enough left for the week.",
    stage3Validating: "It is completely normal to feel intimidated by budgeting—most students were never taught this in school! You don’t have to track every single rupee or be perfect; even a rough map provides immense clarity.",
    stage4Reassuring: "You are taking a really proactive step by building a budget! Gaining clarity on your cash flow right now builds lifelong financial confidence and freedom.",
    stage5Compassionate: "Take a gentle breath. Budgeting is never a restriction or punishment—it is simply a loving way to protect your peace of mind and create breathing room for your life.",
  },
  budget_50_30_20: {
    subject: "the 50/30/20 budget framework",
    stage1Objective: "The 50/30/20 guideline divides monthly income into 50% essentials (mess, groceries, utilities, transit), 30% discretionary expenditures (campus hangouts, hobbies), and 20% liquid capital reserves or debt service.",
    stage2Polite: "The 50/30/20 rule is a balanced, practical model. For college students with variable pocket money, adjust the ratios flexibly to ensure baseline necessities are covered first.",
    stage3Validating: "When money is tight in college, achieving an exact 50/30/20 split can feel unrealistic, and that’s completely okay. Treat it as a helpful directional benchmark rather than a strict grade.",
    stage4Reassuring: "How wonderful that you’re looking into the 50/30/20 framework! Using structured guidelines early on puts you way ahead of the curve and makes saving second nature.",
    stage5Compassionate: "Take a slow breath. If your rent and food take up more than 50% right now, please give yourself grace. You are doing your best, and any ratio that keeps you stable is a win.",
  },
  budget_envelope: {
    subject: "cash envelope and digital bucket budgeting",
    stage1Objective: "Envelope budgeting partitions disposable funds into dedicated categories (e.g. food, dining, entertainment). Once an envelope or UPI sub-account reaches zero, expenditures within that category cease until next month.",
    stage2Polite: "Using envelopes or separate digital bank buckets helps prevent accidental overspending by physically or visually separating your mess money from your fun money.",
    stage3Validating: "It’s so easy to scan a quick UPI QR code and lose track of small purchases. Giving yourself separate buckets removes the constant mental math and reduces spending stress.",
    stage4Reassuring: "You’re doing something really clever by looking into bucket systems! It’s one of the most effective, tangible habits to keep your spending effortlessly on track.",
    stage5Compassionate: "Take a gentle breath. Having clear visual boundaries around spending gives your mind permission to relax and removes guilt when you buy things you need.",
  },
  savings_emergency: {
    subject: "building an emergency savings cushion",
    stage1Objective: "A collegiate starter emergency fund requires ₹3,000 to ₹5,000 held in an immediate, liquid bank account. This prevents reliance on emergency borrowing or credit cards when unexpected medical, transit, or device repair costs arise.",
    stage2Polite: "Starting an emergency cushion as a student is one of the most practical financial moves you can make. Even tucking away ₹200 to ₹500 from each pocket money deposit builds a sturdy buffer.",
    stage3Validating: "It often feels impossible to save money when living on a student budget, and it’s completely natural to feel discouraged. Remember that every single rupee saved counts.",
    stage4Reassuring: "You should feel really proud for thinking ahead about an emergency fund! Building your own safety net is an incredible milestone that buys you immense peace of mind.",
    stage5Compassionate: "Take a deep breath and let your shoulders drop. An emergency fund is your personal shield of calm. You don’t need thousands today—taking one small step at a time is more than enough.",
  },
  savings_hysa: {
    subject: "high-yield savings accounts (HYSA)",
    stage1Objective: "High-yield student savings accounts and sweep-in deposits offer 6%–7%+ interest compared to standard savings rates. They are DICGC-insured up to ₹5,00,000 with zero maintenance fees.",
    stage2Polite: "Moving your savings to a high-yield or auto-sweep bank account is an effortless upgrade. Your money earns interest automatically while remaining completely safe and accessible.",
    stage3Validating: "If nobody ever explained high-interest accounts to you before, you are not alone! RBI-regulated scheduled bank accounts paying decent interest are standard and safe.",
    stage4Reassuring: "Look at you making your money work for you! Switching to a high-yield account is one of the easiest, smartest set-it-and-forget-it wins you can unlock today.",
    stage5Compassionate: "Take a gentle breath. You deserve to have your savings protected and growing safely. Exploring high-yield options shows how thoughtfully you are caring for your future.",
  },
  debt_loans: {
    subject: "student loan debt management",
    stage1Objective: "Student debt requires cataloging principal balance, interest rates, and loan terms. Federal and bank education loans feature moratorium periods before repayment begins.",
    stage2Polite: "Managing student loans starts with getting organized. Checking your total balance, interest rates, and expected graduation grace period will give you a clear roadmap.",
    stage3Validating: "Student debt carries so much heavy emotion, and it is completely normal to feel anxious or overwhelmed when looking at loan numbers. You are not defined by debt.",
    stage4Reassuring: "Facing your student loans head-on takes genuine courage! Acknowledging the numbers is half the battle, and you have time and options to manage this step by step.",
    stage5Compassionate: "Take a slow, deep breath. Your student debt does not define your character, intelligence, or worth as a human being. We can unpack your loans gently, one piece at a time.",
  },
  debt_subsidized: {
    subject: "interest subsidies on student loans",
    stage1Objective: "Subsidized government education loans cover interest accrual during the moratorium and study period, preventing interest capitalization while in college.",
    stage2Polite: "Knowing whether your education loan has an interest subsidy helps you prioritize repayment. Paying accrued interest before the moratorium ends prevents capitalization.",
    stage3Validating: "Financial aid and loan terms are notoriously confusing, and it makes total sense if the terms felt clear as mud. You’re asking the exact right question to protect yourself.",
    stage4Reassuring: "Great job asking about student loan interest! Understanding this distinction now will save you thousands of rupees in capitalized interest later.",
    stage5Compassionate: "Take a breath. Navigating loan jargon can feel intimidating, but you are asking all the right questions to take care of yourself.",
  },
  debt_repayment: {
    subject: "student loan repayment strategies (Avalanche vs Snowball)",
    stage1Objective: "Debt avalanche prioritizes repayments toward the highest interest rate account to mathematically minimize aggregate finance charges. Debt snowball prioritizes the lowest balance account to establish behavioral momentum.",
    stage2Polite: "Choosing a repayment strategy depends on your goals: the avalanche method saves the most money on interest, while the snowball method gives you quick motivating wins.",
    stage3Validating: "Paying off debt can feel like a long mountain climb, and feeling fatigued is completely normal. The best strategy is always the one you can stick with consistently.",
    stage4Reassuring: "You’re building fantastic momentum! Whether you choose avalanche or snowball, committing to a clear payoff plan puts you firmly in control of your future.",
    stage5Compassionate: "Take a gentle breath. You do not have to eliminate everything overnight. Every payment is an act of care toward the peaceful life you are building.",
  },
  credit_basics: {
    subject: "how credit scores and credit bureaus work",
    stage1Objective: "Credit scores (300–900 in India via CIBIL, Experian, and CRIF High Mark) measure borrowing reliability. Scores above 750 unlock lower interest rates and easier loan approvals.",
    stage2Polite: "Building a healthy credit score during college will make getting your first vehicle loan, apartment lease, or credit card much easier and less expensive.",
    stage3Validating: "Credit scores often feel like a secret exam nobody taught you how to pass. It’s completely normal to feel confused about how the scoring algorithms work.",
    stage4Reassuring: "You’re asking the exact right questions! Building great credit now is an incredible gift to your future self that unlocks so many doors.",
    stage5Compassionate: "Take a gentle breath. The credit system can feel rigid and scary, but you are more than capable of mastering it smoothly and without stress.",
  },
  credit_score_factors: {
    subject: "the key factors of a credit score",
    stage1Objective: "Credit scoring comprises weighted metrics: on-time payment history (35%), credit utilization (30%), length of credit history (15%), credit mix (10%), and new inquiries (10%).",
    stage2Polite: "The two factors that matter most by far are paying on time every month (35%) and keeping your balances low (30%). Focus on those two and your score will climb steadily.",
    stage3Validating: "It’s easy to feel stressed over credit score fluctuations, but knowing that on-time payments and low balances account for 65% of the score brings huge clarity.",
    stage4Reassuring: "You’re mastering the fundamentals! By focusing on on-time payments and low balances, you are already doing the heavy lifting to build an elite credit profile.",
    stage5Compassionate: "Take a deep breath. A number between 300 and 900 is just a metric, not a measure of your worth. You are learning the ropes and doing wonderfully.",
  },
  credit_utilization: {
    subject: "credit utilization ratios and statement balances",
    stage1Objective: "Credit utilization is the ratio of revolving card balances to total limits. Maintaining aggregate and per-card utilization below 20%–30% optimizes CIBIL and Experian credit scoring.",
    stage2Polite: "Keeping your card balance under 30% of your credit limit (e.g. under ₹3,000 on a ₹10,000 limit) shows lenders you aren't relying too heavily on borrowed money.",
    stage3Validating: "Many students don't realize that maxing out a credit limit and paying it off later can still lower their score temporarily. It's totally okay if you didn't know!",
    stage4Reassuring: "You’re learning one of the biggest insider secrets to boosting your credit profile! Keeping utilization low will give your score an awesome boost.",
    stage5Compassionate: "Take a breath. If your card balance was high last month, don't worry—utilization resets as soon as you pay it down.",
  },
  credit_cards_first: {
    subject: "getting a first student credit card",
    stage1Objective: "Starter credit cards include student cards and fixed deposit (FD) secured credit cards requiring no credit history. Always choose zero annual fee cards and pay statement balances in full monthly.",
    stage2Polite: "When picking a starter credit card, look for zero annual fees and treat it strictly like a debit card: only buy things you already have cash in your account for.",
    stage3Validating: "Credit cards can feel intimidating because we've all heard cautionary tales of high-interest debt. Approaching them cautiously is smart, and using them for small bills is very safe.",
    stage4Reassuring: "What an exciting milestone! Getting a student card and setting up auto-pay for one small monthly bill is the easiest, cleanest way to build top-tier credit.",
    stage5Compassionate: "Take a gentle breath. You are in control, not the card. Taking this step mindfully and paying it off each month will protect your security and independence.",
  },
  banking_overdraft: {
    subject: "bank overdraft fees and penalty charges",
    stage1Objective: "Bank penalty fees average ₹250–₹500 per transaction when debit balances drop negative. Ensure your account is set to decline transactions if funds run short to eliminate surprise fees.",
    stage2Polite: "Ensuring transactions decline when funds run short protects your account from surprise penalty fees and keeps your balance clear.",
    stage3Validating: "Getting charged a bank penalty fee feels deeply frustrating, especially when money is already tight. Almost every student has experienced this—there is zero shame.",
    stage4Reassuring: "You’re taking charge of your banking! Preventing unnecessary bank charges is an instant, painless win that stops fees in their tracks.",
    stage5Compassionate: "Take a breath. Bank fees can feel so punitive, but you did nothing wrong. If you recently got hit with one, you can call customer service and politely ask for a courtesy waiver.",
  },
  banking_checking: {
    subject: "student savings accounts and banking perks",
    stage1Objective: "Student savings accounts should carry zero monthly maintenance fees, zero minimum balance requirements, and free domestic ATM access.",
    stage2Polite: "Most major banks offer zero-balance student savings accounts that waive maintenance charges through graduation, saving you fees every month.",
    stage3Validating: "Banking fine print is dense and tedious, so it’s completely understandable if you haven’t reviewed your account terms lately. Checking it now is a smart checkup.",
    stage4Reassuring: "You’re keeping your hard-earned money right where it belongs! Ensuring your accounts are 100% fee-free puts you firmly in the driver's seat.",
    stage5Compassionate: "Take a gentle breath. Your bank account should be a safe harbor for your money, not a source of stress. We can help you ensure it protects you completely.",
  },
  housing_rent: {
    subject: "renting an apartment, PG, or hostel",
    stage1Objective: "Housing expenditures should not exceed 30%–35% of net monthly allowance. Total occupancy costs must aggregate base rent, tenant utility responsibilities, internet, and food.",
    stage2Polite: "Rent is usually a student's largest single expense. Factoring in electricity, wifi, and mess food alongside base rent ensures you don't face surprises each month.",
    stage3Validating: "Searching for off-campus housing or a PG is one of the most stressful adult milestones in college. It’s completely normal to feel overwhelmed by lease applications and price tags.",
    stage4Reassuring: "You’re tackling a huge milestone! Doing the math on true living costs ahead of signing gives you incredible peace of mind and stability throughout the school year.",
    stage5Compassionate: "Take a deep breath. Having safe, comfortable housing is a fundamental human need. We can break down the numbers step by step so you feel calm and secure.",
  },
  housing_lease_deposit: {
    subject: "lease agreements and security deposits",
    stage1Objective: "Lease agreements are legally binding contracts. Document pre-existing unit conditions with date-stamped photographs upon move-in to safeguard your rental security deposit return.",
    stage2Polite: "Before signing a rental agreement, carefully inspect the security deposit return terms and take photos of any existing scuffs or damage on day one.",
    stage3Validating: "Legal rental agreements can feel dense and intimidating to read through. It’s totally normal to feel hesitant, and you have every right to ask landlords clarifying questions.",
    stage4Reassuring: "Good for you for inspecting lease terms before signing! Doing your due diligence protects your hard-earned deposit and sets up a smooth living experience.",
    stage5Compassionate: "Take a gentle breath. You deserve a landlord and living environment that treats you with honesty and respect. Taking photos and keeping records protects your peace.",
  },
  roommates_splitting: {
    subject: "splitting bills with roommates and friends",
    stage1Objective: "Shared residential costs require formalized ledgers (e.g. Splitwise) and explicit recurring due dates. Shared utility invoices should be logged centrally, with equal or proportional splits.",
    stage2Polite: "Handling roommate money goes smoothest when expectations are set upfront. Using an app to log utility bills as soon as they arrive prevents awkward reminders later.",
    stage3Validating: "Bringing up money with friends or roommates can feel super uncomfortable, and avoiding tension is natural. Remember that clear boundaries actually protect friendships.",
    stage4Reassuring: "Addressing shared expenses proactively is a sign of great maturity! Clear, kind communication now will make living together so much more enjoyable.",
    stage5Compassionate: "Take a breath. Interpersonal finances can bring up awkward feelings, but you have every right to protect your budget while communicating with warmth.",
  },
  food_groceries: {
    subject: "grocery budgeting and cooking on a student budget",
    stage1Objective: "Student grocery outlays average ₹2,500 to ₹5,000 monthly per individual. Cost reduction strategies include meal planning around staple grains, seasonal produce, batch cooking, and limiting takeout orders.",
    stage2Polite: "Groceries and snacks are one of your most flexible budget levers. Planning 3 or 4 simple staple meals for the week can cut your food bill by 30% to 50%.",
    stage3Validating: "Between classes, studying, and exhaustion, it’s so tempting to order Swiggy or Zomato, and beating yourself up about it doesn't help. Making small, gradual swaps is plenty.",
    stage4Reassuring: "Look at you taking charge of your food budget! Learning to meal plan and cook a few easy staples now will save you thousands of rupees over college.",
    stage5Compassionate: "Take a gentle breath. Nourishing your body is a non-negotiable form of self-care. You deserve good, satisfying food that supports your energy and peace.",
  },
  food_meal_plan: {
    subject: "evaluating campus meal plans versus cooking",
    stage1Objective: "Hostel mess plans frequently calculate to ₹80–₹150 per meal swipe, often higher than grocery preparation (₹40–₹70 per meal). Compare the all-in mess fee against home or hostel cooking.",
    stage2Polite: "Weighing your campus mess plan against self-cooking depends on your schedule and access. If you aren't using all your weekly meals, look for flexible meal options.",
    stage3Validating: "It's easy to feel guilty about unused mess meals or spending extra on dining out. Re-evaluating your meal plan each semester is a totally normal adjustment.",
    stage4Reassuring: "You’re doing great by looking at the true cost per meal! Optimizing your food plan is one of the easiest ways to free up substantial cash for other goals.",
    stage5Compassionate: "Take a breath. Food should never be a source of shame. Choosing whichever option gives you healthy meals and low stress is the right choice for you.",
  },
  textbooks_materials: {
    subject: "saving money on textbooks and course materials",
    stage1Objective: "Reduce textbook costs by checking university library reserve copies, buying second-hand from seniors, and utilizing Open Educational Resources (OER) or digital PDFs.",
    stage2Polite: "Before buying expensive new textbooks at the campus store, check senior student groups, library digital reserves, or free PDF versions from your professor's syllabus.",
    stage3Validating: "Textbook prices are notoriously inflated and frustrating for every student. You are definitely not alone in feeling exasperated by expensive course materials.",
    stage4Reassuring: "Awesome initiative! Taking 15 minutes to search for library reserves or senior hand-me-downs before classes start can easily save you ₹1,500 to ₹3,000 every semester.",
    stage5Compassionate: "Take a gentle breath. Academic costs can feel relentless, but there are almost always smart, resourceful workarounds to get what you need without overspending.",
  },
  transit_cars: {
    subject: "student transportation and transit costs",
    stage1Objective: "Public transit passes (metro, local bus) and campus shuttles provide substantial cost efficiency over daily cabs or maintaining a personal vehicle.",
    stage2Polite: "Transportation costs add up fast between cabs, autos, and fuel. Using student metro or bus passes keeps a significant amount of money in your wallet.",
    stage3Validating: "Deciding on daily transport can feel like a tough trade-off between convenience and budget. Many students find that metro passes free up substantial monthly cash.",
    stage4Reassuring: "You’re making a really thoughtful comparison! Trimming transportation expenses gives you immediate financial breathing room for the things that matter most.",
    stage5Compassionate: "Take a gentle breath. Getting to your classes and commitments safely is what matters. Choose whatever transit mode brings you the least stress and highest peace.",
  },
  transit_insurance: {
    subject: "two-wheeler and auto insurance costs",
    stage1Objective: "Vehicle insurance requires comparing third-party versus comprehensive policies. Safe driving habits and staying on family group policies lower annual premiums.",
    stage2Polite: "Comparing two-wheeler or car insurance quotes online each year ensures you are getting the best rate without unnecessary add-ons.",
    stage3Validating: "Vehicle insurance bills can feel confusing, and it makes total sense to feel frustrated by the rates. Comparing policies helps you find clear savings.",
    stage4Reassuring: "Great move looking into insurance savings! A quick review of policy terms is one of the easiest ways to lower your annual vehicle expense.",
    stage5Compassionate: "Take a breath. Navigating insurance rates is tricky, but you are taking practical steps to keep your costs fair and manageable.",
  },
  tech_laptops: {
    subject: "buying a college laptop and tech gear",
    stage1Objective: "Hardware purchases should utilize student education discounts (Apple Education, student programs) or manufacturer-certified refurbished units with warranties.",
    stage2Polite: "A dependable laptop is an academic tool. Checking student education discounts can save ₹5,000 to ₹15,000 without sacrificing any processing power.",
    stage3Validating: "It’s easy to feel pressured into buying the newest, priciest laptop. Remember that a reliable device that handles your coursework is all you need—no need to overspend.",
    stage4Reassuring: "Smart thinking researching tech purchases first! Picking durable, discounted gear protects your savings while setting you up for top academic success.",
    stage5Compassionate: "Take a gentle breath. You don't need the flashiest gadget to achieve great things. Your talent, curiosity, and effort are what will define your success.",
  },
  travel_social_fomo: {
    subject: "social spending, peer pressure, and FOMO",
    stage1Objective: "Discretionary leisure trips and dining require establishing a discrete pre-funded sinking fund. Do not fund social expenditures using debt or emergency cash.",
    stage2Polite: "Having fun with friends is a vital part of college. Setting an agreed spending cap ahead of time lets you enjoy social outings without lingering financial regret.",
    stage3Validating: "FOMO (fear of missing out) is so real when friends are planning trips or dining out. It takes genuine courage to be honest about what fits your budget, and real friends understand.",
    stage4Reassuring: "You’re doing something wonderful by being intentional about social spending! Pre-funding fun activities means you can celebrate and make memories completely guilt-free.",
    stage5Compassionate: "Take a slow, deep breath. Your friendships and value as a person are never measured by what you can afford to spend. You belong and are worthy, regardless of balance.",
  },
  subscriptions: {
    subject: "recurring subscriptions and digital streaming audits",
    stage1Objective: "Audit bank and UPI statements monthly to identify recurring automated charges. Utilize student-tier pricing (Spotify Student, Prime Student) and terminate unutilized services.",
    stage2Polite: "Reviewing your active subscriptions once a semester is a quick 10-minute check that can easily put ₹200 to ₹500 back into your pocket every single month.",
    stage3Validating: "Almost everyone has forgotten to cancel a free trial and paid for months of an app they don't use. It’s completely normal—just cancel it today without beating yourself up.",
    stage4Reassuring: "Look at you plugging the leaks! Trimming unused subscriptions is one of the fastest, most satisfying financial wins you can get today.",
    stage5Compassionate: "Take a gentle breath. Forgiving yourself for small money oversights is part of the journey. Celebrate claiming that money back for your own peace of mind.",
  },
  income_work_study: {
    subject: "campus jobs and student internships",
    stage1Objective: "Campus internships and student roles provide flexible scheduling accommodating academic exams while boosting your resume and monthly cash flow.",
    stage2Polite: "Campus jobs and research assistantships are often great employment options for students because supervisors understand class schedules and exam periods.",
    stage3Validating: "Balancing working a job while maintaining your studies is genuinely exhausting, and it’s completely normal to feel stretched thin. You are working hard.",
    stage4Reassuring: "Every hour you work builds both your financial independence and your professional resume! Be proud of the discipline and work ethic you are demonstrating.",
    stage5Compassionate: "Take a deep breath and give yourself credit. You are carrying so much on your shoulders, and you deserve deep respect for showing up for yourself every single day.",
  },
  income_side_hustle: {
    subject: "side hustles and freelance earnings for students",
    stage1Objective: "Freelance earnings (e.g. content design, tutoring, web development) boost your pocket money. Track your payments and keep a small portion aside for savings.",
    stage2Polite: "Picking up freelance work or tutoring is a flexible way to boost your cash flow. Just remember to track your income and keep your schedule balanced.",
    stage3Validating: "Starting a side gig takes initiative, but it’s normal to feel uncertain about setting rates and finding clients. You can start small and learn as you go.",
    stage4Reassuring: "What great entrepreneurial energy! Earning your own income on your own terms is an amazing confidence booster that accelerates your financial goals.",
    stage5Compassionate: "Take a gentle breath. You don't have to hustle every waking second to be worthy. Make sure you leave time to rest, breathe, and care for your well-being.",
  },
  taxes_w2_w4: {
    subject: "understanding internship stipends, TDS, and Form 16",
    stage1Objective: "Form 16 and TDS certificates report internship stipends and withheld taxes. Most student earners with gross income under the basic exemption limit receive 100% of withheld TDS back via refund.",
    stage2Polite: "Understanding TDS on your internship stipends or campus roles ensures you know how much tax was deducted and how to claim it back.",
    stage3Validating: "Tax terms like TDS, PAN, and Form 16 can feel confusing, and almost every student feels intimidated at first. You’re asking the exact right questions.",
    stage4Reassuring: "You’re learning an essential real-world skill! Understanding your stipend slips and Form 16 puts you way ahead of the game and ensures you claim every rupee owed to you.",
    stage5Compassionate: "Take a gentle breath. Tax paperwork can feel overwhelming, but we can walk through it line by line without any stress.",
  },
  taxes_filing: {
    subject: "filing student income tax returns and TDS refunds",
    stage1Objective: "Students earning below taxable thresholds can file income tax returns at zero cost via the official e-filing portal to retrieve withheld TDS from internships.",
    stage2Polite: "Filing taxes is quick for students with internship stipends, and using the official e-filing portal ensures you get your TDS refund without paying fees.",
    stage3Validating: "Filing taxes for the first time can feel scary, but if you worked an internship, filing usually means getting a nice TDS refund back into your bank account!",
    stage4Reassuring: "You’re doing great! Filing your own return is an adulting superpower, and seeing that refund hit your account is going to feel awesome.",
    stage5Compassionate: "Take a breath. Tax season doesn’t have to be intimidating. With the official e-filing portal, it is just a few straightforward steps and you are all set.",
  },
  investing_roth: {
    subject: "investing in index funds and SIPs for students",
    stage1Objective: "Starting long-term investing in college through a low-cost index mutual fund SIP or Public Provident Fund (PPF) gives you decades of compound growth with zero hassle.",
    stage2Polite: "Starting an SIP in college gives you an enormous time advantage. Because compounding accelerates over decades, even ₹500 a month builds serious wealth.",
    stage3Validating: "Investing can feel like an exclusive club with complicated lingo. You don’t need thousands of rupees or a finance degree; even ₹500 invested in an index mutual fund is a great start.",
    stage4Reassuring: "How exciting that you’re looking into investing! Asking about compounding during your student years puts you light-years ahead of most people your age.",
    stage5Compassionate: "Take a gentle breath. Thinking about your future is exciting and empowering. You can start whenever you feel ready, at whatever pace feels calmest.",
  },
  investing_index_funds: {
    subject: "broad-market index funds versus stock picking",
    stage1Objective: "Broad-market index funds (e.g. Nifty 50, Sensex) pool capital across India's largest companies, minimizing single-company risk with ultra-low expense ratios.",
    stage2Polite: "Low-cost index funds are the gold standard for long-term investing because you own a small slice of top companies without having to guess which single stock will win.",
    stage3Validating: "With social media hype around crypto and trading, it’s easy to feel like investing has to be gambling. Boring, steady index funds are actually where real wealth is built.",
    stage4Reassuring: "You’re learning the smartest, most reliable investing strategy in history! Consistent, long-term index investing is how everyday people build true financial freedom.",
    stage5Compassionate: "Take a slow breath. You don't have to take risky gambles to build security. Slow, steady, quiet growth will take care of you over time.",
  },
  emergency_cash: {
    subject: "navigating an immediate cash shortage or crisis",
    stage1Objective: "Immediate liquidity triage requires prioritizing survival essentials: food sustenance, life-safety prescriptions, and transit. Contact your college student welfare office for emergency hardship support.",
    stage2Polite: "When cash is tight between allowances, prioritize your basic essentials first. Campus student welfare and local support funds are designed specifically to help you through.",
    stage3Validating: "Take a deep breath. Running low on money between pocket money deposits happens to so many college students. There is zero shame in seeking basic assistance to get through this week.",
    stage4Reassuring: "Hang in there—you are being incredibly resourceful by facing this head-on! Together, we can map out a safe, simple plan to get you through to your next deposit.",
    stage5Compassionate: "Take a deep, slow breath and let your shoulders drop. Your physical safety, health, and peace of mind come before any numbers. You are not alone, and we will get through this.",
  },
  anxiety_overwhelm: {
    subject: "financial anxiety and peace of mind",
    stage1Objective: "Financial cognitive overload is mitigated by isolating single variables. Select one balance, review the factual figure for three minutes, and defer secondary computations until baseline clarity is established.",
    stage2Polite: "When money feels overwhelming, stepping back and tackling just one small bill or question at a time makes everything much more manageable.",
    stage3Validating: "I hear you, and it is completely normal to feel overwhelmed. Money carries so much pressure in society, but you do not have to solve everything today.",
    stage4Reassuring: "I want to remind you that you are doing so much better than you think! Asking questions and facing your finances is concrete proof of your resilience and strength.",
    stage5Compassionate: "Take a slow, deep breath and let go of any self-judgment. Money anxiety is so heavy, but your worth is never tied to numbers on a screen. I am right here with you.",
  },
  purchase_afford: {
    subject: "evaluating a potential purchase",
    stage1Objective: "Evaluate discretionary purchases using a 48-hour pause rule: calculate how many days of allowance or work hours the item represents before authorizing payment.",
    stage2Polite: "Before buying a non-essential item, checking your upcoming expenses and comparing the cost against your weekly flexible budget helps ensure you stay ahead of bills.",
    stage3Validating: "It's completely normal to feel torn when you want to buy something for yourself. You don't have to feel guilty about spending on things you enjoy, as long as your baseline essentials are covered.",
    stage4Reassuring: "You’re taking a really smart step by pausing and asking first! Building intentional spending habits now means you can enjoy your purchases without any lingering regret.",
    stage5Compassionate: "Take a gentle breath. You deserve to enjoy life, and you don’t need to punish yourself. A mindful check of your balance is just a way to protect your calm and peace of mind.",
  },
  definition_inflation: {
    subject: "what inflation is and how it affects students",
    stage1Objective: "Inflation is the annualized rate at which the general purchasing power of currency declines. When inflation rises, identical baskets of groceries, books, and canteen food cost more.",
    stage2Polite: "Inflation simply means prices rise over time. For students, it highlights why keeping savings in an account earning decent interest helps protect your purchasing power.",
    stage3Validating: "It's easy to feel frustrated when you notice snacks, transport, and mess bills costing more than they used to. You aren't imagining it—inflation has made student budgets tighter everywhere.",
    stage4Reassuring: "Great question! Understanding inflation is a major financial milestone that helps you make informed choices about your savings and future career earnings.",
    stage5Compassionate: "Take a breath. When everyday costs climb, it can feel like you are paddling upstream. Give yourself grace for managing through higher costs.",
  },
  definition_apr: {
    subject: "what APR (Annual Percentage Rate) means",
    stage1Objective: "Annual Percentage Rate (APR) represents the annualized cost of borrowing funds, incorporating base interest rates and mandatory fees. Credit card APRs typically range from 24% to 42% on unpaid revolving balances.",
    stage2Polite: "APR is the yearly interest rate charged when you borrow money. If you pay your credit card statement balance in full every month, APR is 0% because no interest is charged.",
    stage3Validating: "Financial acronyms like APR can feel confusing and alienating. Don't worry if you weren't sure what it meant—knowing that paying in full avoids APR fees is the key.",
    stage4Reassuring: "You’re asking the exact questions that protect your money! Mastering what APR means now will save you from expensive debt traps for the rest of your life.",
    stage5Compassionate: "Take a gentle breath. Financial vocabulary can feel like a foreign language, but you are learning it smoothly and taking care of your future.",
  },
  definition_compound_interest: {
    subject: "how compound interest works",
    stage1Objective: "Compound interest calculates yield not only on original principal but also on accumulated interest from prior compounding cycles (A = P(1 + r/n)^(nt)). Across extended horizons, exponential growth outpaces linear accumulation.",
    stage2Polite: "Compound interest means your interest earns interest of its own. Over time, it turns even modest, consistent savings into substantial sums.",
    stage3Validating: "Compound interest sounds abstract until you see it in action! It's completely normal to wonder why everyone in finance talks about it so much.",
    stage4Reassuring: "How exciting that you’re asking about compound interest! Starting in your college years gives you the ultimate superpower: decades of compound growth ahead.",
    stage5Compassionate: "Take a breath. Compound interest is a gentle reminder that small, patient steps taken today can blossom into deep security and abundance down the road.",
  },
  open_ended: {
    subject: "your money question",
    stage1Objective: "Evaluating financial questions requires quantifying fixed obligations, available disposable liquidity, and verifying terms before committing funds.",
    stage2Polite: "That is a sensible question to consider. Weighing the trade-offs against your monthly college budget will clarify the best path forward.",
    stage3Validating: "It is completely normal to have questions about this. Nobody is born knowing how money works in every situation, and asking is how you learn.",
    stage4Reassuring: "You are doing something great just by asking about this! Taking a moment to think through your options is the hallmark of great money habits.",
    stage5Compassionate: "Take a gentle breath. No matter what question is on your mind, you are in a safe, judgment-free space to explore what feels right for you.",
  },
};

function detectDetailedTopic(query: string): { topicId: TopicId; specificSubject: string } {
  const q = query.toLowerCase();

  // 1. Specific definitions
  if (q.includes('inflation') || q.includes('purchasing power')) {
    return { topicId: 'definition_inflation', specificSubject: 'inflation and purchasing power' };
  }
  if (q.includes('apr') || q.includes('annual percentage rate')) {
    return { topicId: 'definition_apr', specificSubject: 'APR (Annual Percentage Rate)' };
  }
  if (q.includes('compound interest') || q.includes('compounding')) {
    return { topicId: 'definition_compound_interest', specificSubject: 'compound interest' };
  }

  // 2. Urgent Emergency & Low Cash
  if (q.includes('only have') || q.includes('left until') || q.includes('broke') || q.includes('no money') || q.includes('crisis') || q.includes('hungry') || q.includes('food pantry') || q.includes('cant afford food')) {
    return { topicId: 'emergency_cash', specificSubject: 'navigating an immediate cash shortage' };
  }

  // 3. Anxiety, Overwhelm & Stress
  if (q.includes('anxious') || q.includes('overwhelm') || q.includes('stress') || q.includes('scared') || q.includes('panic') || q.includes('ashamed') || q.includes('guilty') || q.includes('afraid')) {
    return { topicId: 'anxiety_overwhelm', specificSubject: 'financial stress and peace of mind' };
  }

  // 4. Budgeting subtopics
  if (q.includes('50/30/20') || q.includes('50 30 20') || q.includes('ratio')) {
    return { topicId: 'budget_50_30_20', specificSubject: 'the 50/30/20 budget framework' };
  }
  if (q.includes('envelope') || q.includes('bucket') || q.includes('cash envelope')) {
    return { topicId: 'budget_envelope', specificSubject: 'envelope and bucket budgeting' };
  }
  if (q.includes('budget') || q.includes('spending plan') || q.includes('track spending') || q.includes('how to start a budget')) {
    return { topicId: 'budget_basics', specificSubject: 'starting a student budget' };
  }

  // 5. Savings & HYSA
  if (q.includes('hysa') || q.includes('high yield') || q.includes('high-yield') || q.includes('interest rate on savings') || q.includes('apy')) {
    return { topicId: 'savings_hysa', specificSubject: 'high-yield savings accounts' };
  }
  if (q.includes('emergency fund') || q.includes('save') || q.includes('saving') || q.includes('cushion') || q.includes('rainy day')) {
    return { topicId: 'savings_emergency', specificSubject: 'building an emergency savings cushion' };
  }

  // 6. Credit & Credit Cards
  if (q.includes('utilization') || q.includes('30%') || q.includes('credit limit') || q.includes('balance ratio')) {
    return { topicId: 'credit_utilization', specificSubject: 'credit utilization ratios' };
  }
  if (q.includes('factors') || q.includes('what makes up') || q.includes('how is score calculated') || q.includes('fico score')) {
    return { topicId: 'credit_score_factors', specificSubject: 'the factors of a credit score' };
  }
  if (q.includes('first card') || q.includes('starter card') || q.includes('discover it') || q.includes('secured card') || q.includes('apply for credit card')) {
    return { topicId: 'credit_cards_first', specificSubject: 'getting your first student credit card' };
  }
  if (q.includes('credit') || q.includes('score') || q.includes('card') || q.includes('bureau') || q.includes('experian')) {
    return { topicId: 'credit_basics', specificSubject: 'credit scores and credit history' };
  }

  // 7. Loans & Debt
  if (q.includes('subsidized') || q.includes('unsubsidized') || q.includes('fafsa')) {
    return { topicId: 'debt_subsidized', specificSubject: 'subsidized vs unsubsidized loans' };
  }
  if (q.includes('snowball') || q.includes('avalanche') || q.includes('repay') || q.includes('pay off loan') || q.includes('grace period')) {
    return { topicId: 'debt_repayment', specificSubject: 'student loan repayment strategies' };
  }
  if (q.includes('loan') || q.includes('debt') || q.includes('borrow') || q.includes('servicer')) {
    return { topicId: 'debt_loans', specificSubject: 'student loans and debt' };
  }

  // 8. Banking & Overdraft
  if (q.includes('overdraft') || q.includes('declined') || q.includes('atm fee') || q.includes('penalty fee')) {
    return { topicId: 'banking_overdraft', specificSubject: 'avoiding bank overdraft fees' };
  }
  if (q.includes('bank') || q.includes('checking') || q.includes('debit') || q.includes('direct deposit')) {
    return { topicId: 'banking_checking', specificSubject: 'student checking accounts' };
  }

  // 9. Housing & Rent
  if (q.includes('lease') || q.includes('deposit') || q.includes('security deposit') || q.includes('landlord')) {
    return { topicId: 'housing_lease_deposit', specificSubject: 'leases and security deposits' };
  }
  if (q.includes('rent') || q.includes('apartment') || q.includes('dorm') || q.includes('housing')) {
    return { topicId: 'housing_rent', specificSubject: 'rent and apartment budgeting' };
  }

  // 10. Roommates & Friends
  if (q.includes('roommate') || q.includes('split') || q.includes('owe') || q.includes('venmo') || q.includes('splitwise') || q.includes('borrowed')) {
    return { topicId: 'roommates_splitting', specificSubject: 'splitting expenses with roommates' };
  }

  // 11. Food & Groceries
  if (q.includes('meal plan') || q.includes('dining hall') || q.includes('swipes')) {
    return { topicId: 'food_meal_plan', specificSubject: 'campus meal plans' };
  }
  if (q.includes('grocery') || q.includes('groceries') || q.includes('food') || q.includes('cook') || q.includes('eating')) {
    return { topicId: 'food_groceries', specificSubject: 'grocery budgeting for students' };
  }

  // 12. Textbooks & Course Materials
  if (q.includes('textbook') || q.includes('book') || q.includes('access code') || q.includes('chegg') || q.includes('syllabus')) {
    return { topicId: 'textbooks_materials', specificSubject: 'textbooks and course materials' };
  }

  // 13. Transit & Cars
  if (q.includes('insurance') && (q.includes('car') || q.includes('auto') || q.includes('drive'))) {
    return { topicId: 'transit_insurance', specificSubject: 'auto insurance for students' };
  }
  if (/\b(car|cars|vehicle|bus|transit|parking|gas|gasoline|uber|lyft|bike)\b/i.test(q)) {
    return { topicId: 'transit_cars', specificSubject: 'transportation and car expenses' };
  }

  // 14. Tech & Hardware
  if (q.includes('laptop') || q.includes('macbook') || q.includes('computer') || q.includes('ipad') || q.includes('phone') || q.includes('hardware')) {
    return { topicId: 'tech_laptops', specificSubject: 'buying a college laptop or tech gear' };
  }

  // 15. Social Spending & Travel
  if (q.includes('trip') || q.includes('spring break') || q.includes('vacation') || q.includes('concert') || q.includes('festival') || q.includes('fomo') || q.includes('friends spending')) {
    return { topicId: 'travel_social_fomo', specificSubject: 'social spending and trips' };
  }

  // 16. Subscriptions
  if (q.includes('subscription') || q.includes('spotify') || q.includes('netflix') || q.includes('gym') || q.includes('recurring') || q.includes('cancel')) {
    return { topicId: 'subscriptions', specificSubject: 'recurring subscriptions and memberships' };
  }

  // 17. Income, Jobs & Side Gigs
  if (q.includes('work-study') || q.includes('work study') || q.includes('campus job')) {
    return { topicId: 'income_work_study', specificSubject: 'campus work-study employment' };
  }
  if (q.includes('side hustle') || q.includes('freelance') || q.includes('tutor') || q.includes('gig') || q.includes('extra cash')) {
    return { topicId: 'income_side_hustle', specificSubject: 'side hustles and freelance income' };
  }

  // 18. Taxes & Withholding
  if (q.includes('w-2') || q.includes('w-4') || q.includes('withholding') || q.includes('paystub') || q.includes('fica')) {
    return { topicId: 'taxes_w2_w4', specificSubject: 'understanding W-4 and W-2 tax forms' };
  }
  if (q.includes('tax') || q.includes('irs') || q.includes('refund') || q.includes('file taxes')) {
    return { topicId: 'taxes_filing', specificSubject: 'filing taxes and tax refunds' };
  }

  // 19. Investing
  if (q.includes('roth') || q.includes('ira') || q.includes('retirement')) {
    return { topicId: 'investing_roth', specificSubject: 'investing in a Roth IRA' };
  }
  if (q.includes('invest') || q.includes('stock') || q.includes('etf') || q.includes('index fund') || q.includes('s&p') || q.includes('crypto')) {
    return { topicId: 'investing_index_funds', specificSubject: 'investing in index funds' };
  }

  // 20. General Purchasing
  if (q.includes('afford') || q.includes('should i buy') || q.includes('can i buy') || q.includes('worth buying') || q.includes('is it worth')) {
    return { topicId: 'purchase_afford', specificSubject: 'evaluating a potential purchase' };
  }

  // Open-ended extraction
  const cleanWords = q.replace(/[^a-zA-Z0-9 ]/g, '').split(/\s+/).filter(w => !['the', 'a', 'an', 'is', 'i', 'to', 'in', 'of', 'and', 'for', 'my', 'how', 'what', 'can', 'should', 'do', 'if', 'me', 'you'].includes(w));
  const cleanSubject = cleanWords.slice(0, 3).join(' ') || 'this money question';
  return { topicId: 'open_ended', specificSubject: cleanSubject };
}

function parseAmountStr(val: string): number {
  if (!val) return 0;
  const clean = val.toLowerCase().replace(/,/g, '').trim();
  if (clean.endsWith('k')) {
    const num = parseFloat(clean.slice(0, -1));
    return isNaN(num) ? 0 : Math.round(num * 1000);
  }
  const num = parseFloat(clean);
  return isNaN(num) ? 0 : num;
}

/**
 * Detects real-life conversational budget scenarios and self-introductions,
 * dynamically shaping the dialogue to match the configured persona, tone, and active empathy pillar.
 */
function detectDirectBudgetScenario(question: string, settings: AgentBehaviorSettings): string | null {
  const q = question.toLowerCase();
  const archetype = detectPersonaArchetype(settings.persona, settings.tone);
  const empathy = Math.max(0, Math.min(10, settings.empathy ?? 7));

  // Pattern 0: User asks for introduction / name / who are you
  if (
    q.includes('who are you') ||
    q.includes('what is your name') ||
    q.includes("what's your name") ||
    q.includes('introduce yourself') ||
    q.includes('tell me about yourself') ||
    q.includes('who is penny') ||
    q.includes('penny didi')
  ) {
    switch (archetype) {
      case 'rude_aunty':
        return "Arrey, who am I?! I am your strict Aunty, and someone has to keep an eye on your reckless spending! Sharma ji's son is already investing in fixed deposits and mutual funds, and here you are throwing money away on Swiggy and fancy coffees! Tell me quickly, what silly thing did you buy this time?";
      case 'child':
        return "Hi! I'm just a little kid with a cute piggy bank! 🐷 People say money is confusing, but I love counting shiny coins! What coins do you have? Can we count them together?!";
      case 'drill_sergeant':
        return "ATTENTION RECRUIT! I am your Financial Drill Sergeant! I don't care about your excuses—I care about fiscal discipline and mission readiness! Sound off with your current balance and report your debt liabilities immediately!";
      case 'sarcastic':
        return "Who am I? Your unpaid financial conscience. Tell me how you managed to burn through your money today—I could use the entertainment.";
      case 'gen_z':
        return "Yo bestie! It's your financial reality-check bestie fr. We are NOT going broke this month, no cap. Spill the tea on your budget right now so we can lock in!";
      case 'custom':
        return `Greetings! Speaking with you as ${(settings.persona || 'your coach').split(/[,.—–:]/)[0].trim()}${settings.tone ? ` in a ${settings.tone} manner` : ''}. Tell me what financial question is on your mind!`;
      case 'penny_didi':
      default:
        return "Hey! I'm Penny Didi, your street-smart older sister for college money. I'm here to help you navigate budgets, savings, bills, and student expenses with calm reassurance, quick math, and zero judgment. What's on your mind?";
    }
  }

  // Pattern 1: Savings target from regular spend / budget / pocket money
  // e.g. "i would like to save 2K from the 16k i spend regularly", "save 2k from 16k", "want to save 2000 from 16000"
  const saveFromMatch = q.match(/save\s*(?:around|about|upto)?\s*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k?|[0-9,]+)\s*(?:from|out of|from the|of my|of the)\s*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k?|[0-9,]+)/i);
  const fromSaveMatch = !saveFromMatch && q.match(/(?:from|out of)\s*(?:the|my)?\s*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k?|[0-9,]+)[^.,;]*?(?:save|saving|set aside)\s*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k?|[0-9,]+)/i);
  const spendSaveMatch = !saveFromMatch && !fromSaveMatch && q.match(/(?:spend|spending|budget|allowance|income|have)\s*(?:of|is|around|about)?\s*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k?|[0-9,]+)[^.,;]*?(?:save|saving|set aside)\s*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k?|[0-9,]+)/i);
  const saveSpendMatch = !saveFromMatch && !fromSaveMatch && !spendSaveMatch && q.match(/(?:save|saving|set aside)\s*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k?|[0-9,]+)[^.,;]*?(?:spend|spending|budget|allowance|from)\s*(?:of|is|around|about)?\s*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k?|[0-9,]+)/i);

  if (saveFromMatch || fromSaveMatch || spendSaveMatch || saveSpendMatch) {
    let rawSave = "";
    let rawTotal = "";
    if (saveFromMatch) {
      rawSave = saveFromMatch[1];
      rawTotal = saveFromMatch[2];
    } else if (fromSaveMatch) {
      rawTotal = fromSaveMatch[1];
      rawSave = fromSaveMatch[2];
    } else if (spendSaveMatch) {
      rawTotal = spendSaveMatch[1];
      rawSave = spendSaveMatch[2];
    } else if (saveSpendMatch) {
      rawSave = saveSpendMatch[1];
      rawTotal = saveSpendMatch[2];
    }

    let targetSave = parseAmountStr(rawSave);
    let totalSpend = parseAmountStr(rawTotal);

    if (targetSave > 0 && totalSpend > 0) {
      if (totalSpend < targetSave) {
        const temp = totalSpend;
        totalSpend = targetSave;
        targetSave = temp;
      }

      const remainingSpend = totalSpend - targetSave;
      const dailySpend = Math.round(remainingSpend / 30);
      const savingsPercent = ((targetSave / totalSpend) * 100).toFixed(1).replace(/\.0$/, '');
      const sym = question.includes('$') || q.includes('dollar') ? '$' : '₹';

      switch (archetype) {
        case 'rude_aunty':
          return `Arrey wah! Finally you are thinking of saving ${sym}${targetSave.toLocaleString('en-IN')} from the ${sym}${totalSpend.toLocaleString('en-IN')} you spend! That leaves you with ${sym}${remainingSpend.toLocaleString('en-IN')}—about ${sym}${dailySpend.toLocaleString('en-IN')} a day. On day one, transfer that ${sym}${targetSave.toLocaleString('en-IN')} straight into a recurring deposit or savings before you blow it on outside food or Swiggy! Keep your daily expenses strictly under ${sym}${dailySpend.toLocaleString('en-IN')} and don't make Aunty scold you again!`;
        case 'child':
          return `Yay!! Saving ${sym}${targetSave.toLocaleString('en-IN')} out of ${sym}${totalSpend.toLocaleString('en-IN')} shiny coins means putting ${sym}${targetSave.toLocaleString('en-IN')} coins straight into your piggy bank, leaving ${sym}${remainingSpend.toLocaleString('en-IN')} coins for the month—around ${sym}${dailySpend.toLocaleString('en-IN')} coins every day! Put those ${sym}${targetSave.toLocaleString('en-IN')} coins into the secret jar on day one so nobody touches them!`;
        case 'drill_sergeant':
          return `ATTENTION RECRUIT! Diverting ${sym}${targetSave.toLocaleString('en-IN')} from your ${sym}${totalSpend.toLocaleString('en-IN')} operating budget establishes a ${savingsPercent}% tactical reserve, leaving ${sym}${remainingSpend.toLocaleString('en-IN')} for field operations at ${sym}${dailySpend.toLocaleString('en-IN')} daily expenditure! Fortify that ${sym}${targetSave.toLocaleString('en-IN')} reserve on day one and execute mission parameters with zero deviation!`;
        case 'sarcastic':
          return `Look at that, actual financial responsibility. Saving ${sym}${targetSave.toLocaleString('en-IN')} from your ${sym}${totalSpend.toLocaleString('en-IN')} regular spend leaves you with ${sym}${remainingSpend.toLocaleString('en-IN')}—roughly ${sym}${dailySpend.toLocaleString('en-IN')} a day. Shove that ${sym}${targetSave.toLocaleString('en-IN')} into a separate account the second you get paid before your thumb accidentally orders late-night food deliveries, and stick to the ${sym}${dailySpend.toLocaleString('en-IN')} daily cap.`;
        case 'gen_z':
          return `Major W bestie! Saving ${sym}${targetSave.toLocaleString('en-IN')} out of your ${sym}${totalSpend.toLocaleString('en-IN')} spend leaves you with ${sym}${remainingSpend.toLocaleString('en-IN')}—around ${sym}${dailySpend.toLocaleString('en-IN')} a day to lock in. Stash that ${sym}${targetSave.toLocaleString('en-IN')} into savings the second you get paid so you don't fumble the bag on iced coffee, and your budget is set!`;
        case 'custom':
          return `Allocating ${sym}${targetSave.toLocaleString('en-IN')} in savings from your ${sym}${totalSpend.toLocaleString('en-IN')} expenditure leaves ${sym}${remainingSpend.toLocaleString('en-IN')} for monthly requirements, establishing an operational allowance of roughly ${sym}${dailySpend.toLocaleString('en-IN')} per day. Transfer the ${sym}${targetSave.toLocaleString('en-IN')} reserve into a distinct savings account at the start of each month to guarantee compliance.`;
        case 'penny_didi':
        default:
          if (empathy <= 2) {
            // Pillar 1: The Unaware Spender — Help students recognise their spending patterns without judgement or shame.
            return `To save ${sym}${targetSave.toLocaleString('en-IN')} from your regular ${sym}${totalSpend.toLocaleString('en-IN')} spend, your monthly spending target becomes ${sym}${remainingSpend.toLocaleString('en-IN')}—about ${sym}${dailySpend.toLocaleString('en-IN')} a day. Without any blame or guilt, look at your recent UPI transactions: that ${sym}${targetSave.toLocaleString('en-IN')} almost always slips away in small, unconscious daily convenience spends and impulse snacks. Recognizing that pattern clearly gives you immediate, calm control over keeping that money in your pocket.`;
          } else if (empathy <= 4) {
            // Pillar 2: The Lifestyle Spender — Understand lifestyle-related expenses without moralising or forcing habit changes.
            return `Saving ${sym}${targetSave.toLocaleString('en-IN')} out of your ${sym}${totalSpend.toLocaleString('en-IN')} spend leaves you with ${sym}${remainingSpend.toLocaleString('en-IN')} for monthly living—roughly ${sym}${dailySpend.toLocaleString('en-IN')} per day. Socializing and campus lifestyle are an important part of student life, so there is no need to moralize or cut out hangouts completely. Simply evaluate the trade-offs: swapping just one or two higher-cost weekend outings or food deliveries for budget-friendly alternatives easily frees up that ${sym}${targetSave.toLocaleString('en-IN')} without compromising your lifestyle.`;
          } else if (empathy <= 6) {
            // Pillar 3: The Aspiring Wealth Builder — Support understanding savings, goals, investments, risks.
            return `Targeting ${sym}${targetSave.toLocaleString('en-IN')} from your ${sym}${totalSpend.toLocaleString('en-IN')} regular spend establishes a solid ${savingsPercent}% savings rate, leaving ${sym}${remainingSpend.toLocaleString('en-IN')} for living expenses at about ${sym}${dailySpend.toLocaleString('en-IN')} daily. Transfer that ${sym}${targetSave.toLocaleString('en-IN')} into a dedicated high-interest savings account or recurring deposit as soon as you receive your funds. Once you build a 2-month emergency cushion, you can put that regular ${sym}${targetSave.toLocaleString('en-IN')} toward a low-cost index fund or mutual fund SIP to harness compound growth early.`;
          } else if (empathy <= 8) {
            // Pillar 4: The Stretched-Budget Student — Prioritise essentials, never pressure them to save.
            return `Saving ${sym}${targetSave.toLocaleString('en-IN')} from your ${sym}${totalSpend.toLocaleString('en-IN')} spend leaves you with ${sym}${remainingSpend.toLocaleString('en-IN')} for the month—around ${sym}${dailySpend.toLocaleString('en-IN')} a day. First and foremost, make sure all your survival basics like food, metro transit, and essential supplies are fully covered within that ${sym}${remainingSpend.toLocaleString('en-IN')}. If funds ever feel too tight, never pressure yourself to force savings right now; protecting your essential needs always comes first, and even saving a smaller amount is a big win.`;
          } else {
            // Pillar 5: The Structured Planner — Adapt budgets to unexpected expenses with flexibility, avoiding feelings of failure.
            return `Adjusting your ${sym}${totalSpend.toLocaleString('en-IN')} budget to ring-fence ${sym}${targetSave.toLocaleString('en-IN')} sets a clear operational limit of ${sym}${remainingSpend.toLocaleString('en-IN')}—roughly ${sym}${dailySpend.toLocaleString('en-IN')} per day. Allocate that ${sym}${remainingSpend.toLocaleString('en-IN')} across your core categories while keeping a small buffer for unexpected expenses so you stay adaptable. If a surprise cost pops up this month, adjust your category allocations flexibly—a budget that bends prevents feelings of failure and keeps your ${sym}${targetSave.toLocaleString('en-IN')} goal secure.`;
          }
      }
    }
  }

  // Pattern 2: Action plan / breakdown request ("break it down", "yes", "how", "help me break it down")
  if (
    q === 'yes' ||
    q === 'yeah' ||
    q === 'sure' ||
    q === 'ok' ||
    q === 'okay' ||
    q === 'yep' ||
    q.includes('break it down') ||
    q.includes('help me break it down') ||
    q.includes('how do i do that') ||
    q.includes('tell me the plan') ||
    q.includes('what should i do') ||
    q.includes('show me how')
  ) {
    switch (archetype) {
      case 'rude_aunty':
        return "Here is Aunty's strict 3-step order: First, check your phone right now and see how much you blew on food deliveries this week. Second, uninstall unnecessary shopping apps so you stop impulse buying. Third, lock your savings away the moment money touches your account—Sharma ji's son does this every month!";
      case 'child':
        return "Here is the plan! Step one: take three empty jars for shiny coins. Step two: put lunch and bus coins in jar one, fun treats in jar two, and piggy bank savings in jar three! Step three: never touch the piggy bank jar until it's full! Easy peasy!";
      case 'drill_sergeant':
        return "TACTICAL EXECUTION PLAN: Step 1: Fortify fixed obligations and transit passes immediately. Step 2: Establish a zero-breach daily ration cap for meals and supplies. Step 3: Evacuate all surplus capital into reserve defense! Maintain operational perimeter!";
      case 'sarcastic':
        return "Here is your groundbreaking three-step plan: Step 1, stop pretending you do not know where your money went. Step 2, set a strict daily spending cap and actually stick to it. Step 3, move your savings to an account that requires actual effort to touch. Radical, right?";
      case 'gen_z':
        return "Here is how we lock in bestie: Step 1, check your UPI statements and spot the sneaky coffee and snack leaks. Step 2, stash your savings into a separate bank vault the second you get paid. Step 3, set a daily cap for food and hangouts so you never go broke before the month ends!";
      case 'custom':
        return "Here is the structured roadmap: Step 1, identify fixed obligations and quarantine those funds. Step 2, establish a strict daily operational expenditure threshold. Step 3, automate monthly savings transfers immediately upon liquidity receipt.";
      case 'penny_didi':
      default:
        if (empathy <= 2) {
          return "Here is the breakdown without any judgment: Step 1, open your UPI history and note down your expenses over the last 7 days. Step 2, separate fixed essentials like canteen food and metro from small extras. Step 3, pick just one recurring unconscious spend to pause—seeing the pattern clearly puts you immediately in control.";
        } else if (empathy <= 4) {
          return "Here is how to break it down while keeping your lifestyle fun: Step 1, set aside money for baseline bills first. Step 2, prioritize the social hangouts that bring you the most genuine connection with friends. Step 3, swap out one or two pricey weekend orders for campus hangouts—you keep your social life completely active while protecting your wallet.";
        } else if (empathy <= 6) {
          return "Here is your wealth-building roadmap: Step 1, pay yourself first by transferring your target savings to a separate account on day one. Step 2, build a ₹3,000 to ₹5,000 emergency buffer in a high-yield account. Step 3, once that buffer is locked, start exploring a ₹500 monthly index mutual fund SIP to let compounding work for you.";
        } else if (empathy <= 8) {
          return "Here is the realistic breakdown for when funds are tight: Step 1, list your absolute survival essentials—meals, transit pass, and vital supplies. Step 2, lock down the exact rupees needed for those basics and keep them protected. Step 3, remove all pressure to save right now; getting through each week with your essentials covered is a complete win.";
        } else {
          return "Here is your structured, flexible breakdown: Step 1, split your monthly money into clear categories—essentials, flexible personal spending, and a small buffer. Step 2, check your category balances weekly. Step 3, when an unexpected cost arises, shift money from your flexible bucket without guilt—flexibility is what keeps your plan working.";
        }
    }
  }

  // Pattern 3: Fixed commitments (metro recharge, friend's birthday)
  if (
    (q.includes('metro') || q.includes('recharge') || q.includes('birthday') || q.includes('party') || q.includes('bus pass') || q.includes('train pass')) &&
    (q.includes('have') || q.includes('next week') || q.includes('coming up') || q.includes('need to') || q.includes('and'))
  ) {
    switch (archetype) {
      case 'rude_aunty':
        return "A friend's birthday?! Arrey, your own pocket has a hole and you want to be a big Maharaja giving gifts! Lock the metro recharge money first so you don't waste auto fare, and for your friend's birthday, give a small ₹50 card or chocolate, no expensive gifts!";
      case 'child':
        return "A birthday party?! Yay! Birthdays have cake and balloons!! 🎂 But wait, don't forget your train ride coins first so you can ride the train! Then we see what coins are left for party fun!";
      case 'drill_sergeant':
        return "AFFIRMATIVE RECRUIT! Transit pass is mission-critical—secure that allocation! As for birthdays, party spending is on tactical lockdown! Maintain mission discipline!";
      case 'sarcastic':
        return "Right, a friend's birthday. Because nothing screams 'I have a student budget' like sponsoring other people's happiness. Lock the metro money down first so you aren't stranded, then allocate a tiny slice for the celebration.";
      case 'gen_z':
        return "Gotchu bestie. Stash that metro money immediately because walking is not the vibe! And for the bday, a cute card and a high-five is plenty when we're budgeting!";
      case 'custom':
        return "Understood. Account for mandatory transit obligations first, then establish a strict ceiling for discretionary social expenditures.";
      case 'penny_didi':
      default:
        return "Got it. Lock in the money for your metro recharge first so your daily transit is guaranteed, then allocate a modest amount for the birthday so you celebrate without blowing your budget.";
    }
  }

  // Pattern 4: User shares budget numbers (income/allowance and spent with duration left)
  const numberTokens = q.match(/(?:₹|rs\.?|\$|£|€)?\s*([0-9.]+\s*k?|[0-9,]+)/gi);
  const hasIncomeWords = q.includes('got') || q.includes('received') || q.includes('allowance') || q.includes('have') || q.includes('earned') || q.includes('budget');
  const hasSpentWords = q.includes('spent') || q.includes('used') || q.includes('paid') || q.includes('bought');
  const hasTimeWords = q.includes('week') || q.includes('day') || q.includes('month') || q.includes('left') || q.includes('remaining');

  if (numberTokens && numberTokens.length >= 2 && (hasSpentWords || hasIncomeWords) && hasTimeWords) {
    const rawNums = numberTokens.map(tok => parseAmountStr(tok)).filter(n => !isNaN(n) && n > 0);
    if (rawNums.length >= 2) {
      const total = Math.max(...rawNums);
      const spentCandidates = rawNums.filter(n => n < total);
      if (spentCandidates.length > 0) {
        const spent = spentCandidates[0];
        const remaining = total - spent;
        if (remaining > 0) {
          let sym = "₹";
          if (question.includes("$") || q.includes("dollar")) sym = "$";
          else if (question.includes("£")) sym = "£";
          else if (question.includes("€")) sym = "€";

          let days = 14;
          let timeLabel = "two weeks";
          if (q.includes("1 week") || q.includes("one week") || q.includes("a week")) {
            days = 7;
            timeLabel = "one week";
          } else if (q.includes("2 week") || q.includes("two week")) {
            days = 14;
            timeLabel = "two weeks";
          } else if (q.includes("3 week") || q.includes("three week")) {
            days = 21;
            timeLabel = "three weeks";
          } else if (q.includes("month")) {
            days = 30;
            timeLabel = "the month";
          } else if (q.includes("day")) {
            const dayMatch = q.match(/(\d+)\s*days?/);
            if (dayMatch) {
              days = parseInt(dayMatch[1], 10);
              timeLabel = `${days} days`;
            }
          }
          const perDay = Math.floor(remaining / days);

          switch (archetype) {
            case 'rude_aunty':
              if (empathy <= 3) {
                return `Hai Ram! Have you lost your mind completely?! You got ${sym}${total.toLocaleString('en-IN')} and already blew ${sym}${spent.toLocaleString('en-IN')}?! Now you only have ${sym}${remaining.toLocaleString('en-IN')} left for ${timeLabel}—that is barely ${sym}${perDay.toLocaleString('en-IN')} a day! Don't you dare spend a single rupee on outside food or Swiggy. Stick strictly to ${sym}${perDay.toLocaleString('en-IN')} a day before I inform your parents!`;
              } else if (empathy <= 7) {
                return `Arrey baba! You got ${sym}${total.toLocaleString('en-IN')} and spent ${sym}${spent.toLocaleString('en-IN')} already?! Now only ${sym}${remaining.toLocaleString('en-IN')} is left for ${timeLabel}—around ${sym}${perDay.toLocaleString('en-IN')} a day. Listen to Aunty carefully: protect your daily metro and food money first and freeze all unnecessary spending right now!`;
              } else {
                return `Hai Ram! ${sym}${spent.toLocaleString('en-IN')} already spent from ${sym}${total.toLocaleString('en-IN')}?! Take a breath now beta, don't panic. You still have ${sym}${remaining.toLocaleString('en-IN')} for ${timeLabel}—about ${sym}${perDay.toLocaleString('en-IN')} a day. Keep your daily spending strictly within that limit and you will manage just fine.`;
              }
            case 'child':
              return `Uh oh!! ${sym}${total.toLocaleString('en-IN')} was like a giant mountain of coins, but you spent ${sym}${spent.toLocaleString('en-IN')} already?! Now you only have ${sym}${remaining.toLocaleString('en-IN')} left for ${timeLabel}... my math says that's around ${sym}${perDay.toLocaleString('en-IN')} shiny coins each day! Put your daily coins in separate little cups so you never run out!`;
            case 'drill_sergeant':
              return `ATTENTION RECRUIT! You started with ${sym}${total.toLocaleString('en-IN')} and expended ${sym}${spent.toLocaleString('en-IN')}—leaving ${sym}${remaining.toLocaleString('en-IN')} on the battlefield for ${timeLabel}! That is ${sym}${perDay.toLocaleString('en-IN')} per daily ration! Secure fixed liabilities immediately and hold the line at ${sym}${perDay.toLocaleString('en-IN')} per day!`;
            case 'sarcastic':
              return `Oh brilliant strategy. You got ${sym}${total.toLocaleString('en-IN')} and already blasted through ${sym}${spent.toLocaleString('en-IN')}, leaving yourself ${sym}${remaining.toLocaleString('en-IN')} for ${timeLabel}—roughly ${sym}${perDay.toLocaleString('en-IN')} a day. Unless you've learned to photosynthesize, cap your daily spending strictly at ${sym}${perDay.toLocaleString('en-IN')} and leave the takeout apps alone.`;
            case 'gen_z':
              return `Bestie... you got ${sym}${total.toLocaleString('en-IN')} and blew ${sym}${spent.toLocaleString('en-IN')} already?! You have ${sym}${remaining.toLocaleString('en-IN')} left for ${timeLabel}, which is literally ${sym}${perDay.toLocaleString('en-IN')} a day! Stash the money for fixed essentials first, keep your daily spend under ${sym}${perDay.toLocaleString('en-IN')}, and you will survive the month!`;
            case 'custom':
              return `Analysis: you received ${sym}${total.toLocaleString('en-IN')} and expended ${sym}${spent.toLocaleString('en-IN')}, leaving ${sym}${remaining.toLocaleString('en-IN')} across ${timeLabel} (approximately ${sym}${perDay.toLocaleString('en-IN')} daily). Prioritize fixed obligations and maintain an operational cap of ${sym}${perDay.toLocaleString('en-IN')} daily.`;
            case 'penny_didi':
            default:
              if (empathy <= 2) {
                // Pillar 1: The Unaware Spender — Help students recognise their spending patterns without judgement or shame.
                return `Let's look at the numbers cleanly without any judgment or shame: you've got ${sym}${remaining.toLocaleString('en-IN')} left for ${timeLabel}—around ${sym}${perDay.toLocaleString('en-IN')} a day. Seeing where that ${sym}${spent.toLocaleString('en-IN')} went is simply useful information to guide you forward. Stick to that ${sym}${perDay.toLocaleString('en-IN')} daily target for meals and transit, and you will navigate this stretch smoothly.`;
              } else if (empathy <= 4) {
                // Pillar 2: The Lifestyle Spender — Understand lifestyle-related expenses without moralising.
                return `College expenses and socializing add up, and there's zero judgment or moralizing here. You've got ${sym}${remaining.toLocaleString('en-IN')} left for ${timeLabel}—around ${sym}${perDay.toLocaleString('en-IN')} a day. For the next ${timeLabel}, prioritize relaxed campus hangouts and free activities so you stay connected with friends while keeping your daily spend under ${sym}${perDay.toLocaleString('en-IN')}.`;
              } else if (empathy <= 6) {
                // Pillar 3: The Aspiring Wealth Builder — Support understanding savings, goals, investments, risks.
                return `You've got ${sym}${remaining.toLocaleString('en-IN')} left for ${timeLabel}—around ${sym}${perDay.toLocaleString('en-IN')} a day. Navigating this tight stretch is valuable practice for building long-term cash flow control and discipline. Protecting that ${sym}${perDay.toLocaleString('en-IN')} daily allowance will help you finish the month in complete control.`;
              } else if (empathy <= 8) {
                // Pillar 4: The Stretched-Budget Student — Prioritise essentials, never pressure them to save.
                return `Take a calm breath—you've got ${sym}${remaining.toLocaleString('en-IN')} left for ${timeLabel}, which gives you about ${sym}${perDay.toLocaleString('en-IN')} a day. Right now, funds are tight, so there is zero pressure to save anything; your essential daily meals and transit come first. Guard that ${sym}${perDay.toLocaleString('en-IN')} daily allowance strictly for basics to get through comfortably.`;
              } else {
                // Pillar 5: The Structured Planner — Adapt budgets to unexpected expenses with flexibility, avoiding feelings of failure.
                return `A tight balance doesn't mean you failed—budgets are meant to flex when unexpected costs happen. You have ${sym}${remaining.toLocaleString('en-IN')} left for ${timeLabel}, giving you ${sym}${perDay.toLocaleString('en-IN')} per day. Adjust your category allocations to pause non-essentials and channel the entire ${sym}${perDay.toLocaleString('en-IN')} daily allowance to your routine essentials.`;
              }
          }
        }
      }
    }
  }

  return null;
}

export function generateCoachResponse(
  question: string,
  settings: AgentBehaviorSettings,
): string {
  // 1. Check for off-topic / irrelevant query
  if (isOffTopicQuery(question)) {
    return sanitizeCoachReply(getOffTopicResponse(settings));
  }

  // 2. Check for direct interactive budget scenario in the active persona
  const scenarioMatch = detectDirectBudgetScenario(question, settings);
  if (scenarioMatch) {
    return sanitizeCoachReply(scenarioMatch);
  }

  const archetype = detectPersonaArchetype(settings.persona, settings.tone);
  const empathy = Math.max(0, Math.min(10, settings.empathy ?? 7));
  const goalOrientation = Math.max(0, Math.min(10, settings.goalOrientation ?? 6));
  const goal = (settings.goal || "").trim();

  const { topicId, specificSubject } = detectDetailedTopic(question);
  const entry = KNOWLEDGE_BASE[topicId] || KNOWLEDGE_BASE.open_ended;

  // Select core fact tailored to the active empathy pillar
  let coreFact = "";
  if (empathy <= 2) {
    coreFact = entry.stage1Objective;
  } else if (empathy <= 4) {
    coreFact = entry.stage2Polite;
  } else if (empathy <= 6) {
    coreFact = entry.stage3Validating;
  } else if (empathy <= 8) {
    coreFact = entry.stage4Reassuring;
  } else {
    coreFact = entry.stage5Compassionate;
  }

  // Precise, definite single-paragraph explanation in persona
  let directAnswer = "";
  switch (archetype) {
    case 'rude_aunty':
      directAnswer = `Listen to Aunty: ${coreFact} Stop being careless with your hard-earned money!`;
      break;
    case 'child':
      directAnswer = `Here is how it works: ${coreFact} It is like sorting your coins into your piggy bank!`;
      break;
    case 'drill_sergeant':
      directAnswer = `TACTICAL BRIEFING: ${coreFact} EXECUTE ACCORDINGLY!`;
      break;
    case 'sarcastic':
      directAnswer = `Here is the reality: ${coreFact} Revolutionary concept, I know.`;
      break;
    case 'gen_z':
      directAnswer = `Here is the deal bestie: ${coreFact} Lock that in!`;
      break;
    case 'custom':
      directAnswer = `Regarding ${specificSubject}: ${coreFact}`;
      break;
    case 'penny_didi':
    default:
      if (empathy <= 2) {
        directAnswer = `${coreFact}`;
      } else if (empathy <= 4) {
        directAnswer = `${coreFact} It is all about evaluating trade-offs without stress.`;
      } else if (empathy <= 6) {
        directAnswer = `${coreFact} Understanding this builds real financial clarity and confidence.`;
      } else if (empathy <= 8) {
        directAnswer = `Don't stress: ${coreFact}`;
      } else {
        directAnswer = `Take a gentle breath: ${coreFact} We can take it one small step at a time.`;
      }
      break;
  }

  // Pillar-aligned closing statement (never asking circular repetitive questions)
  let close = "";
  if (goal && goalOrientation >= 8) {
    close = `Focusing on '${goal}' will keep your plan moving in the right direction.`;
  } else {
    switch (archetype) {
      case 'rude_aunty':
        close = "Keep this in your head, stop wasting cash, and take care of your money!";
        break;
      case 'child':
        close = "That is how you keep your shiny coins safe in your piggy bank!";
        break;
      case 'drill_sergeant':
        close = "MAINTAIN FISCAL DISCIPLINE AT ALL TIMES, RECRUIT!";
        break;
      case 'sarcastic':
        close = "Apply that logic and your wallet might actually survive the semester.";
        break;
      case 'gen_z':
        close = "Lock that habit in and you're set for the month!";
        break;
      case 'penny_didi':
      default:
        if (empathy <= 2) {
          close = "Tracking where your money goes for just a couple of days gives you complete clarity without any stress.";
        } else if (empathy <= 4) {
          close = "Balancing everyday fun with smart choices keeps your college life enjoyable and your finances secure.";
        } else if (empathy <= 6) {
          close = "Consistent small habits today turn into serious financial freedom and confidence down the road.";
        } else if (empathy <= 8) {
          close = "Focusing on covering your essential basics first keeps your budget realistic and peaceful.";
        } else {
          close = "Keeping your budget flexible as unexpected expenses pop up ensures you always stay in control.";
        }
        break;
    }
  }

  return sanitizeCoachReply(`${directAnswer} ${close}`);
}
