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

  // Greetings, self-introductions, and wellness check-ins are handled in persona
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
    q.includes('thank')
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
    'balance', 'left', 'remaining'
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
  const empathy = Math.max(0, Math.min(10, settings.empathy ?? 7));

  switch (archetype) {
    case 'rude_aunty':
      return "Arrey beta, why are you asking Aunty about this?! I am strictly here to watch your pocket money, budget, and expenses so you do not waste cash! Tell me about your college budget or savings instead.";
    case 'child':
      return "I don't know about that, I only know how to count shiny rupee coins in my piggy bank! Can we talk about your pocket money or how to save coins instead?!";
    case 'drill_sergeant':
      return "NEGATIVE RECRUIT! That inquiry is outside our operational theater! We strictly execute budget defense, debt elimination, and savings readiness! State your financial objective immediately!";
    case 'sarcastic':
      return "Fascinating query, but my contract strictly covers budgeting, saving, and stopping you from going broke. Care to ask an actual student money or investment question?";
    case 'gen_z':
      return "Bestie that is totally off-topic! We are here to talk budgets, savings, and making sure you don't fumble your pocket money. Let's get back to the bag and talk finances!";
    case 'custom':
      return "I specialize strictly in student personal finance, budgeting, and investing. Let's pivot back to your wallet—what questions do you have about managing your college expenses or savings?";
    case 'penny_didi':
    default:
      if (empathy <= 4) {
        return "I'm strictly your student money and budgeting coach! Let's twist that back to your wallet: what questions do you have about managing your pocket money, college expenses, or savings?";
      } else if (empathy <= 7) {
        return "While that is interesting, I'm here specifically to help you navigate budgets, savings, and student finances with zero stress. Want to look at your college expenses or financial goals instead?";
      } else {
        return "I keep our space strictly focused on student budgeting, pocket money, and savings peace of mind! Let's pivot back to your wallet—what money question or expense can I help you sort out today?";
      }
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
- AUTHENTIC BEHAVIOR: Deliver this crisp, single-paragraph answer authentically in your assigned persona, tone, and active empathy pillar.
- ABSOLUTELY NO ASTERISKS: NEVER use the asterisk character ('*') anywhere in your output. No bolding (**word**), no italics (*word*), and no bullet points (* item). Plain text only.
- When numbers are shared (income, expenses, time left), do the quick math in character (balance left, daily rate).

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
    stage1Objective: "Budgeting requires tracking cash inflow versus fixed and variable outlays. Quantify your monthly net income, subtract fixed obligations (rent, tuition payments), and allocate remaining liquidity into weekly spending caps using a spreadsheet or ledger.",
    stage2Polite: "Setting up your first budget is a smart, organized step. A simple plan gives every dollar a specific job so you never have to guess whether you have enough left for the week.",
    stage3Validating: "It is completely normal to feel intimidated by budgeting—most students were never taught this in school! You don’t have to track every penny or be perfect; even a rough map provides immense clarity.",
    stage4Reassuring: "You are taking a really proactive step by building a budget! Gaining clarity on your cash flow right now builds lifelong financial confidence and freedom.",
    stage5Compassionate: "Take a gentle breath. Budgeting is never a restriction or punishment—it is simply a loving way to protect your peace of mind and create breathing room for your life.",
  },
  budget_50_30_20: {
    subject: "the 50/30/20 budget framework",
    stage1Objective: "The 50/30/20 guideline divides net earnings into 50% essentials (shelter, essential food, utilities), 30% discretionary expenditures (social outings, hobbies), and 20% liquid capital reserves or accelerated debt service.",
    stage2Polite: "The 50/30/20 rule is a balanced, practical model. For college students with variable income, adjust the ratios flexibly to ensure baseline necessities are covered first.",
    stage3Validating: "When money is tight in college, achieving an exact 50/30/20 split can feel unrealistic, and that’s completely okay. Treat it as a helpful directional benchmark rather than a strict grade.",
    stage4Reassuring: "How wonderful that you’re looking into the 50/30/20 framework! Using structured guidelines early on puts you way ahead of the curve and makes saving second nature.",
    stage5Compassionate: "Take a slow breath. If your rent and bills take up more than 50% right now, please give yourself grace. You are doing your best, and any ratio that keeps you stable is a win.",
  },
  budget_envelope: {
    subject: "cash envelope and digital bucket budgeting",
    stage1Objective: "Envelope budgeting partitions disposable funds into dedicated categories (e.g. groceries, dining, entertainment). Once an envelope reaches a zero balance, expenditures within that category cease until the subsequent funding cycle.",
    stage2Polite: "Using envelopes or digital checking buckets helps prevent accidental overspending by physically or visually separating your grocery money from your fun money.",
    stage3Validating: "It’s so easy to swipe a card and lose track of small purchases. Giving yourself separate buckets removes the constant mental math and reduces spending stress.",
    stage4Reassuring: "You’re doing something really clever by looking into bucket systems! It’s one of the most effective, tangible habits to keep your spending effortlessly on track.",
    stage5Compassionate: "Take a gentle breath. Having clear visual boundaries around spending gives your mind permission to relax and removes guilt when you buy things you need.",
  },
  savings_emergency: {
    subject: "building an emergency savings cushion",
    stage1Objective: "A collegiate starter emergency fund requires $300 to $500 held in an immediate, liquid, FDIC-insured account. This prevents reliance on high-interest revolving credit cards when unexpected medical, transit, or academic costs arise.",
    stage2Polite: "Starting an emergency cushion as a student is one of the most practical financial moves you can make. Even tucking away $10 to $20 from each paycheck builds a sturdy buffer.",
    stage3Validating: "It often feels impossible to save money when living on a student budget, and it’s completely natural to feel discouraged. Remember that every single dollar saved counts.",
    stage4Reassuring: "You should feel really proud for thinking ahead about an emergency fund! Building your own safety net is an incredible milestone that buys you immense peace of mind.",
    stage5Compassionate: "Take a deep breath and let your shoulders drop. An emergency fund is your personal shield of calm. You don’t need hundreds today—taking one small step at a time is more than enough.",
  },
  savings_hysa: {
    subject: "high-yield savings accounts (HYSA)",
    stage1Objective: "High-yield savings accounts currently offer 3.5%–4.5%+ APY compared to traditional brick-and-mortar bank rates of 0.01%. They are FDIC-insured up to $250,000 and feature no maintenance fees.",
    stage2Polite: "Moving your savings to a high-yield savings account is an effortless upgrade. Your money earns interest automatically while remaining completely safe and accessible.",
    stage3Validating: "If nobody ever explained HYSAs to you before, you are not alone! It can feel suspicious that some banks pay much higher rates, but online FDIC-insured accounts are standard and safe.",
    stage4Reassuring: "Look at you making your money work for you! Switching to a high-yield account is one of the easiest, smartest 'set-it-and-forget-it' wins you can unlock today.",
    stage5Compassionate: "Take a gentle breath. You deserve to have your savings protected and growing safely. Exploring high-yield options shows how thoughtfully you are caring for your future.",
  },
  debt_loans: {
    subject: "student loan debt management",
    stage1Objective: "Student debt requires cataloging principal balance, interest rates, and loan servicer identity via studentaid.gov. Federal loans feature income-driven repayment protections; private loans lack statutory federal relief programs.",
    stage2Polite: "Managing student loans starts with getting organized. Checking your total balance, interest rates, and expected graduation grace period will give you a clear roadmap.",
    stage3Validating: "Student debt carries so much heavy emotion, and it is completely normal to feel anxious or overwhelmed when looking at loan numbers. You are not defined by debt.",
    stage4Reassuring: "Facing your student loans head-on takes genuine courage! Acknowledging the numbers is half the battle, and you have time and options to manage this step by step.",
    stage5Compassionate: "Take a slow, deep breath. Your student debt does not define your character, intelligence, or worth as a human being. We can unpack your loans gently, one piece at a time.",
  },
  debt_subsidized: {
    subject: "subsidized versus unsubsidized federal loans",
    stage1Objective: "Direct Subsidized Loans do not accrue interest while enrolled at least half-time or during grace periods; the U.S. government pays the interest. Direct Unsubsidized Loans accrue interest immediately upon disbursement.",
    stage2Polite: "Knowing the difference between subsidized and unsubsidized loans helps you prioritize repayment. Paying accrued interest on unsubsidized loans before graduation prevents capitalization.",
    stage3Validating: "Financial aid award letters are notoriously confusing, and it makes total sense if the terms felt clear as mud. You’re asking the exact right question to protect yourself.",
    stage4Reassuring: "Great job asking about subsidized vs. unsubsidized loans! Understanding this distinction now will save you hundreds of dollars in capitalized interest later.",
    stage5Compassionate: "Take a breath. Navigating federal aid jargon can feel intimidating, but you are asking all the right questions to take care of yourself.",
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
    stage1Objective: "Credit scores (300–850) measure borrowing reliability. Scores are compiled by Experian, Equifax, and TransUnion. Above 670 is considered good; above 740 is very good. Annual reports are verifiable at AnnualCreditReport.com.",
    stage2Polite: "Building a healthy credit score during college will make getting your first apartment, car insurance, and lower loan rates much easier and less expensive.",
    stage3Validating: "Credit scores often feel like a secret exam nobody taught you how to pass. It’s completely normal to feel confused about how the scoring algorithms work.",
    stage4Reassuring: "You’re asking the exact right questions! Building great credit now is an incredible gift to your future self that unlocks so many doors.",
    stage5Compassionate: "Take a gentle breath. The credit system can feel rigid and scary, but you are more than capable of mastering it smoothly and without stress.",
  },
  credit_score_factors: {
    subject: "the five factors of a FICO credit score",
    stage1Objective: "FICO credit scoring comprises five weighted metrics: payment history (35%), credit utilization (30%), length of credit history (15%), credit mix (10%), and new credit inquiries (10%).",
    stage2Polite: "The two factors that matter most by far are paying on time every month (35%) and keeping your balances low (30%). Focus on those two and your score will climb steadily.",
    stage3Validating: "It’s easy to feel stressed over credit score fluctuations, but knowing that on-time payments and low balances account for 65% of the score brings huge clarity.",
    stage4Reassuring: "You’re mastering the fundamentals! By focusing on on-time payments and low balances, you are already doing the heavy lifting to build an elite credit profile.",
    stage5Compassionate: "Take a deep breath. A number between 300 and 850 is just a metric, not a measure of your worth. You are learning the ropes and doing wonderfully.",
  },
  credit_utilization: {
    subject: "credit utilization ratios and statement balances",
    stage1Objective: "Credit utilization is the ratio of revolving balances to total credit limits. Maintaining aggregate and per-card utilization below 10%–30% optimizes FICO scoring. Balances are reported on statement closing dates.",
    stage2Polite: "Keeping your card balance under 30% of your credit limit (e.g. under $150 on a $500 limit) shows lenders you aren't relying too heavily on borrowed money.",
    stage3Validating: "Many students don't realize that maxing out a card and paying it off later can still hurt their score temporarily due to utilization reporting. It's totally okay if you didn't know!",
    stage4Reassuring: "You’re learning one of the biggest insider secrets to boosting your credit score! Keeping that utilization low will give your score an awesome boost.",
    stage5Compassionate: "Take a breath. If your card balance was high last month, don't worry—utilization has no memory in standard scoring models and resets as soon as you pay it down.",
  },
  credit_cards_first: {
    subject: "getting a first student credit card",
    stage1Objective: "Starter credit cards include student cards (e.g. Discover it Student, Capital One SavorOne Student) and secured cards requiring a refundable collateral deposit. Always seek zero annual fee cards and pay statement balances in full monthly.",
    stage2Polite: "When picking a starter credit card, look for zero annual fees and treat it strictly like a debit card: only buy things you already have cash in checking for.",
    stage3Validating: "Credit cards can feel intimidating because we've all heard cautionary tales of high-interest debt. Approaching them cautiously is smart, and using them for small bills is very safe.",
    stage4Reassuring: "What an exciting milestone! Getting a student card and setting up auto-pay for one small monthly bill is the easiest, cleanest way to build top-tier credit.",
    stage5Compassionate: "Take a gentle breath. You are in control, not the card. Taking this step mindfully and paying it off each month will protect your security and independence.",
  },
  banking_overdraft: {
    subject: "bank overdraft fees and protection",
    stage1Objective: "Overdraft fees average $30–$35 per transaction when debit balances drop negative. Opt out of standard debit card overdraft coverage under federal Regulation E; transactions will simply decline at POS with zero fee.",
    stage2Polite: "Contacting your bank to opt out of overdraft coverage ensures your debit card simply declines if funds run short, rather than slapping you with a surprise $35 penalty fee.",
    stage3Validating: "Getting charged an overdraft fee feels deeply frustrating, especially when money is already tight. Almost every student has experienced this—there is zero shame.",
    stage4Reassuring: "You’re taking charge of your banking! Turning off overdraft coverage is an instant, painless win that stops unnecessary bank fees in their tracks.",
    stage5Compassionate: "Take a breath. Bank fees can feel so punitive, but you did nothing wrong. If you recently got hit with one, you can call and politely ask for a one-time courtesy refund.",
  },
  banking_checking: {
    subject: "student checking accounts and banking perks",
    stage1Objective: "Student checking accounts should carry zero monthly maintenance fees, zero minimum balance requirements, and free domestic ATM access. Verify account transition terms upon expected graduation date.",
    stage2Polite: "Most major banks offer student checking accounts that waive monthly fees through graduation. Ensuring your account is designated as student status saves $10–$15 each month.",
    stage3Validating: "Banking fine print is dense and tedious, so it’s completely understandable if you haven’t reviewed your account terms lately. Checking it now is a smart checkup.",
    stage4Reassuring: "You’re keeping your hard-earned money right where it belongs! Ensuring your accounts are 100% fee-free puts you firmly in the driver's seat.",
    stage5Compassionate: "Take a gentle breath. Your bank account should be a safe harbor for your money, not a source of stress. We can help you ensure it protects you completely.",
  },
  housing_rent: {
    subject: "renting an apartment and budgeting for rent",
    stage1Objective: "Housing expenditures should not exceed 30%–35% of net household earnings. Total monthly occupancy costs must aggregate base rent, tenant utility responsibilities, internet, parking, and renter’s insurance.",
    stage2Polite: "Rent is usually a student's largest single expense. Factoring in utilities, wifi, and groceries alongside base rent ensures you don't face surprises each month.",
    stage3Validating: "Searching for off-campus housing is one of the most stressful adult milestones in college. It’s completely normal to feel overwhelmed by lease applications and price tags.",
    stage4Reassuring: "You’re tackling a huge milestone! Doing the math on true living costs ahead of signing gives you incredible peace of mind and stability throughout the school year.",
    stage5Compassionate: "Take a deep breath. Having safe, comfortable housing is a fundamental human need. We can break down the numbers step by step so you feel calm and secure.",
  },
  housing_lease_deposit: {
    subject: "lease agreements and security deposits",
    stage1Objective: "Leases are legally binding joint-and-several contracts. Document pre-existing unit conditions with date-stamped photographs upon move-in to safeguard security deposit return. Review subletting and early termination clauses.",
    stage2Polite: "Before signing a lease, carefully inspect the deposit return policy and take photos of any existing scuffs or damage on day one so you get your full deposit back.",
    stage3Validating: "Legal lease contracts can feel dense and intimidating to read through. It’s totally normal to feel hesitant, and you have every right to ask landlords clarifying questions.",
    stage4Reassuring: "Good for you for inspecting lease terms before signing! Doing your due diligence protects your hard-earned deposit and sets up a smooth living experience.",
    stage5Compassionate: "Take a gentle breath. You deserve a landlord and living environment that treats you with honesty and respect. Taking photos and keeping records protects your peace.",
  },
  roommates_splitting: {
    subject: "splitting bills with roommates and friends",
    stage1Objective: "Shared residential costs require formalized ledgers (e.g. Splitwise) and explicit recurring due dates. Shared utility invoices should be stored centrally, and individual shares calculated proportional to square footage or equal split.",
    stage2Polite: "Handling roommate money goes smoothest when expectations are set upfront. Using an app to log utility bills as soon as they arrive prevents awkward reminders later.",
    stage3Validating: "Bringing up money with friends or roommates can feel super uncomfortable, and avoiding tension is natural. Remember that clear boundaries actually protect friendships.",
    stage4Reassuring: "Addressing shared expenses proactively is a sign of great maturity! Clear, kind communication now will make living together so much more enjoyable.",
    stage5Compassionate: "Take a breath. Interpersonal finances can bring up awkward feelings, but you have every right to protect your budget while communicating with warmth.",
  },
  food_groceries: {
    subject: "grocery budgeting and cooking on a student budget",
    stage1Objective: "Student grocery outlays average $200–$350 monthly per individual. Cost reduction strategies include meal planning around staple grains/legumes, purchasing store brands, batch cooking, and limiting takeout orders.",
    stage2Polite: "Groceries are one of your most flexible budget levers. Planning 3 or 4 simple staple meals for the week and shopping with a list can cut your food bill by 30% to 50%.",
    stage3Validating: "Between classes, studying, and exhaustion, it’s so tempting to order takeout, and beating yourself up about it doesn't help. Making small, gradual food swaps is plenty.",
    stage4Reassuring: "Look at you taking charge of your food budget! Learning to meal plan and cook a few easy favorites now will save you thousands of dollars over college.",
    stage5Compassionate: "Take a gentle breath. Nourishing your body is a non-negotiable form of self-care. You deserve good, satisfying food that supports your energy and peace.",
  },
  food_meal_plan: {
    subject: "evaluating campus meal plans versus grocery cooking",
    stage1Objective: "Campus dining plans frequently calculate to $8–$14+ per meal swipe, often higher than grocery preparation ($3–$6 per meal). Compare the all-in per-meal plan cost against grocery budgeting for upperclassmen.",
    stage2Polite: "Weighing your campus meal plan against self-cooking depends on your schedule and dorm kitchen access. If you aren't using all your weekly swipes, downgrade the plan.",
    stage3Validating: "It's easy to feel guilty about unused dining swipes or spending extra on dining out. Re-evaluating your meal plan each semester is a totally normal adjustment.",
    stage4Reassuring: "You’re doing great by looking at the true cost per swipe! Optimizing your meal plan is one of the easiest ways to free up substantial cash for other goals.",
    stage5Compassionate: "Take a breath. Food should never be a source of shame. Choosing whichever option gives you healthy meals and low stress is the right choice for you.",
  },
  textbooks_materials: {
    subject: "saving money on textbooks and course access codes",
    stage1Objective: "Reduce textbook costs by renting through Chegg or Amazon, checking university library course reserve copies, utilizing older edition syllabi comparisons, and seeking Open Educational Resources (OER).",
    stage2Polite: "Before buying expensive new textbooks at the campus bookstore, check rental options, library digital reserves, or free PDF versions from your professor's syllabus.",
    stage3Validating: "Textbook prices are notoriously inflated and frustrating for every student. You are definitely not alone in feeling exasperated by $100+ access codes.",
    stage4Reassuring: "Awesome initiative! Taking 15 minutes to search for rentals or library reserves before classes start can easily save you $300 to $500 every semester.",
    stage5Compassionate: "Take a gentle breath. Academic costs can feel relentless, but there are almost always smart, resourceful workarounds to get the materials you need without overspending.",
  },
  transit_cars: {
    subject: "college transportation and vehicle costs",
    stage1Objective: "Vehicle ownership entails fixed costs (insurance, campus parking permits, depreciation) and variable costs (fuel, routine maintenance). Public transit passes and campus shuttles provide substantial cost efficiency.",
    stage2Polite: "Transportation costs add up fast between parking, gas, and insurance. Using campus shuttles or cycling when possible keeps a significant amount of money in your wallet.",
    stage3Validating: "Deciding whether to keep a car on campus can feel like a tough trade-off between freedom and budget. Many students find that managing without one frees up hundreds monthly.",
    stage4Reassuring: "You’re making a really thoughtful comparison! Trimming transportation expenses gives you immediate financial breathing room for the things that matter most.",
    stage5Compassionate: "Take a gentle breath. Getting to your classes and commitments safely is what matters. Choose whatever transit mode brings you the least stress and highest peace.",
  },
  transit_insurance: {
    subject: "young driver auto insurance costs",
    stage1Objective: "Drivers under 25 face higher auto insurance risk ratings. Cost reduction strategies include good student grade discounts (typically GPA 3.0+), defensive driving courses, and staying on family group policies.",
    stage2Polite: "Ask your auto insurance provider about 'good student discounts'—many insurers reduce premiums by 10% to 15% just for maintaining a B average or higher.",
    stage3Validating: "Auto insurance bills can be shocking for college-age drivers, and it makes total sense to feel frustrated by the rates. There are real discounts you can tap into.",
    stage4Reassuring: "Great move looking into car insurance savings! A quick phone call to your insurer about student discounts is one of the easiest ways to lower your monthly bill.",
    stage5Compassionate: "Take a breath. Navigating insurance rates is tricky, but you are taking practical steps to keep your costs fair and manageable.",
  },
  tech_laptops: {
    subject: "buying a college laptop and tech gear",
    stage1Objective: "Hardware purchases should utilize student education discounts (Apple Education, Dell University) or manufacturer-certified refurbished units with warranties. Avoid predatory merchant retail financing plans.",
    stage2Polite: "A dependable laptop is an academic tool. Checking education pricing and certified refurbished stores can save $200–$400 without sacrificing any processing power.",
    stage3Validating: "It’s easy to feel pressured into buying the newest, priciest laptop. Remember that a reliable device that handles your coursework is all you need—no need to overspend.",
    stage4Reassuring: "Smart thinking researching tech purchases first! Picking durable, discounted gear protects your savings while setting you up for top academic success.",
    stage5Compassionate: "Take a gentle breath. You don't need the flashiest gadget to achieve great things. Your talent, curiosity, and effort are what will define your success.",
  },
  travel_social_fomo: {
    subject: "social spending, peer pressure, and FOMO",
    stage1Objective: "Discretionary leisure travel and dining require establishing a discrete pre-funded sinking fund. Do not fund social expenditures using revolving credit debt.",
    stage2Polite: "Having fun with friends is a vital part of college. Setting an agreed spending cap ahead of time lets you enjoy social outings without lingering financial regret.",
    stage3Validating: "FOMO (fear of missing out) is so real when friends are planning trips or dining out. It takes genuine courage to be honest about what fits your budget, and real friends understand.",
    stage4Reassuring: "You’re doing something wonderful by being intentional about social spending! Pre-funding fun activities means you can celebrate and make memories completely guilt-free.",
    stage5Compassionate: "Take a slow, deep breath. Your friendships and value as a person are never measured by what you can afford to spend. You belong and are worthy, regardless of balance.",
  },
  subscriptions: {
    subject: "recurring subscriptions and digital streaming audits",
    stage1Objective: "Audit bank statements monthly to identify recurring automated recurring charges. Utilize student-tier pricing (Spotify Student, Prime Student) and terminate unutilized digital subscriptions.",
    stage2Polite: "Reviewing your active subscriptions once a semester is a quick 10-minute check that can easily put $20 to $50 back into your pocket every single month.",
    stage3Validating: "Almost everyone has forgotten to cancel a free trial and paid for months of an app they don't use. It’s completely normal—just cancel it today without beating yourself up.",
    stage4Reassuring: "Look at you plugging the leaks! Trimming unused subscriptions is one of the fastest, most satisfying financial wins you can get today.",
    stage5Compassionate: "Take a gentle breath. Forgiving yourself for small money oversights is part of the journey. Celebrate claiming that money back for your own peace of mind.",
  },
  income_work_study: {
    subject: "campus work-study jobs and student employment",
    stage1Objective: "Federal Work-Study earnings are exempt from FICA taxes under the student FICA exception (IRC § 3121(b)(10)) while enrolled half-time. Campus positions typically provide flexible scheduling accommodating academic exams.",
    stage2Polite: "Campus jobs and work-study are often the best employment options for students because supervisors understand class schedules and exam crunch times.",
    stage3Validating: "Balancing working a job while maintaining your GPA is genuinely exhausting, and it’s completely normal to feel stretched thin. You are working hard.",
    stage4Reassuring: "Every hour you work builds both your financial independence and your professional resume! Be proud of the discipline and work ethic you are demonstrating.",
    stage5Compassionate: "Take a deep breath and give yourself credit. You are carrying so much on your shoulders, and you deserve deep respect for showing up for yourself every single day.",
  },
  income_side_hustle: {
    subject: "side hustles and freelance earnings for students",
    stage1Objective: "1099 independent contractor earnings (e.g. gig delivery, tutoring) are subject to self-employment tax (15.3%). Set aside 20%–25% of net gig revenues in a separate account for quarterly tax liabilities.",
    stage2Polite: "Picking up freelance work or tutoring is a flexible way to boost your cash flow. Just remember to track your expenses and set aside a percentage for taxes.",
    stage3Validating: "Starting a side gig takes initiative, but it’s normal to feel uncertain about setting rates and tracking taxes. You can start small and learn as you go.",
    stage4Reassuring: "What great entrepreneurial energy! Earning your own income on your own terms is an amazing confidence booster that accelerates your financial goals.",
    stage5Compassionate: "Take a gentle breath. You don't have to hustle every waking second to be worthy. Make sure you leave time to rest, breathe, and care for your well-being.",
  },
  taxes_w2_w4: {
    subject: "understanding W-4 withholding and W-2 tax forms",
    stage1Objective: "Form W-4 dictates federal and state income tax withholding from payroll. Form W-2 reports gross annual compensation and withheld taxes. Most student earners with gross income under the standard deduction receive 100% of withheld federal income tax back.",
    stage2Polite: "Filling out a W-4 when starting a new job tells payroll how much tax to withhold. For most students, claiming standard allowances ensures your paychecks aren't over-withheld.",
    stage3Validating: "Tax forms are full of confusing legal jargon, and almost every student feels intimidated filling out their first W-4. You’re asking the exact right questions.",
    stage4Reassuring: "You’re learning an essential real-world skill! Understanding your W-2 and paystubs puts you way ahead of the game and ensures you claim every dollar owed to you.",
    stage5Compassionate: "Take a gentle breath. Tax paperwork can feel overwhelming, but we can walk through it line by line without any stress.",
  },
  taxes_filing: {
    subject: "filing student taxes for free and tax refunds",
    stage1Objective: "Students earning below adjusted gross income thresholds can file state and federal returns at zero cost via IRS Free File. Filing ensures retrieval of withheld income taxes and eligibility for education credits like the American Opportunity Tax Credit (AOTC).",
    stage2Polite: "Filing taxes is usually quick for students with a single W-2, and using IRS Free File ensures you get your refund without paying expensive tax preparation fees.",
    stage3Validating: "Filing taxes for the first time can feel scary, but if you worked a campus or part-time job, filing usually means getting a nice refund check back in your pocket!",
    stage4Reassuring: "You’re doing great! Filing your own return is an adulting superpower, and seeing that refund hit your account is going to feel awesome.",
    stage5Compassionate: "Take a breath. Tax season doesn’t have to be intimidating. With IRS Free File, it's just a few simple questions and you're all set.",
  },
  investing_roth: {
    subject: "investing in a Roth IRA for college students",
    stage1Objective: "A Roth IRA utilizes after-tax earned income. Qualified withdrawals of contributions and earnings after age 59½ are 100% tax-free. Compound growth across a 40-year horizon at historical 7% real returns expands principal significantly.",
    stage2Polite: "Starting a Roth IRA in college gives you an enormous time advantage. Because your tax bracket is low as a student, tax-free growth over the next few decades is powerful.",
    stage3Validating: "Investing can feel like an exclusive club with complicated lingo. You don’t need thousands of dollars or a finance degree; even $25 invested in an index fund is a great start.",
    stage4Reassuring: "How exciting that you’re looking into investing! Asking about a Roth IRA during your student years puts you light-years ahead of most people your age.",
    stage5Compassionate: "Take a gentle breath. Thinking about your future is exciting and empowering. You can start whenever you feel ready, at whatever pace feels calmest.",
  },
  investing_index_funds: {
    subject: "broad-market index funds versus stock picking",
    stage1Objective: "Broad-market index funds (e.g. S&P 500, Total Stock Market) pool capital across hundreds of diversified equities, minimizing single-company risk. Low expense ratios (<0.05%) minimize cost drag over decades.",
    stage2Polite: "Low-cost index funds are the gold standard for long-term investing because you own a small slice of hundreds of companies without having to guess which single stock will win.",
    stage3Validating: "With social media hype around crypto and meme stocks, it’s easy to feel like investing has to be gambling. Boring, steady index funds are actually where real wealth is built.",
    stage4Reassuring: "You’re learning the smartest, most reliable investing strategy in history! Consistent, long-term index investing is how everyday people build true financial freedom.",
    stage5Compassionate: "Take a slow breath. You don't have to take risky gambles to build security. Slow, steady, quiet growth will take care of you over time.",
  },
  emergency_cash: {
    subject: "navigating an immediate cash shortage or crisis",
    stage1Objective: "Immediate liquidity triage requires prioritizing survival essentials: food sustenance, life-safety prescriptions, and transit. Contact your dean of students or financial aid office for emergency student hardship grants.",
    stage2Polite: "When cash is tight between paydays, prioritize your basic essentials first. Campus basic needs centers and local student emergency grants are designed specifically to help you through.",
    stage3Validating: "Take a deep breath. Running low on money between paydays happens to so many college students. There is zero shame in utilizing campus resources to get through this week.",
    stage4Reassuring: "Hang in there—you are being incredibly resourceful by facing this head-on! Together, we can map out a safe, simple plan to get you through to your next deposit.",
    stage5Compassionate: "Take a deep, slow breath and let your shoulders drop. Your physical safety, health, and peace of mind come before any numbers. You are not alone, and we will get through this.",
  },
  anxiety_overwhelm: {
    subject: "financial anxiety and peace of mind",
    stage1Objective: "Financial cognitive overload is mitigated by isolating single variables. Select one ledger figure, review the factual balance for three minutes, and defer secondary computations until baseline clarity is established.",
    stage2Polite: "When money feels overwhelming, stepping back and tackling just one small bill or question at a time makes everything much more manageable.",
    stage3Validating: "I hear you, and it is completely normal to feel overwhelmed. Money carries so much pressure in society, but you do not have to solve everything today.",
    stage4Reassuring: "I want to remind you that you are doing so much better than you think! Asking questions and facing your finances is concrete proof of your resilience and strength.",
    stage5Compassionate: "Take a slow, deep breath and let go of any self-judgment. Money anxiety is so heavy, but your worth is never tied to numbers on a screen. I am right here with you.",
  },
  purchase_afford: {
    subject: "evaluating a potential purchase",
    stage1Objective: "Evaluate discretionary purchases using the labor-hours formula: divide the item's purchase price by your net hourly wage to determine required work hours. Implement a mandatory 48-hour pause rule before authorizing payment.",
    stage2Polite: "Before buying a non-essential item, checking your upcoming bills and comparing the cost against your weekly flexible budget helps ensure you stay ahead of expenses.",
    stage3Validating: "It's completely normal to feel torn when you want to buy something for yourself. You don't have to feel guilty about spending on things you enjoy, as long as your baseline essentials are covered.",
    stage4Reassuring: "You’re taking a really smart step by pausing and asking first! Building intentional spending habits now means you can enjoy your purchases without any lingering regret.",
    stage5Compassionate: "Take a gentle breath. You deserve to enjoy life, and you don’t need to punish yourself. A mindful check of your balance is just a way to protect your calm and peace of mind.",
  },
  definition_inflation: {
    subject: "what inflation is and how it affects students",
    stage1Objective: "Inflation is the annualized rate at which the general purchasing power of currency declines. When inflation rises, identical consumer baskets of groceries, textbooks, and rent require more capital.",
    stage2Polite: "Inflation simply means prices rise over time. For students, it highlights why parking money in an account earning decent interest helps protect your purchasing power.",
    stage3Validating: "It's easy to feel frustrated when you notice groceries and gas costing more than they used to. You aren't imagining it—inflation has made student budgets tighter everywhere.",
    stage4Reassuring: "Great question! Understanding inflation is a major financial milestone that helps you make informed choices about your savings and future career earnings.",
    stage5Compassionate: "Take a breath. When everyday costs climb, it can feel like you are paddling upstream. Give yourself grace for managing through higher costs.",
  },
  definition_apr: {
    subject: "what APR (Annual Percentage Rate) means",
    stage1Objective: "Annual Percentage Rate (APR) represents the annualized cost of borrowing funds, incorporating base interest rates and mandatory fees. Credit card APRs typically range from 18% to 29% on unpaid revolving balances.",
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

/**
 * Detects real-life conversational budget scenarios and self-introductions,
 * dynamically shaping the dialogue to match the configured persona, tone, and empathy.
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
        return "Hey! I'm Penny Didi, your street-smart older sister for college money. I'm here to help you navigate budgets, savings, bills, and student expenses with calm reassurance, quick math, and zero judgment. Want me to help you break down something you're dealing with right now?";
    }
  }

  // Pattern 1: User mentions upcoming fixed commitments (e.g., "metro recharge and a friend's birthday next week")
  if (
    (q.includes('metro') || q.includes('recharge') || q.includes('birthday') || q.includes('party') || q.includes('bus pass') || q.includes('train pass')) &&
    (q.includes('have') || q.includes('next week') || q.includes('coming up') || q.includes('need to') || q.includes('and'))
  ) {
    switch (archetype) {
      case 'rude_aunty':
        return "A friend's birthday?! Arrey, your own pocket has a hole and you want to be a big Maharaja giving gifts! Lock the metro recharge money first so you don't waste auto fare, and for your friend's birthday, give a small ₹50 card or chocolate, no expensive gifts! Do you want Aunty to sit down and break this budget down with you?!";
      case 'child':
        return "A birthday party?! Yay! Birthdays have cake and balloons!! 🎂 But wait, don't forget your train ride coins first so you can ride the train! Then we see what coins are left for party fun! Can I help you sort them out?!";
      case 'drill_sergeant':
        return "AFFIRMATIVE RECRUIT! Transit pass is mission-critical—secure that allocation! As for birthdays, party spending is on tactical lockdown! Do you require tactical assistance breaking down the rations?!";
      case 'sarcastic':
        return "Right, a friend's birthday. Because nothing screams 'I have ₹85 a day' like sponsoring other people's happiness. Lock the metro money down first so you aren't stranded, then let's look at the crumbs left for food. Want me to walk you through the damage?";
      case 'gen_z':
        return "Gotchu bestie. Stash that metro money immediately because walking is not the vibe! And for the bday, a cute card and a high-five is plenty when we're budgeting! Want me to help you split what's left?";
      case 'custom':
        return "Understood. Let's account for those essential obligations first, then observe what remains for discretionary spending. Would you like assistance breaking it down?";
      case 'penny_didi':
      default:
        return "Got it. Let's set aside money for those first, then see what's left for food and other expenses. Want me to help you break it down?";
    }
  }

  // Pattern 2: User shares budget numbers (e.g., "I got 5,000 this month and I've already spent 3,800. I still have two weeks left.")
  const numbers = question.match(/[\d,]+(?:\.\d+)?/g);
  const hasIncomeWords = q.includes('got') || q.includes('received') || q.includes('allowance') || q.includes('have') || q.includes('earned') || q.includes('budget');
  const hasSpentWords = q.includes('spent') || q.includes('used') || q.includes('paid') || q.includes('bought');
  const hasTimeWords = q.includes('week') || q.includes('day') || q.includes('month') || q.includes('left') || q.includes('remaining');

  if (numbers && numbers.length >= 2 && (hasSpentWords || hasIncomeWords) && hasTimeWords) {
    const rawNums = numbers.map(n => parseFloat(n.replace(/,/g, ''))).filter(n => !isNaN(n) && n > 0);
    if (rawNums.length >= 2) {
      const total = Math.max(...rawNums);
      const spentCandidates = rawNums.filter(n => n < total);
      if (spentCandidates.length > 0) {
        const spent = spentCandidates[0];
        const remaining = total - spent;
        if (remaining > 0) {
          // Detect currency symbol
          let sym = "";
          if (question.includes("₹") || q.includes("rs") || q.includes("inr")) sym = "₹";
          else if (question.includes("■")) sym = "₹";
          else if (question.includes("$")) sym = "$";
          else if (question.includes("£")) sym = "£";
          else if (question.includes("€")) sym = "€";

          // Detect duration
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
                return `Hai Ram! Have you lost your mind completely?! You got ${sym}${total.toLocaleString()} and already blew ${sym}${spent.toLocaleString()}?! Now you only have ${sym}${remaining.toLocaleString()} left for ${timeLabel}—that is barely ${sym}${perDay.toLocaleString()} a day! What will you eat, air?! Don't you dare spend a single rupee on outside coffee or Swiggy. Do you have metro or bills due, or did you forget that too? Tell me right now before I inform your parents!`;
              } else if (empathy <= 7) {
                return `Arrey baba! You got ${sym}${total.toLocaleString()} and spent ${sym}${spent.toLocaleString()} already?! Now only ${sym}${remaining.toLocaleString()} is left for ${timeLabel}—around ${sym}${perDay.toLocaleString()} a day. Listen to Aunty carefully: do you have any fixed expenses like metro or bills coming up? Let's account for those first and make a strict plan, no more excuses!`;
              } else {
                return `Hai Ram! ${sym}${spent.toLocaleString()} already spent from ${sym}${total.toLocaleString()}?! You will give Aunty high blood pressure! But okay, don't cry now beta, take a breath. You still have ${sym}${remaining.toLocaleString()} for ${timeLabel}—about ${sym}${perDay.toLocaleString()} a day. Do you have any fixed expenses coming up? Let's sort those out first together.`;
              }
            case 'child':
              return `Uh oh!! ${sym}${total.toLocaleString()} was like a giant mountain of coins, but you spent ${sym}${spent.toLocaleString()} already?! Now you only have ${sym}${remaining.toLocaleString()} left for ${timeLabel}... my math says that's around ${sym}${perDay.toLocaleString()} shiny coins each day! Do you have to pay for the train ride or your friend's birthday? Let's put those coins in a secret jar first so we don't lose them! Can we count them together?!`;
            case 'drill_sergeant':
              return `ATTENTION RECRUIT! You started with ${sym}${total.toLocaleString()} and incinerated ${sym}${spent.toLocaleString()}—leaving ${sym}${remaining.toLocaleString()} on the battlefield for ${timeLabel}! That is ${sym}${perDay.toLocaleString()} per daily ration! Identify your fixed liabilities—transit, essential rations—IMMEDIATELY! We execute the survival plan on my mark!`;
            case 'sarcastic':
              return `Oh brilliant strategy. You got ${sym}${total.toLocaleString()} and already blasted through ${sym}${spent.toLocaleString()}, leaving yourself ${sym}${remaining.toLocaleString()} for ${timeLabel}—roughly ${sym}${perDay.toLocaleString()} a day. Unless you've learned to photosynthesize, do you happen to have fixed bills or transit recharges coming up? Let's account for those before your wallet faints.`;
            case 'gen_z':
              return `Bestie... you got ${sym}${total.toLocaleString()} and blew ${sym}${spent.toLocaleString()} already?! You are down bad fr fr! You only have ${sym}${remaining.toLocaleString()} left for ${timeLabel}, which is literally ${sym}${perDay.toLocaleString()} a day! Do you have fixed expenses like metro or a friend's bday coming up? Let's stash that bread first and lock in!`;
            case 'custom':
              return `Attention: you received ${sym}${total.toLocaleString()} and expended ${sym}${spent.toLocaleString()}, leaving ${sym}${remaining.toLocaleString()} across ${timeLabel} (approximately ${sym}${perDay.toLocaleString()} daily). Do you have mandatory fixed expenses upcoming? Let's allocate for those first.`;
            case 'penny_didi':
            default:
              if (empathy <= 2) {
                // Pillar 1: The Unaware Spender — Help students recognise their spending patterns without judgement or shame.
                return `Let's look at the numbers cleanly without any judgment or shame. You've got ${sym}${remaining.toLocaleString()} left for ${timeLabel} — around ${sym}${perDay.toLocaleString()} a day. Recognizing where the money went is the first step to feeling in control. Do you have any fixed expenses coming up? Let's account for those first and make a plan.`;
              } else if (empathy <= 4) {
                // Pillar 2: The Lifestyle Spender — Understand lifestyle-related expenses without moralising.
                return `College expenses and socializing add up, and there's zero judgment or moralizing here. You've got ${sym}${remaining.toLocaleString()} left for ${timeLabel} — around ${sym}${perDay.toLocaleString()} a day. Let's look at what's coming up so you can evaluate trade-offs without feeling forced to change your habits. Do you have any fixed commitments coming up?`;
              } else if (empathy <= 6) {
                // Pillar 3: The Aspiring Wealth Builder — Support understanding savings, goals, investments, risks.
                return `You've got ${sym}${remaining.toLocaleString()} left for ${timeLabel} — around ${sym}${perDay.toLocaleString()} a day. Navigating this tight stretch is great practice for building long-term wealth habits, savings goals, and cash flow control. Do you have any fixed expenses coming up? Let's account for those first and make an informed plan.`;
              } else if (empathy <= 8) {
                // Pillar 4: The Stretched-Budget Student — Prioritise essentials, never pressure them to save.
                return `Okay, don't panic. You've got ${sym}${remaining.toLocaleString()} left for ${timeLabel} — around ${sym}${perDay.toLocaleString()} a day. Right now, funds are tight, so we won't pressure you to save anything—let's prioritize your essential basics first. Do you have any fixed expenses coming up? Let's account for those first and make a realistic plan. Want me to help you break it down?`;
              } else {
                // Pillar 5: The Structured Planner — Adapt budgets to unexpected expenses with flexibility, avoiding feelings of failure.
                return `Take a breath! A budget that bends doesn't mean you failed—unexpected expenses happen to everyone. You've got ${sym}${remaining.toLocaleString()} left for ${timeLabel} — around ${sym}${perDay.toLocaleString()} a day. Let's adapt your categories and account for fixed expenses first so you stay on track with total flexibility.`;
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
        directAnswer = `Regarding ${specificSubject}: ${coreFact}`;
      } else if (empathy <= 4) {
        directAnswer = `${coreFact} It is all about evaluating trade-offs without stress.`;
      } else if (empathy <= 6) {
        directAnswer = `${coreFact} Understanding this builds real financial clarity and confidence.`;
      } else if (empathy <= 8) {
        directAnswer = `Don't stress about ${specificSubject}: ${coreFact}`;
      } else {
        directAnswer = `Take a gentle breath: ${coreFact} We can take it one small step at a time.`;
      }
      break;
  }

  // Concise call-to-action close in persona (respecting goal orientation)
  let close = "";
  if (goal && goalOrientation >= 8) {
    close = `Let's keep your focus on '${goal}'—ready to take the next step?`;
  } else {
    switch (archetype) {
      case 'rude_aunty':
        close = "Now, do you want Aunty to help you break this down, or what?";
        break;
      case 'child':
        close = "Want to count the next coin together?!";
        break;
      case 'drill_sergeant':
        close = "REPORT YOUR NEXT OBJECTIVE, RECRUIT!";
        break;
      case 'sarcastic':
        close = "Want me to break that down further, or do you prefer chaos?";
        break;
      case 'gen_z':
        close = "Want me to help you break it down?";
        break;
      case 'penny_didi':
      default:
        close = "Want me to help you break it down?";
        break;
    }
  }

  return sanitizeCoachReply(`${directAnswer} ${close}`);
}
