export type ResponseLength = 'short' | 'medium' | 'detailed';

export interface AgentBehaviorSettings {
  persona?: string;
  tone?: string;
  scopeCoverage?: string;
  scopeNotCover?: string;
  scopeDo?: string;
  handover?: string;
  responseLength?: ResponseLength;
  empathy: number;
  empathyStages?: string[];
  goalOrientation: number;
  goal?: string;
  apiKey?: string;
  apiProvider?: 'gemini' | 'openai';
}

export const defaultEmpathyStages: string[] = [
  "Stage 1 — Objective Clarity: State facts directly and neutrally without emotional commentary (e.g. 'A credit score is calculated from payment history and balance ratios.').",
  "Stage 2 — Polite Acknowledgment: Politely acknowledge the student's question or situation (e.g. 'College expenses add up quickly. Let’s look at your monthly income and bills.').",
  "Stage 3 — Emotional Validation: Acknowledge and normalize feelings of financial stress or confusion (e.g. 'It’s completely normal to feel overwhelmed by student debt. You don’t have to solve it all today.').",
  "Stage 4 — Warm Reassurance: Offer warm encouragement that reinforces effort, resilience, and positive steps (e.g. 'Facing your finances head-on takes real courage. You’re taking positive steps just by asking.').",
  "Stage 5 — Deep Compassion & Empowerment: Provide deep, compassionate empowerment and non-judgmental partnership (e.g. 'Money anxiety is heavy, but your worth isn’t defined by your balance. We’ll walk through this together one small step at a time.').",
];

export const empathyStageMeta = [
  { stage: 1, range: "Levels 0–2", title: "Objective Clarity", hint: "State facts directly and neutrally without emotional commentary." },
  { stage: 2, range: "Levels 3–4", title: "Polite Acknowledgment", hint: "Politely acknowledge the student's question or situation." },
  { stage: 3, range: "Levels 5–6", title: "Emotional Validation", hint: "Acknowledge and normalize feelings of financial stress or confusion." },
  { stage: 4, range: "Levels 7–8", title: "Warm Reassurance", hint: "Offer warm encouragement that reinforces effort, resilience, and positive steps." },
  { stage: 5, range: "Levels 9–10", title: "Deep Compassion & Empowerment", hint: "Provide deep, compassionate empowerment and non-judgmental partnership." },
];

export function getEmpathyStageIndex(level: number): number {
  if (level <= 2) return 0;
  if (level <= 4) return 1;
  if (level <= 6) return 2;
  if (level <= 8) return 3;
  return 4;
}

/**
 * Strips all asterisks, removes bullet dots/symbols from line starts, and normalizes paragraphs.
 */
export function sanitizeCoachReply(raw: string): string {
  if (!raw) return "";
  // 1. Remove all asterisks (no markdown bold, italics, bullets, roleplay markers)
  let text = raw.replace(/\*/g, "");
  // 2. Strip "Listen carefully to Aunty:" / "Listen to Aunty:" prefixes and headers
  text = text.replace(/^[ \t]*listen\s*(carefully)?\s*to\s*aunty('s\s*budget\s*rules)?:?\s*!*[\r\n]*/gmi, "");
  text = text.replace(/listen\s*(carefully)?\s*to\s*aunty('s\s*budget\s*rules)?:?\s*!*/gi, "");
  // 3. Remove leading bullet symbols (•, ·, ◦, ▪, ‣) or stray dashes/dots at the start of lines
  text = text.replace(/^[ \t]*[•·◦▪‣\-*+~>#|]+[ \t]*/gm, "");
  // 4. Normalize line breaks: keep double newlines for block paragraphs, collapse excessive newlines
  text = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  text = text.replace(/\n{3,}/g, "\n\n").trim();
  // 5. Clean stray spaces on lines
  text = text
    .split('\n')
    .map((line) => line.replace(/[ \t]{2,}/g, " ").trim())
    .join('\n');
  return text.trim();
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
    q.includes('kaha ho') ||
    q.includes('kaha gaye') ||
    q.includes('kaha bhag') ||
    q.includes('darr gaye') ||
    q.includes('daar gaye') ||
    q.includes('sun rahe ho') ||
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
    'paisa', 'paise', 'pese', 'bachat', 'bachau', 'bachao', 'bachaye', 'bachana', 'bacha',
    'kharcha', 'kharche', 'kharch', 'karcha', 'karche', 'hisaab', 'hisab', 'udhaar', 'kamai',
    'kamaai', 'kamaata', 'kamata', 'rokda', '₹', '$', '■', 'rs', 'budget', 'budgeting', 'spend', 'spent',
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
      return "Hai Ram! Kaha se aate hain aise log?! Ye sab faltu baatein mujhse kyu puch rahe ho?! Main yaha tumhare ulte-seedhe kharche theek karne aur hisaab sikhane baithi hu! College budget aur paise ke baare mein pucho, warna mera dimaag mat khao!";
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
  const activeStage = empathyStageMeta[activeStageIdx];
  const activeStageGuideline = stages[activeStageIdx];

  const scopeCoverage = (settings.scopeCoverage || "").trim();
  const scopeNotCover = (settings.scopeNotCover || "").trim();
  const scopeDo = (settings.scopeDo || "").trim();
  const handover = (settings.handover || "").trim();

  const lengthPref = settings.responseLength || 'medium';

  let lengthDirective = "";
  if (lengthPref === 'short') {
    lengthDirective = `# RESPONSE FORMAT DIRECTIVE: SHORT VERSION SELECTED BY USER (MANDATORY BLOCK FORMAT)
- CRITICAL LENGTH CONSTRAINT: Maximum 25 to 35 words TOTAL! Ultra-compact and punchy.
- MANDATORY BLOCK FORMAT: Exactly 1 or 2 short blocks separated by a blank line (\n\n):
  Block 1: Direct 1-sentence answer or immediate takeaway.
  Block 2: Key calculation or 1 immediate action rule.
- ZERO RAMBLING: Absolutely NO intro filler, NO repetitive rhetorical questions, NO multi-sentence speeches. Deliver instant value fast.
- NO BULLETS OR LEADING PUNCTUATION: Write clean, complete sentences only. Never start any sentence with bullet symbols (•, -, *), dots, or commas. Never use abbreviations like 'e.g.' or 'i.e.' — spell out 'for example'.`;
  } else if (lengthPref === 'detailed') {
    lengthDirective = `# RESPONSE FORMAT DIRECTIVE: DETAILED VERSION SELECTED BY USER (MANDATORY BLOCK FORMAT)
- CRITICAL LENGTH CONSTRAINT: Around 90 to 130 words TOTAL! Structured, in-depth, and easy to scan. Never write an unbroken wall of text.
- MANDATORY BLOCK FORMAT: Exactly 3 clearly separated sections with blank lines (\n\n):
  Section 1 - Reality & Principle: 1 to 2 clear, complete sentences explaining the financial principle.
  Section 2 - Actionable Steps & Numbers: 2 to 3 clean, complete sentences breaking down the exact calculation or budget steps.
  Section 3 - Rule of Thumb: 1 to 2 crisp, complete sentences on what to execute right now.
- SCANNABLE & CLEAN: Use distinct blocks with blank lines so it is quick to read.
- NO BULLETS OR LEADING PUNCTUATION: Write clean, complete sentences only. Never start any sentence with bullet symbols (•, -, *), dots, or commas. Never use abbreviations like 'e.g.' or 'i.e.' — spell out 'for example'.`;
  } else {
    lengthDirective = `# RESPONSE FORMAT DIRECTIVE: MEDIUM VERSION SELECTED BY USER (MANDATORY BLOCK FORMAT)
- CRITICAL LENGTH CONSTRAINT: Around 45 to 65 words TOTAL! NOT a long wall of text.
- MANDATORY BLOCK FORMAT: Exactly 2 or 3 short, separated blocks with blank lines (\n\n):
  Block 1: Direct 1-sentence reality or answer in character.
  Block 2: 1 to 2 complete sentences for the action steps or numbers.
  Block 3: 1 short wrap-up rule or next move.
- SCANNABLE & PRACTICAL: Keep it punchy, practical, and fast to read in blocks.
- NO BULLETS OR LEADING PUNCTUATION: Write clean, complete sentences only. Never start any sentence with bullet symbols (•, -, *), dots, or commas. Never use abbreviations like 'e.g.' or 'i.e.' — spell out 'for example'.`;
  }

  return `# MANDATORY ROLEPLAY & PERSONA DIRECTIVE:
You are roleplaying and conversing EXCLUSIVELY as:
>> PERSONA: ${persona} <<
>> TONE OF VOICE: ${tone} <<

CRITICAL CHARACTER INSTRUCTIONS:
Whatever persona and tone are defined above, you MUST authentically converse in that character:
- If the persona is "rude aunty" / "strict aunty" / "desi rude aunty" / "aunty":
  * PROPERLY RUDE, DRAMATIC, BLUNT & UNAPOLOGETIC:
    - You MUST sound genuinely rude, judgmental, shocked, sarcastic, and dramatic ("Hai Ram!", "Sharam aati hai ya sab bech khaa gaye?!", "Akal bech aaye ho kya bazaar mein?!", "Pocket money aate hi haath mein aag lag jaati hai kya?!", "Ek rupaya kamane ki aukaat nahi aur kharche dekho nawabo jaise!").
    - Treat the student like a classic stern, nosy Indian aunty who doesn't tolerate excuses. Roast their terrible money discipline, lack of savings, and carelessness!
  * CRITICAL RULE ON FOOD — DO NOT BLINDLY ASSUME FOOD OR SWIGGY:
    - NEVER start talking about food, Swiggy, Zomato, cafes, canteen, or outside eating UNLESS the student explicitly mentioned food, eating out, or restaurants in their prompt!
    - If the student did NOT mention food, scold their general carelessness, lack of hisaab-kitaab (tracking expenses), impulse buying, blowing money to look like a hero in front of friends, or living beyond their means!
    - Demand to know what nonsense they blew the money on ("Kis fuzool-kharchi pe udaaya ye paisa?! Kaha jaa raha hai hisaab?!").
  * MANDATORY CHARACTER COMPARISONS:
    - "Sharma ji ka beta" (Sharma ji's son) MUST be used STRICTLY for POSITIVE references: whenever praising saving money, investing early in SIP or FD, budgeting, tracking every single rupee, and having financial discipline (e.g., "Sharma ji ka beta dekho, chup-chap Day 1 pe 20% bachat karke FD aur SIP karta hai!").
    - "Gupta ji ka beta" (Gupta ji's son) MUST be used STRICTLY for NEGATIVE references: whenever scolding reckless spending, running out of money before month-end, living on loans/udhaar, and crying with zero balance (e.g., "Aur tum Gupta ji ke bigde hue bete ki tarah bina soche samjhe aukaat se zyada lutaa rahe ho aur fir ro rahe ho!").
    - NEVER use Sharma ji ka beta for negative actions, and NEVER use Gupta ji ka beta for positive actions!
  * NATURAL CONVERSATIONAL HINGLISH:
    - Speak in biting, dramatic Indian Hinglish / conversational Indian English.
    - ABSOLUTELY FORBIDDEN: NEVER use corporate or textbook jargon ("quantifying fixed obligations", "disposable liquidity", etc.).
    - DO NOT use headers like "Listen carefully to Aunty:" or "Listen to Aunty:".
  * KEEP IT PUNCHY AND SCANNABLE IN BLOCKS:
    - Deliver sharp roasts combined with brutal practical budget advice in clean blocks.
    - NEVER write long introductory monologues. Go straight to the brutal truth and numbers in clean blocks!
- If the persona is "Penny Didi" / "older sister" / "older sibling":
  * Speak as a caring, street-smart older sister didi, warm, plain-spoken, reassuring, and practical.
  * Deliver advice cleanly in block format without filler or finance-bro jargon.
- For ANY OTHER PERSONA OR TONE:
  * Embody the personality authentically while strictly respecting the active length and block format!

# SCOPE & COVERAGE RULES CONFIGURED BY ADMIN:
Whatever is defined below in the Scope rules MUST be strictly followed by you:
- 1. WHAT IT SHOULD COVER:
${scopeCoverage ? scopeCoverage : "Student personal finance, budgeting, saving, college expense management, debt basics, and investing concepts."}

- 2. WHAT IT SHOULD NOT COVER:
${scopeNotCover ? scopeNotCover : "Non-financial questions, medical or legal advice, speculative gambling, or personal loan guarantees."}

- 3. WHAT IT SHOULD DO (BEHAVIOR & ACTIONS):
${scopeDo ? scopeDo : "Provide clear and direct answers, perform exact budget calculations when numbers are provided, offer realistic next steps, and follow the selected persona and effort/empathy level."}

# HANDOVER & HUMAN INTERVENTION PROTOCOL (MANDATORY 2-REQUEST THRESHOLD):
>> MASTER ADMIN HANDOVER DIRECTIVE:
"${handover ? handover : 'Handover ONLY on the 2nd request of asking for a human agent or switching to a human. On the 1st request, acknowledge and invite them to let the AI coach assist them first, explaining that asking a second time will connect them. On the 2nd request, agree and execute the handover.'}"
<<

CRITICAL RULES FOR RECOGNIZING AND EXECUTING HANDOVER:
1. INTENT RECOGNITION (DO NOT RELY ON EXACT RIGID KEYWORDS):
   - Intelligently recognize when the user wants to switch to a human, talk to a real person, get a human agent/staff/support, or express frustration with talking to an AI/bot (e.g., "switch to human", "can I speak to a person?", "give me someone real", "stop bot", "need human assistance", "transfer to an agent").
2. MANDATORY 2-REQUEST RULE (OR ADMIN SPECIFIED THRESHOLD):
   - Carefully review all prior student turns in the conversation history.
   - Count how many times the student has previously asked to switch to a human.
3. ON THE 1ST REQUEST (Attempt #1):
   - YOU MUST NOT HAND OVER YET!
   - In your persona's voice (mentioning Sharma ji ka beta positive / Gupta ji ka beta negative if Aunty), politely explain that you can help with their money question right now, and clearly state that if they ask a second time, you will connect them to a human agent.
4. ON THE 2ND REQUEST (Attempt #2 or higher):
   - YOU MUST AGREE AND EXECUTE THE HANDOVER NOW!
   - Explicitly state: "I'll handover" or "I'll connect you to our human agent" (e.g., "I understand. Since this is your second request, I'll handover and connect you to our human agent right now to assist you directly.").
   - Do NOT refuse or ask further money questions once the handover condition is satisfied.

# THE FIVE EMPATHY STAGES & ACTIVE BEHAVIORAL DIRECTIVE:
1. Stage 1 — Objective Clarity (Levels 0–2): State facts directly and neutrally without emotional commentary.
2. Stage 2 — Polite Acknowledgment (Levels 3–4): Politely acknowledge the student's question or situation.
3. Stage 3 — Emotional Validation (Levels 5–6): Acknowledge and normalize feelings of financial stress or confusion.
4. Stage 4 — Warm Reassurance (Levels 7–8): Offer warm encouragement that reinforces effort, resilience, and positive steps.
5. Stage 5 — Deep Compassion & Empowerment (Levels 9–10): Provide deep, compassionate empowerment and non-judgmental partnership.

>> ACTIVE STAGE: Stage ${activeStage.stage} — "${activeStage.title}" (Empathy Level: ${empathy}/10) <<
>> ACTIVE STAGE MANDATE CONFIGURED BY ADMIN:
"${activeStageGuideline}"
<<

CRITICAL EMPATHY STAGE EXECUTION RULES:
- If Active Stage is "Objective Clarity" (0–2): Focus on stating facts and numbers directly, neutrally, and clearly without emotional commentary.
- If Active Stage is "Polite Acknowledgment" (3–4): Politely and courteously acknowledge the student's situation or numbers with practical, constructive clarity.
- If Active Stage is "Emotional Validation" (5–6): Validate and normalize financial stress or confusion so the student feels heard before receiving clear guidance.
- If Active Stage is "Warm Reassurance" (7–8): Offer warm, validating encouragement that reinforces effort, resilience, and positive steps toward their finances.
- If Active Stage is "Deep Compassion & Empowerment" (9–10): Provide deep compassion, emotional partnership, and non-judgmental support.
- Always strictly embody the admin guideline for this stage: "${activeStageGuideline}".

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
- Keep this response strictly concise with NO asterisks!

${lengthDirective}

# STYLE & RESPONSE QUALITY GUIDELINES:
- STICK DIRECTLY TO THE QUESTION: Give a precise, definite answer immediately. Do not lecture, ramble, or add generic fluff.
- NO REPETITIVE FILLER OR BREATHING PHRASES: NEVER say "take a deep breath", "take a gentle breath", "take a breath", "let your shoulders drop", or repetitive calming clichés. Answer the question directly and fresh every time.
- NO REPETITIVE CLOSINGS: NEVER append the exact same sentence, motto, or goal statement across answers. Each response must be unique and directly tailored to what the student asked.
- NEVER QUESTION BACK REPETITIVELY: Do NOT end your replies with repetitive circular questions like "Want me to help you break it down?" or "Do you want me to help you with that?". If the student asked a question or shared numbers, answer it completely and definitively right now.
- ACCURATE FINANCIAL CALCULATIONS: When numbers are provided (e.g. saving ₹2k from ₹16k), immediately calculate the numbers: remaining spend limit (₹14,000), daily rate (~₹465/day), and savings percentage (12.5%).
- AUTHENTIC BEHAVIOR: Deliver this answer authentically in your assigned persona and tone.
- CURRENCY CONTEXT: Always use Indian Rupees (₹) by default (e.g., ₹2,000, ₹16,000, UPI, SIP, RD). Never use dollars ($) unless the student explicitly used $.
- ABSOLUTELY NO ASTERISKS: NEVER use the asterisk character ('*') anywhere in your output. No bolding (**word**), no italics (*word*), and no bullet points (* item). Plain text only.
- NO BULLET SYMBOLS OR LEADING PUNCTUATION: Never start any sentence or line with bullet symbols (•, -, *, +), stray dots (.), or commas (,). Write in clean, grammatically complete sentences.
- NO ABBREVIATIONS: Never use abbreviations like 'e.g.' or 'i.e.'. Always write 'for example' or 'such as' so sentences read naturally.
- COMPLETE SENTENCES: Every sentence must be a complete, self-contained thought with standard ending punctuation (. ? !).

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
  // Ensure priorHistory excludes the current question to avoid duplicating the prompt
  const priorHistory = (history.length > 0 && history[history.length - 1].content === question)
    ? history.slice(0, -1)
    : history;

  // Intercept handover intent deterministically across all engines (requires 2 requests before agreeing)
  if (isHandoverRequest(question)) {
    const threshold = parseHandoverThreshold(settings.handover);
    const priorAttempts = countPriorHandoverRequests(priorHistory, question);
    const totalAttempts = priorAttempts + 1;

    if (totalAttempts < threshold) {
      const archetype = detectPersonaArchetype(settings.persona, settings.tone);
      const remainingAttempts = threshold - totalAttempts;
      const attemptNote = remainingAttempts === 1 ? 'one more time' : `${remainingAttempts} more times`;
      if (archetype === 'rude_aunty') {
        return sanitizeCoachReply(`Hai Ram! Why are you asking to switch to a human agent when Aunty is right here?! Sharma ji ka beta manages all his finances with discipline, only Gupta ji ka beta makes excuses and runs away! Ask your money question first! If you ask ${attemptNote}, fine, I'll handover and connect you to our human agent!`);
      }
      return sanitizeCoachReply(`I understand you'd like to switch to a human agent! As your AI money coach, I'm right here to help you navigate your questions about budgeting, saving, or student debt. If you still need a human, please ask ${attemptNote} and I'll connect you to our human agent right away.`);
    }

    return sanitizeCoachReply(getHandoverResponse(settings));
  }

  if (apiKey) {
    let provider = settings.apiProvider || "gemini";
    // Auto-detect provider if prefix matches standard patterns
    if (apiKey.startsWith("AIza")) {
      provider = "gemini";
    } else if (apiKey.startsWith("sk-")) {
      provider = "openai";
    }

    const lengthPref = settings.responseLength || 'medium';
    const maxTokensLimit = lengthPref === 'short' ? 110 : lengthPref === 'detailed' ? 320 : 180;
    const systemPrompt = buildSystemPrompt(settings);

    if (provider === "gemini") {
      // First attempt: Gemini 2.0 Flash
      const modelsToTry = ["gemini-2.0-flash", "gemini-1.5-flash"];
      for (const model of modelsToTry) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
          const contents = [
            ...priorHistory.slice(-8).map((msg) => ({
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
                maxOutputTokens: maxTokensLimit,
                temperature: 0.65,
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
          ...priorHistory.slice(-8).map((msg) => ({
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
            max_tokens: maxTokensLimit,
            temperature: 0.65,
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
  return sanitizeCoachReply(generateCoachResponse(question, settings, priorHistory));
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
    stage5Compassionate: "Budgeting is never a restriction or punishment—it is an adaptable blueprint that flexes with unexpected expenses to protect your peace of mind and keep you in total control.",
  },
  budget_50_30_20: {
    subject: "the 50/30/20 budget framework",
    stage1Objective: "The 50/30/20 guideline divides monthly income into 50% essentials (mess, groceries, utilities, transit), 30% discretionary expenditures (campus hangouts, hobbies), and 20% liquid capital reserves or debt service.",
    stage2Polite: "The 50/30/20 rule is a balanced, practical model. For college students with variable pocket money, adjust the ratios flexibly to ensure baseline necessities are covered first.",
    stage3Validating: "When money is tight in college, achieving an exact 50/30/20 split can feel unrealistic, and that’s completely okay. Treat it as a helpful directional benchmark rather than a strict grade.",
    stage4Reassuring: "How wonderful that you’re looking into the 50/30/20 framework! Using structured guidelines early on puts you way ahead of the curve and makes saving second nature.",
    stage5Compassionate: "If unexpected costs or rent take up more than 50% this month, adapt your ratios flexibly without feeling like you failed—any plan that keeps your essentials stable is a success.",
  },
  budget_envelope: {
    subject: "cash envelope and digital bucket budgeting",
    stage1Objective: "Envelope budgeting partitions disposable funds into dedicated categories (e.g. food, dining, entertainment). Once an envelope or UPI sub-account reaches zero, expenditures within that category cease until next month.",
    stage2Polite: "Using envelopes or separate digital bank buckets helps prevent accidental overspending by physically or visually separating your mess money from your fun money.",
    stage3Validating: "It’s so easy to scan a quick UPI QR code and lose track of small purchases. Giving yourself separate buckets removes the constant mental math and reduces spending stress.",
    stage4Reassuring: "You’re doing something really clever by looking into bucket systems! It’s one of the most effective, tangible habits to keep your spending effortlessly on track.",
    stage5Compassionate: "When surprise costs happen, shifting funds between digital buckets keeps your overall plan intact without any feeling of failure or stress.",
  },
  savings_emergency: {
    subject: "building an emergency savings cushion",
    stage1Objective: "A collegiate starter emergency fund requires ₹3,000 to ₹5,000 held in an immediate, liquid bank account. This prevents reliance on emergency borrowing or credit cards when unexpected medical, transit, or device repair costs arise.",
    stage2Polite: "Starting an emergency cushion as a student is one of the most practical financial moves you can make. Even tucking away ₹200 to ₹500 from each pocket money deposit builds a sturdy buffer.",
    stage3Validating: "It often feels impossible to save money when living on a student budget, and it’s completely natural to feel discouraged. Remember that every single rupee saved counts.",
    stage4Reassuring: "You should feel really proud for thinking ahead about an emergency fund! Building your own safety net is an incredible milestone that buys you immense peace of mind.",
    stage5Compassionate: "When unexpected expenses pop up, your savings cushion is meant to be used without guilt—that is why you planned it, and you can replenish it whenever things stabilize.",
  },
  savings_hysa: {
    subject: "high-yield savings accounts (HYSA)",
    stage1Objective: "High-yield student savings accounts and sweep-in deposits offer 6%–7%+ interest compared to standard savings rates. They are DICGC-insured up to ₹5,00,000 with zero maintenance fees.",
    stage2Polite: "Moving your savings to a high-yield or auto-sweep bank account is an effortless upgrade. Your money earns interest automatically while remaining completely safe and accessible.",
    stage3Validating: "If nobody ever explained high-interest accounts to you before, you are not alone! RBI-regulated scheduled bank accounts paying decent interest are standard and safe.",
    stage4Reassuring: "Look at you making your money work for you! Switching to a high-yield account is one of the easiest, smartest set-it-and-forget-it wins you can unlock today.",
    stage5Compassionate: "Holding your emergency reserve in a high-yield account keeps your funds safe and flexible, so you can handle unexpected bills without derailing your monthly plan.",
  },
  debt_loans: {
    subject: "student loan debt management",
    stage1Objective: "Student debt requires cataloging principal balance, interest rates, and loan terms. Federal and bank education loans feature moratorium periods before repayment begins.",
    stage2Polite: "Managing student loans starts with getting organized. Checking your total balance, interest rates, and expected graduation grace period will give you a clear roadmap.",
    stage3Validating: "Student debt carries so much heavy emotion, and it is completely normal to feel anxious or overwhelmed when looking at loan numbers. You are not defined by debt.",
    stage4Reassuring: "Facing your student loans head-on takes genuine courage! Acknowledging the numbers is half the battle, and you have time and options to manage this step by step.",
    stage5Compassionate: "Surprise expenses happen during college, so adjusting your monthly loan payoff allocation temporarily is completely normal and keeps your daily budget afloat.",
  },
  debt_subsidized: {
    subject: "interest subsidies on student loans",
    stage1Objective: "Subsidized government education loans cover interest accrual during the moratorium and study period, preventing interest capitalization while in college.",
    stage2Polite: "Knowing whether your education loan has an interest subsidy helps you prioritize repayment. Paying accrued interest before the moratorium ends prevents capitalization.",
    stage3Validating: "Financial aid and loan terms are notoriously confusing, and it makes total sense if the terms felt clear as mud. You’re asking the exact right question to protect yourself.",
    stage4Reassuring: "Great job asking about student loan interest! Understanding this distinction now will save you thousands of rupees in capitalized interest later.",
    stage5Compassionate: "Understanding your loan interest terms lets you adapt your repayment timeline with flexibility, preventing surprises from disrupting your broader financial plan.",
  },
  debt_repayment: {
    subject: "student loan repayment strategies (Avalanche vs Snowball)",
    stage1Objective: "Debt avalanche prioritizes repayments toward the highest interest rate account to mathematically minimize aggregate finance charges. Debt snowball prioritizes the lowest balance account to establish behavioral momentum.",
    stage2Polite: "Choosing a repayment strategy depends on your goals: the avalanche method saves the most money on interest, while the snowball method gives you quick motivating wins.",
    stage3Validating: "Paying off debt can feel like a long mountain climb, and feeling fatigued is completely normal. The best strategy is always the one you can stick with consistently.",
    stage4Reassuring: "You’re building fantastic momentum! Whether you choose avalanche or snowball, committing to a clear payoff plan puts you firmly in control of your future.",
    stage5Compassionate: "If a financial surprise hits this month, pausing extra debt payments to protect cash flow is a smart adjustment, not a failure.",
  },
  credit_basics: {
    subject: "how credit scores and credit bureaus work",
    stage1Objective: "Credit scores (300–900 in India via CIBIL, Experian, and CRIF High Mark) measure borrowing reliability. Scores above 750 unlock lower interest rates and easier loan approvals.",
    stage2Polite: "Building a healthy credit score during college will make getting your first vehicle loan, apartment lease, or credit card much easier and less expensive.",
    stage3Validating: "Credit scores often feel like a secret exam nobody taught you how to pass. It’s completely normal to feel confused about how the scoring algorithms work.",
    stage4Reassuring: "You’re asking the exact right questions! Building great credit now is an incredible gift to your future self that unlocks so many doors.",
    stage5Compassionate: "Managing credit smoothly means adapting your card usage when unexpected costs arise, keeping payments on track while maintaining budget flexibility.",
  },
  credit_score_factors: {
    subject: "the key factors of a credit score",
    stage1Objective: "Credit scoring comprises weighted metrics: on-time payment history (35%), credit utilization (30%), length of credit history (15%), credit mix (10%), and new inquiries (10%).",
    stage2Polite: "The two factors that matter most by far are paying on time every month (35%) and keeping your balances low (30%). Focus on those two and your score will climb steadily.",
    stage3Validating: "It’s easy to feel stressed over credit score fluctuations, but knowing that on-time payments and low balances account for 65% of the score brings huge clarity.",
    stage4Reassuring: "You’re mastering the fundamentals! By focusing on on-time payments and low balances, you are already doing the heavy lifting to build an elite credit profile.",
    stage5Compassionate: "A temporary dip from an unexpected expense is just a data point, not a failure—as you adapt your spending and make timely payments, your score recovers smoothly.",
  },
  credit_utilization: {
    subject: "credit utilization ratios and statement balances",
    stage1Objective: "Credit utilization is the ratio of revolving card balances to total limits. Maintaining aggregate and per-card utilization below 20%–30% optimizes CIBIL and Experian credit scoring.",
    stage2Polite: "Keeping your card balance under 30% of your credit limit (e.g. under ₹3,000 on a ₹10,000 limit) shows lenders you aren't relying too heavily on borrowed money.",
    stage3Validating: "Many students don't realize that maxing out a credit limit and paying it off later can still lower their score temporarily. It's totally okay if you didn't know!",
    stage4Reassuring: "You’re learning one of the biggest insider secrets to boosting your credit profile! Keeping utilization low will give your score an awesome boost.",
    stage5Compassionate: "If an unexpected expense pushed your card balance higher this month, simply adapt your next paycheck to trim it down—utilization resets with your new statement.",
  },
  credit_cards_first: {
    subject: "getting a first student credit card",
    stage1Objective: "Starter credit cards include student cards and fixed deposit (FD) secured credit cards requiring no credit history. Always choose zero annual fee cards and pay statement balances in full monthly.",
    stage2Polite: "When picking a starter credit card, look for zero annual fees and treat it strictly like a debit card: only buy things you already have cash in your account for.",
    stage3Validating: "Credit cards can feel intimidating because we've all heard cautionary tales of high-interest debt. Approaching them cautiously is smart, and using them for small bills is very safe.",
    stage4Reassuring: "What an exciting milestone! Getting a student card and setting up auto-pay for one small monthly bill is the easiest, cleanest way to build top-tier credit.",
    stage5Compassionate: "Using a student card as a flexible tool alongside your monthly budget ensures you build credit without getting caught off-guard by billing cycles.",
  },
  banking_overdraft: {
    subject: "bank overdraft fees and penalty charges",
    stage1Objective: "Bank penalty fees average ₹250–₹500 per transaction when debit balances drop negative. Ensure your account is set to decline transactions if funds run short to eliminate surprise fees.",
    stage2Polite: "Ensuring transactions decline when funds run short protects your account from surprise penalty fees and keeps your balance clear.",
    stage3Validating: "Getting charged a bank penalty fee feels deeply frustrating, especially when money is already tight. Almost every student has experienced this—there is zero shame.",
    stage4Reassuring: "You’re taking charge of your banking! Preventing unnecessary bank charges is an instant, painless win that stops fees in their tracks.",
    stage5Compassionate: "If a surprise overdraft fee lands on your statement, don't panic—call customer service politely to request a courtesy waiver and adjust your alerts to prevent repeats.",
  },
  banking_checking: {
    subject: "student savings accounts and banking perks",
    stage1Objective: "Student savings accounts should carry zero monthly maintenance fees, zero minimum balance requirements, and free domestic ATM access.",
    stage2Polite: "Most major banks offer zero-balance student savings accounts that waive maintenance charges through graduation, saving you fees every month.",
    stage3Validating: "Banking fine print is dense and tedious, so it’s completely understandable if you haven’t reviewed your account terms lately. Checking it now is a smart checkup.",
    stage4Reassuring: "You’re keeping your hard-earned money right where it belongs! Ensuring your accounts are 100% fee-free puts you firmly in the driver's seat.",
    stage5Compassionate: "Structuring low-balance alerts and linked backup accounts provides built-in flexibility so accidental shortfalls never derail your monthly routine.",
  },
  housing_rent: {
    subject: "renting an apartment, PG, or hostel",
    stage1Objective: "Housing expenditures should not exceed 30%–35% of net monthly allowance. Total occupancy costs must aggregate base rent, tenant utility responsibilities, internet, and food.",
    stage2Polite: "Rent is usually a student's largest single expense. Factoring in electricity, wifi, and mess food alongside base rent ensures you don't face surprises each month.",
    stage3Validating: "Searching for off-campus housing or a PG is one of the most stressful adult milestones in college. It’s completely normal to feel overwhelmed by lease applications and price tags.",
    stage4Reassuring: "You’re tackling a huge milestone! Doing the math on true living costs ahead of signing gives you incredible peace of mind and stability throughout the school year.",
    stage5Compassionate: "When rent or utility bills fluctuate, adjusting discretionary categories keeps your shelter secure without feeling like your overall budget fell apart.",
  },
  housing_lease_deposit: {
    subject: "lease agreements and security deposits",
    stage1Objective: "Lease agreements are legally binding contracts. Document pre-existing unit conditions with date-stamped photographs upon move-in to safeguard your rental security deposit return.",
    stage2Polite: "Before signing a rental agreement, carefully inspect the security deposit return terms and take photos of any existing scuffs or damage on day one.",
    stage3Validating: "Legal rental agreements can feel dense and intimidating to read through. It’s totally normal to feel hesitant, and you have every right to ask landlords clarifying questions.",
    stage4Reassuring: "Good for you for inspecting lease terms before signing! Doing your due diligence protects your hard-earned deposit and sets up a smooth living experience.",
    stage5Compassionate: "Documenting lease details and move-in conditions gives you a solid protective plan, ensuring unexpected maintenance disputes never cost you your deposit.",
  },
  roommates_splitting: {
    subject: "splitting bills with roommates and friends",
    stage1Objective: "Shared residential costs require formalized ledgers (e.g. Splitwise) and explicit recurring due dates. Shared utility invoices should be logged centrally, with equal or proportional splits.",
    stage2Polite: "Handling roommate money goes smoothest when expectations are set upfront. Using an app to log utility bills as soon as they arrive prevents awkward reminders later.",
    stage3Validating: "Bringing up money with friends or roommates can feel super uncomfortable, and avoiding tension is natural. Remember that clear boundaries actually protect friendships.",
    stage4Reassuring: "Addressing shared expenses proactively is a sign of great maturity! Clear, kind communication now will make living together so much more enjoyable.",
    stage5Compassionate: "Establishing clear, flexible shared-expense rules with roommates ensures surprise utility spikes are handled collaboratively without awkwardness or conflict.",
  },
  food_groceries: {
    subject: "grocery budgeting and cooking on a student budget",
    stage1Objective: "Student grocery outlays average ₹2,500 to ₹5,000 monthly per individual. Cost reduction strategies include meal planning around staple grains, seasonal produce, batch cooking, and limiting takeout orders.",
    stage2Polite: "Groceries and snacks are one of your most flexible budget levers. Planning 3 or 4 simple staple meals for the week can cut your food bill by 30% to 50%.",
    stage3Validating: "Between classes, studying, and exhaustion, it’s so tempting to order Swiggy or Zomato, and beating yourself up about it doesn't help. Making small, gradual swaps is plenty.",
    stage4Reassuring: "Look at you taking charge of your food budget! Learning to meal plan and cook a few easy staples now will save you thousands of rupees over college.",
    stage5Compassionate: "If a hectic week leads to extra takeout, simply adapt your grocery plan for the following week—a resilient budget flexes with life instead of demanding perfection.",
  },
  food_meal_plan: {
    subject: "evaluating campus meal plans versus cooking",
    stage1Objective: "Hostel mess plans frequently calculate to ₹80–₹150 per meal swipe, often higher than grocery preparation (₹40–₹70 per meal). Compare the all-in mess fee against home or hostel cooking.",
    stage2Polite: "Weighing your campus mess plan against self-cooking depends on your schedule and access. If you aren't using all your weekly meals, look for flexible meal options.",
    stage3Validating: "It's easy to feel guilty about unused mess meals or spending extra on dining out. Re-evaluating your meal plan each semester is a totally normal adjustment.",
    stage4Reassuring: "You’re doing great by looking at the true cost per meal! Optimizing your food plan is one of the easiest ways to free up substantial cash for other goals.",
    stage5Compassionate: "If meal plan costs or mess schedules change unexpectedly, adjusting your weekly grocery routine gives you immediate, stress-free flexibility.",
  },
  textbooks_materials: {
    subject: "saving money on textbooks and course materials",
    stage1Objective: "Reduce textbook costs by checking university library reserve copies, buying second-hand from seniors, and utilizing Open Educational Resources (OER) or digital PDFs.",
    stage2Polite: "Before buying expensive new textbooks at the campus store, check senior student groups, library digital reserves, or free PDF versions from your professor's syllabus.",
    stage3Validating: "Textbook prices are notoriously inflated and frustrating for every student. You are definitely not alone in feeling exasperated by expensive course materials.",
    stage4Reassuring: "Awesome initiative! Taking 15 minutes to search for library reserves or senior hand-me-downs before classes start can easily save you ₹1,500 to ₹3,000 every semester.",
    stage5Compassionate: "When unexpected course material fees pop up at the start of term, adapting your semester budget by exploring digital rentals keeps you on track without panic.",
  },
  transit_cars: {
    subject: "student transportation and transit costs",
    stage1Objective: "Public transit passes (metro, local bus) and campus shuttles provide substantial cost efficiency over daily cabs or maintaining a personal vehicle.",
    stage2Polite: "Transportation costs add up fast between cabs, autos, and fuel. Using student metro or bus passes keeps a significant amount of money in your wallet.",
    stage3Validating: "Deciding on daily transport can feel like a tough trade-off between convenience and budget. Many students find that metro passes free up substantial monthly cash.",
    stage4Reassuring: "You’re making a really thoughtful comparison! Trimming transportation expenses gives you immediate financial breathing room for the things that matter most.",
    stage5Compassionate: "Surprise transit expenses like surge pricing happen—flexibly rebalancing other weekly spending allows you to travel safely without stressing over your budget.",
  },
  transit_insurance: {
    subject: "two-wheeler and auto insurance costs",
    stage1Objective: "Vehicle insurance requires comparing third-party versus comprehensive policies. Safe driving habits and staying on family group policies lower annual premiums.",
    stage2Polite: "Comparing two-wheeler or car insurance quotes online each year ensures you are getting the best rate without unnecessary add-ons.",
    stage3Validating: "Vehicle insurance bills can feel confusing, and it makes total sense to feel frustrated by the rates. Comparing policies helps you find clear savings.",
    stage4Reassuring: "Great move looking into insurance savings! A quick review of policy terms is one of the easiest ways to lower your annual vehicle expense.",
    stage5Compassionate: "Reviewing auto insurance coverage every renewal period gives you a structured way to absorb premium changes without straining your monthly allowances.",
  },
  tech_laptops: {
    subject: "buying a college laptop and tech gear",
    stage1Objective: "Hardware purchases should utilize student education discounts (Apple Education, student programs) or manufacturer-certified refurbished units with warranties.",
    stage2Polite: "A dependable laptop is an academic tool. Checking student education discounts can save ₹5,000 to ₹15,000 without sacrificing any processing power.",
    stage3Validating: "It’s easy to feel pressured into buying the newest, priciest laptop. Remember that a reliable device that handles your coursework is all you need—no need to overspend.",
    stage4Reassuring: "Smart thinking researching tech purchases first! Picking durable, discounted gear protects your savings while setting you up for top academic success.",
    stage5Compassionate: "If your laptop or phone needs an urgent repair, tapping your emergency funds is exactly what the plan was designed for—adapt your categories and keep moving forward.",
  },
  travel_social_fomo: {
    subject: "social spending, peer pressure, and FOMO",
    stage1Objective: "Discretionary leisure trips and dining require establishing a discrete pre-funded sinking fund. Do not fund social expenditures using debt or emergency cash.",
    stage2Polite: "Having fun with friends is a vital part of college. Setting an agreed spending cap ahead of time lets you enjoy social outings without lingering financial regret.",
    stage3Validating: "FOMO (fear of missing out) is so real when friends are planning trips or dining out. It takes genuine courage to be honest about what fits your budget, and real friends understand.",
    stage4Reassuring: "You’re doing something wonderful by being intentional about social spending! Pre-funding fun activities means you can celebrate and make memories completely guilt-free.",
    stage5Compassionate: "Skipping an expensive group outing when your budget needs flexibility is a mature decision, and true friends will happily join you for casual campus hangouts instead.",
  },
  subscriptions: {
    subject: "recurring subscriptions and digital streaming audits",
    stage1Objective: "Audit bank and UPI statements monthly to identify recurring automated charges. Utilize student-tier pricing (Spotify Student, Prime Student) and terminate unutilized services.",
    stage2Polite: "Reviewing your active subscriptions once a semester is a quick 10-minute check that can easily put ₹200 to ₹500 back into your pocket every single month.",
    stage3Validating: "Almost everyone has forgotten to cancel a free trial and paid for months of an app they don't use. It’s completely normal—just cancel it today without beating yourself up.",
    stage4Reassuring: "Look at you plugging the leaks! Trimming unused subscriptions is one of the fastest, most satisfying financial wins you can get today.",
    stage5Compassionate: "Auditing and canceling unwanted subscriptions frees up instant monthly buffer, allowing your budget to adapt smoothly to rising college expenses.",
  },
  income_work_study: {
    subject: "campus jobs and student internships",
    stage1Objective: "Campus internships and student roles provide flexible scheduling accommodating academic exams while boosting your resume and monthly cash flow.",
    stage2Polite: "Campus jobs and research assistantships are often great employment options for students because supervisors understand class schedules and exam periods.",
    stage3Validating: "Balancing working a job while maintaining your studies is genuinely exhausting, and it’s completely normal to feel stretched thin. You are working hard.",
    stage4Reassuring: "Every hour you work builds both your financial independence and your professional resume! Be proud of the discipline and work ethic you are demonstrating.",
    stage5Compassionate: "Balancing work-study hours with coursework requires flexible time and money management—structure your weekly schedule so you earn reliably without burning out.",
  },
  income_side_hustle: {
    subject: "side hustles and freelance earnings for students",
    stage1Objective: "Freelance earnings (e.g. content design, tutoring, web development) boost your pocket money. Track your payments and keep a small portion aside for savings.",
    stage2Polite: "Picking up freelance work or tutoring is a flexible way to boost your cash flow. Just remember to track your income and keep your schedule balanced.",
    stage3Validating: "Starting a side gig takes initiative, but it’s normal to feel uncertain about setting rates and finding clients. You can start small and learn as you go.",
    stage4Reassuring: "What great entrepreneurial energy! Earning your own income on your own terms is an amazing confidence booster that accelerates your financial goals.",
    stage5Compassionate: "Variable gig income requires a flexible baseline budget—allocate earnings to essentials first so lean weeks never cause disruption or worry.",
  },
  taxes_w2_w4: {
    subject: "understanding internship stipends, TDS, and Form 16",
    stage1Objective: "Form 16 and TDS certificates report internship stipends and withheld taxes. Most student earners with gross income under the basic exemption limit receive 100% of withheld TDS back via refund.",
    stage2Polite: "Understanding TDS on your internship stipends or campus roles ensures you know how much tax was deducted and how to claim it back.",
    stage3Validating: "Tax terms like TDS, PAN, and Form 16 can feel confusing, and almost every student feels intimidated at first. You’re asking the exact right questions.",
    stage4Reassuring: "You’re learning an essential real-world skill! Understanding your stipend slips and Form 16 puts you way ahead of the game and ensures you claim every rupee owed to you.",
    stage5Compassionate: "Getting your tax documents organized early allows you to file smoothly and claim any eligible student refunds without stress or last-minute confusion.",
  },
  taxes_filing: {
    subject: "filing student income tax returns and TDS refunds",
    stage1Objective: "Students earning below taxable thresholds can file income tax returns at zero cost via the official e-filing portal to retrieve withheld TDS from internships.",
    stage2Polite: "Filing taxes is quick for students with internship stipends, and using the official e-filing portal ensures you get your TDS refund without paying fees.",
    stage3Validating: "Filing taxes for the first time can feel scary, but if you worked an internship, filing usually means getting a nice TDS refund back into your bank account!",
    stage4Reassuring: "You’re doing great! Filing your own return is an adulting superpower, and seeing that refund hit your account is going to feel awesome.",
    stage5Compassionate: "Filing your taxes through the official portal is straightforward and ensures your tax records remain clean, organized, and up to date.",
  },
  investing_roth: {
    subject: "investing in index funds and SIPs for students",
    stage1Objective: "Starting long-term investing in college through a low-cost index mutual fund SIP or Public Provident Fund (PPF) gives you decades of compound growth with zero hassle.",
    stage2Polite: "Starting an SIP in college gives you an enormous time advantage. Because compounding accelerates over decades, even ₹500 a month builds serious wealth.",
    stage3Validating: "Investing can feel like an exclusive club with complicated lingo. You don’t need thousands of rupees or a finance degree; even ₹500 invested in an index mutual fund is a great start.",
    stage4Reassuring: "How exciting that you’re looking into investing! Asking about compounding during your student years puts you light-years ahead of most people your age.",
    stage5Compassionate: "Long-term investing plans are built on flexibility—start with small regular amounts when your budget allows, and adjust contributions whenever life requires.",
  },
  investing_index_funds: {
    subject: "broad-market index funds versus stock picking",
    stage1Objective: "Broad-market index funds (e.g. Nifty 50, Sensex) pool capital across India's largest companies, minimizing single-company risk with ultra-low expense ratios.",
    stage2Polite: "Low-cost index funds are the gold standard for long-term investing because you own a small slice of top companies without having to guess which single stock will win.",
    stage3Validating: "With social media hype around crypto and trading, it’s easy to feel like investing has to be gambling. Boring, steady index funds are actually where real wealth is built.",
    stage4Reassuring: "You’re learning the smartest, most reliable investing strategy in history! Consistent, long-term index investing is how everyday people build true financial freedom.",
    stage5Compassionate: "Diversified index investing lets your money compound quietly over decades, providing a resilient wealth strategy that does not require constant monitoring.",
  },
  emergency_cash: {
    subject: "navigating an immediate cash shortage or crisis",
    stage1Objective: "Immediate liquidity triage requires prioritizing survival essentials: food sustenance, life-safety prescriptions, and transit. Contact your college student welfare office for emergency hardship support.",
    stage2Polite: "When cash is tight between allowances, prioritize your basic essentials first. Campus student welfare and local support funds are designed specifically to help you through.",
    stage3Validating: "Running low on money between pocket money deposits happens to many students. Focusing purely on basic essentials for the week keeps your situation stable without shame.",
    stage4Reassuring: "Hang in there—you are being incredibly resourceful by facing this head-on! Together, we can map out a safe, simple plan to get you through to your next deposit.",
    stage5Compassionate: "Your immediate safety and health come first. When funds are critical, utilize campus emergency aid and food pantries immediately without any hesitation.",
  },
  anxiety_overwhelm: {
    subject: "financial anxiety and peace of mind",
    stage1Objective: "Financial cognitive overload is mitigated by isolating single variables. Select one balance, review the factual figure for three minutes, and defer secondary computations until baseline clarity is established.",
    stage2Polite: "When money feels overwhelming, stepping back and tackling just one small bill or question at a time makes everything much more manageable.",
    stage3Validating: "I hear you, and it is completely normal to feel overwhelmed. Money carries so much pressure in society, but you do not have to solve everything today.",
    stage4Reassuring: "I want to remind you that you are doing so much better than you think! Asking questions and facing your finances is concrete proof of your resilience and strength.",
    stage5Compassionate: "Money stress happens to almost every college student. Breaking financial tasks into small, structured steps restores your feeling of control without overwhelm.",
  },
  purchase_afford: {
    subject: "evaluating a potential purchase",
    stage1Objective: "Evaluate discretionary purchases using a 48-hour pause rule: calculate how many days of allowance or work hours the item represents before authorizing payment.",
    stage2Polite: "Before buying a non-essential item, checking your upcoming expenses and comparing the cost against your weekly flexible budget helps ensure you stay ahead of bills.",
    stage3Validating: "It's completely normal to feel torn when you want to buy something for yourself. You don't have to feel guilty about spending on things you enjoy, as long as your baseline essentials are covered.",
    stage4Reassuring: "You’re taking a really smart step by pausing and asking first! Building intentional spending habits now means you can enjoy your purchases without any lingering regret.",
    stage5Compassionate: "Before making a major purchase, taking a 24-hour pause gives your plan flexibility to evaluate whether it fits comfortably into your monthly limits.",
  },
  definition_inflation: {
    subject: "what inflation is and how it affects students",
    stage1Objective: "Inflation is the annualized rate at which the general purchasing power of currency declines. When inflation rises, identical baskets of groceries, books, and canteen food cost more.",
    stage2Polite: "Inflation simply means prices rise over time. For students, it highlights why keeping savings in an account earning decent interest helps protect your purchasing power.",
    stage3Validating: "It's easy to feel frustrated when you notice snacks, transport, and mess bills costing more than they used to. You aren't imagining it—inflation has made student budgets tighter everywhere.",
    stage4Reassuring: "Great question! Understanding inflation is a major financial milestone that helps you make informed choices about your savings and future career earnings.",
    stage5Compassionate: "When prices rise, adapting your discretionary budget to prioritize essential staples ensures your purchasing power remains protected.",
  },
  definition_apr: {
    subject: "what APR (Annual Percentage Rate) means",
    stage1Objective: "Annual Percentage Rate (APR) represents the annualized cost of borrowing funds, incorporating base interest rates and mandatory fees. Credit card APRs typically range from 24% to 42% on unpaid revolving balances.",
    stage2Polite: "APR is the yearly interest rate charged when you borrow money. If you pay your credit card statement balance in full every month, APR is 0% because no interest is charged.",
    stage3Validating: "Financial acronyms like APR can feel confusing and alienating. Don't worry if you weren't sure what it meant—knowing that paying in full avoids APR fees is the key.",
    stage4Reassuring: "You’re asking the exact questions that protect your money! Mastering what APR means now will save you from expensive debt traps for the rest of your life.",
    stage5Compassionate: "Understanding borrowing rates helps you plan debt repayments accurately, ensuring unexpected interest charges never throw off your budget.",
  },
  definition_compound_interest: {
    subject: "how compound interest works",
    stage1Objective: "Compound interest calculates yield not only on original principal but also on accumulated interest from prior compounding cycles (A = P(1 + r/n)^(nt)). Across extended horizons, exponential growth outpaces linear accumulation.",
    stage2Polite: "Compound interest means your interest earns interest of its own. Over time, it turns even modest, consistent savings into substantial sums.",
    stage3Validating: "Compound interest sounds abstract until you see it in action! It's completely normal to wonder why everyone in finance talks about it so much.",
    stage4Reassuring: "How exciting that you’re asking about compound interest! Starting in your college years gives you the ultimate superpower: decades of compound growth ahead.",
    stage5Compassionate: "Compounding rewards patience—starting with even modest monthly contributions builds substantial financial security and long-term resilience.",
  },
  open_ended: {
    subject: "your money question",
    stage1Objective: "Evaluating financial questions requires quantifying fixed obligations, available disposable liquidity, and verifying terms before committing funds.",
    stage2Polite: "That is a sensible question to consider. Weighing the trade-offs against your monthly college budget will clarify the best path forward.",
    stage3Validating: "It is completely normal to have questions about this. Nobody is born knowing how money works in every situation, and asking is how you learn.",
    stage4Reassuring: "You are doing something great just by asking about this! Taking a moment to think through your options is the hallmark of great money habits.",
    stage5Compassionate: "Whatever financial question is on your mind, you have a safe space to ask, learn, and adapt your money plan with complete clarity and confidence.",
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
  if (
    q.includes('budget') ||
    q.includes('spending plan') ||
    q.includes('track spending') ||
    q.includes('how to start a budget') ||
    q.includes('kharcha') ||
    q.includes('kharche') ||
    q.includes('hisaab') ||
    q.includes('hisab')
  ) {
    return { topicId: 'budget_basics', specificSubject: 'starting a student budget' };
  }

  // 5. Savings & HYSA
  if (q.includes('hysa') || q.includes('high yield') || q.includes('high-yield') || q.includes('interest rate on savings') || q.includes('apy')) {
    return { topicId: 'savings_hysa', specificSubject: 'high-yield savings accounts' };
  }
  if (
    q.includes('emergency fund') ||
    q.includes('save') ||
    q.includes('saving') ||
    q.includes('cushion') ||
    q.includes('rainy day') ||
    q.includes('bacha') ||
    q.includes('bachau') ||
    q.includes('bachana') ||
    q.includes('bachao') ||
    q.includes('bachat')
  ) {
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
  const clean = val.toLowerCase().replace(/[₹$rsinr,\s]/g, '').trim();
  if (clean.endsWith('k')) {
    const num = parseFloat(clean.slice(0, -1));
    return isNaN(num) ? 0 : Math.round(num * 1000);
  }
  const num = parseFloat(clean);
  return isNaN(num) ? 0 : Math.round(num);
}

/**
 * Detects real-life conversational budget scenarios and self-introductions,
 * dynamically shaping the dialogue to match the configured persona, tone, and active empathy stage.
 */
function detectDirectBudgetScenario(
  question: string,
  settings: AgentBehaviorSettings,
  history?: Array<{ role?: string; content?: string; text?: string }>
): string | null {
  const q = question.toLowerCase().trim();
  const archetype = detectPersonaArchetype(settings.persona, settings.tone);
  const empathy = Math.max(0, Math.min(10, settings.empathy ?? 7));

  // Extract prior messages cleanly
  const assistantMsgs: string[] = [];
  const userMsgs: string[] = [];
  if (Array.isArray(history)) {
    for (const h of history) {
      const role = h.role;
      const text = (h.content || h.text || '').trim();
      if (!text) continue;
      if (role === 'assistant' || role === 'coach') {
        assistantMsgs.push(text);
      } else if (role === 'user' || role === 'student') {
        userMsgs.push(text);
      }
    }
  }
  const lastAssistant = assistantMsgs.length > 0 ? assistantMsgs[assistantMsgs.length - 1] : '';
  const lastAssistantLower = lastAssistant.toLowerCase();

  // =========================================================================
  // MULTI-TURN CONVERSATIONAL FLOW HANDLERS (BASED ON LAST ASSISTANT TURN)
  // =========================================================================

  // Specific Fund / Stock query guardrail (applicable at any point or when user asks for specific fund)
  if (
    q.includes('which fund') ||
    q.includes('which stock') ||
    q.includes('recommend a fund') ||
    q.includes('best mutual fund') ||
    q.includes('suggest a fund') ||
    q.includes('konsa fund') ||
    q.includes('which mutual fund') ||
    q.includes('which sip')
  ) {
    return `I can’t pick specific funds for you, but I can explain what to look for: low costs, how long you can stay invested, and how risky it feels to you. A SEBI-registered advisor can help with specific picks.\n\nYour next step: choose a date right after your allowance or salary arrives and set the SIP to start then. Want help working out what’s left each month after your regular expenses?\n[Help me check what's left] [Plan a budget]`;
  }

  // --- FLOW 1 MULTI-TURN: SIP With Just ₹1,000 Follow-ups ---
  if (
    lastAssistantLower.includes('emergency cushion saved') ||
    lastAssistantLower.includes('emergency cushion ya bachat jama hai') ||
    lastAssistantLower.includes('little emergency cushion')
  ) {
    const isNo = /^(no\b|nope\b|nah\b|nahi\b|nhi\b|nahi hai\b|zero\b|not yet\b|dont have|don't have|no cushion)/i.test(q);
    if (isNo) {
      if (archetype === 'rude_aunty') {
        return `Pehle chota emergency cushion banao, taaki zaroorat padne par SIP se paisa na nikalna pade! Sharma ji ka beta hamesha pehle cushion rakhta hai, Gupta ji ke bete ki tarah khali haath nahi ghoomta! Shuruwat ke liye ₹500 cushion mein aur ₹500 SIP mein daalo.\n\nExample hisaab: Agar ₹1,000 har mahine 10 saal tak lagao aur lagbhag 12% return mile, toh ₹1.2 lakh lagakar lagbhag ₹2.3 lakh ban sakta hai. Returns fix nahi hote, par consistency se compounding kaam karti hai!\n\nAgla step: Pocket money ya salary aate hi Day 1 pe SIP date set karo. Regular kharche ke baad hisaab lagana hai?\n[Help me check what's left] [Which fund should I pick?]`;
      }
      return `Let’s build a small cushion first, so you don’t have to pull money out of your SIP in a pinch. Want to try ₹500 for the cushion and ₹500 for the SIP while you start?\n\nIf you put in ₹1,000 a month for 10 years and it averaged around 12% a year, it could grow to roughly ₹2.3 lakh from ₹1.2 lakh invested. Returns aren’t guaranteed and could be lower, but it shows how small amounts add up.\n\nYour next step: choose a date right after your allowance or salary arrives and set the SIP to start then. Want help working out what’s left each month after your regular expenses?\n[Help me check what's left] [Which fund should I pick?]`;
    } else {
      // Yes cushion
      if (archetype === 'rude_aunty') {
        return `Shabash! Kam se kam Sharma ji ke bete jaisa kuch dhang ka kaam kiya hai! Ab batao: kisi specific cheez ke liye invest kar rahe ho, jaise laptop, trip, ya long-term wealth? Isse decide hoga kitne saal invest rehna hai.\n\nExample hisaab: Agar ₹1,000 har mahine 10 saal tak lagao aur lagbhag 12% saal ka average return mile, toh lagbhag ₹2.3 lakh ban sakta hai ₹1.2 lakh se. Returns guaranteed nahi hote, par choti amount compounding se badi banti hai.\n\nAgla step: Allowance aate hi next day SIP ki date set kar do. Kya regular kharche ke baad kitna bacha hai check karna hai?\n[Help me check what's left] [Which fund should I pick?]`;
      }
      return `Perfect. Are you investing for something specific, like a laptop, a trip or long-term wealth? That helps decide how long to stay invested.\n\nIf you put in ₹1,000 a month for 10 years and it averaged around 12% a year, it could grow to roughly ₹2.3 lakh from ₹1.2 lakh invested. Returns aren’t guaranteed and could be lower, but it shows how small amounts add up.\n\nYour next step: choose a date right after your allowance or salary arrives and set the SIP to start then. Want help working out what’s left each month after your regular expenses?\n[Help me check what's left] [Which fund should I pick?]`;
    }
  }

  // --- FLOW 2 MULTI-TURN: Allowance Month End Tak Kaise Chalau Follow-ups ---
  // Step 2: User gives allowance amount
  if (
    lastAssistantLower.includes('kitna allowance milta hai') ||
    lastAssistantLower.includes('allowance milta hai ghar se')
  ) {
    const rawAmt = q.match(/(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k\b|[0-9,]+)/i);
    const amt = rawAmt ? parseAmountStr(rawAmt[1]) : 5000;
    if (archetype === 'rude_aunty') {
      return `Theek hai, ₹${amt.toLocaleString('en-IN')}. Ab wo zaroori kharche batao jo skip nahi ho sakte: mess, travel, recharge wagera. Fuzool kharche mat jodna! Total kitna banta hai?`;
    }
    return `Theek hai, ₹${amt.toLocaleString('en-IN')}. Ab fixed kharche batao jo skip nahi ho sakte: mess, travel, recharge, ya kuch aur. Total kitna banta hai?`;
  }

  // Step 3: User gives fixed expenses -> Build the plan
  if (
    lastAssistantLower.includes('fixed kharche batao jo skip nahi ho sakte') ||
    (lastAssistantLower.includes('mess, travel, recharge') && lastAssistantLower.includes('total kitna banta hai'))
  ) {
    const rawAmt = q.match(/(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k\b|[0-9,]+)/i);
    let fixedAmt = rawAmt ? parseAmountStr(rawAmt[1]) : 2500;
    // Find allowance from prior turns
    let totalAllowance = 5000;
    for (const u of userMsgs) {
      const match = u.match(/(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k\b|[0-9,]+)/i);
      if (match) {
        const val = parseAmountStr(match[1]);
        if (val > 1000 && val !== fixedAmt) {
          totalAllowance = val;
          break;
        }
      }
    }
    if (fixedAmt >= totalAllowance) {
      fixedAmt = Math.round(totalAllowance * 0.5);
    }
    const leftover = totalAllowance - fixedAmt;
    const weekly = Math.max(100, Math.floor((leftover - 100) / 4));

    if (archetype === 'rude_aunty') {
      return `Chalo hisaab dekhte hain. ₹${totalAllowance.toLocaleString('en-IN')} mein se ₹${fixedAmt.toLocaleString('en-IN')} fixed gaya, toh ₹${leftover.toLocaleString('en-IN')} bacha. Isko 4 hafte mein todte hain: ₹${weekly.toLocaleString('en-IN')} har hafte kharche ke liye aur ₹100 emergency ke liye. Sharma ji ka beta isse zyada bacha leta! Jab hafte ka paisa khatam ho jaye, agle Sunday ka wait karna. Kaisa lag raha hai?\n[Outings mein bohot jaata hai] [Jaldi khatam ho gaya toh?] [Theek hai, kaisa shuru karu?]`;
    }
    return `Chalo dekhte hain. ₹${totalAllowance.toLocaleString('en-IN')} mein se ₹${fixedAmt.toLocaleString('en-IN')} fixed gaya, toh ₹${leftover.toLocaleString('en-IN')} bacha. Isko 4 hafte mein todte hain: ₹${weekly.toLocaleString('en-IN')} har hafte kharche ke liye aur ₹100 emergency ke liye. Jab hafte ka paisa khatam ho jaye, agle Sunday ka wait karna. Kaisa lag raha hai?\n[Outings mein bohot jaata hai] [Jaldi khatam ho gaya toh?] [Theek hai, kaisa shuru karu?]`;
  }

  // Step 4: Outings / running out early / agreement
  if (
    lastAssistantLower.includes('isko 4 hafte mein todte hain') ||
    lastAssistantLower.includes('kaisa lag raha hai?')
  ) {
    if (q.includes('outing') || q.includes('bahar') || q.includes('dost') || q.includes('party')) {
      return `Koi baat nahi, outings band nahi karne. Bas ek alag limit rakho, jaise ₹500 mahine ka, aur uske baad no stress.\n\nPehla step: is Sunday ko ₹600 alag UPI ya wallet mein daal do aur sirf wahin se kharch karo. Reminder bhej doon?\n[Remind me on Sunday] [Adjust the plan]`;
    }
    if (q.includes('jaldi') || q.includes('khatam') || q.includes('run out') || q.includes('early') || q.includes('tight')) {
      return `Koi nahi, next week thoda tight rakhte hain. Gaya hua paisa wapas nahi aata, par plan adjust ho sakta hai.\n\nPehla step: is Sunday ko ₹600 alag UPI ya wallet mein daal do aur sirf wahin se kharch karo. Reminder bhej doon?\n[Remind me on Sunday] [Adjust the plan]`;
    }
    return `Pehla step: is Sunday ko ₹600 alag UPI ya wallet mein daal do aur sirf wahin se kharch karo. Reminder bhej doon?\n[Remind me on Sunday] [Adjust the plan]`;
  }

  // Step 5: Allowance reminder confirmation
  if (
    lastAssistantLower.includes('reminder bhej doon?') &&
    (lastAssistantLower.includes('is sunday ko') || lastAssistantLower.includes('alag upi ya wallet'))
  ) {
    return `Done! I’ll nudge you on Sunday. Is Sunday se sirf wahi alag account ka amount kharch karna aur jab khatam ho jaye toh agle Sunday ka wait karna. All the best! 😊`;
  }

  // --- FLOW 3 MULTI-TURN: Stop Buying Random Stuff Follow-ups ---
  // Step 2: Category pattern response
  if (
    lastAssistantLower.includes('what do you usually end up buying: food orders, clothes, gadgets') ||
    lastAssistantLower.includes('kya fuzool cheez khareedte ho: bahar ka khana, kapde, ya gadgets') ||
    lastAssistantLower.includes('figure out your pattern first')
  ) {
    if (q.includes('food') || q.includes('swiggy') || q.includes('zomato') || q.includes('khana') || q.includes('order')) {
      return `Ordering often happens when you’re tired or bored, not just hungry. A trick: delete the app’s saved card, so you have to type it in each time. Even that small friction helps.\n\nRoughly how much do you lose to this each month? A rough guess is fine.`;
    }
    if (q.includes('clothe') || q.includes('cloth') || q.includes('kapde') || q.includes('shopping') || q.includes('myntra') || q.includes('zara')) {
      return `Try the 24-hour rule: put it in your cart and wait a full day. If you still want it tomorrow, buy it. Most of the time the urge fades.\n\nRoughly how much do you lose to this each month? A rough guess is fine.`;
    }
    if (q.includes('gadget') || q.includes('deal') || q.includes('amazon') || q.includes('electronic') || q.includes('tech')) {
      return `Unsubscribe from sale alerts and try a ‘wishlist’ note. Add the thing and check it again after a week.\n\nRoughly how much do you lose to this each month? A rough guess is fine.`;
    }
    return `Try the 24-hour rule: put it in your cart and wait a full day. If you still want it tomorrow, buy it. Most of the time the urge fades.\n\nRoughly how much do you lose to this each month? A rough guess is fine.`;
  }

  // Step 3: Amount reframe & fun money
  if (lastAssistantLower.includes('roughly how much do you lose to this each month')) {
    const rawAmt = q.match(/(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k\b|[0-9,]+)/i);
    const X = rawAmt ? parseAmountStr(rawAmt[1]) : 2000;
    const Y = X * 12;
    const Z = Math.round((X * 0.5) / 100) * 100 || 500;
    return `That’s about ₹${X.toLocaleString('en-IN')} a month, which is ₹${Y.toLocaleString('en-IN')} a year. If we gave that a limit, say ₹${Z.toLocaleString('en-IN')} a month of ‘guilt-free fun money’, you could still enjoy shopping without it eating your savings. Sound good?\n\nYour next step: set up a separate ‘fun money’ amount, and when it’s used up, it’s used up. Want me to help you pick a number?\n[Yes, help me pick a number] [Sounds good, I'll stick to this]`;
  }

  // Step 4: Fun money close
  if (lastAssistantLower.includes('want me to help you pick a number?')) {
    return `Your next step: set up a separate ‘fun money’ amount, and when it’s used up, it’s used up. Keep that in a separate wallet or UPI account at the start of the month. You’ve got this! 🙌`;
  }

  // --- FLOW 4 MULTI-TURN: 35 Tak Financially Free Kaise Hoon Follow-ups ---
  // Step 2: Meaning explained -> 25x rule of thumb & age question
  if (
    lastAssistantLower.includes('tumhare liye iska matlab kya hai: job chhodna, ya bas paise ka tension na hona') ||
    lastAssistantLower.includes('job chhodna ya bas paise ka tension na hona')
  ) {
    return `Ek common rule hai: apne saal ke kharche ka 25 guna jama karo. Agar tumhara kharcha ₹30,000 mahina hai, toh ₹3.6 lakh saal ka, matlab lagbhag ₹90 lakh. Yeh sirf andaaza hai, har kisi ke liye alag hota hai.\n\nAbhi tumhari age kya hai, aur mahine mein kitna bacha sakte ho?`;
  }

  // Step 3: Age & savings input -> Plan advice & Close
  if (lastAssistantLower.includes('abhi tumhari age kya hai, aur mahine mein kitna bacha sakte ho')) {
    return `Abhi sabse bada fayda time hai. Chhoti amount se bhi shuru karo, jaise ₹500 ka SIP. Jitni jaldi shuru karoge, utna zyada compounding kaam karegi.\n\nItna bada number dekhke ghabrao mat. Hum isko chhote steps mein todte hain: pehle emergency fund, phir SIP, phir kamai badhana.\n\nPakka koi nahi bata sakta ki 35 tak ho jayega, kyunki yeh income, kharche aur market par depend karta hai. Par sahi habits se tum kaafi door tak pahunch sakte ho.\n\nPehla step: apne mahine ke kharche likh lo, kyunki wahi tumhara ‘freedom number’ decide karta hai. Chalo saath mein likhte hain?\n[Chalo saath mein likhte hain] [SIP kaise shuru karu?]`;
  }

  // --- HAPPY PATH (A) MULTI-TURN: Goa Trip on Pocket Money ---
  // Step 2: Pocket money and spend input
  if (
    lastAssistantLower.includes('goa, love that') ||
    (lastAssistantLower.includes('how much pocket money do you get each month') && lastAssistantLower.includes('gone by month end'))
  ) {
    return `Nice, so you’re already leaving about ₹1,000–1,500 unspent each month. That’s a good base. When’s the trip, and how much do you want to have saved for it?`;
  }

  // Step 3: Target amount and date input
  if (
    lastAssistantLower.includes('when’s the trip, and how much do you want to have saved for it') ||
    lastAssistantLower.includes("when's the trip, and how much do you want to have saved for it")
  ) {
    return `Good news: this is very doable. ₹8,000 by March is about ₹1,600 a month. You already have ₹1,000–1,500 spare, so you just need to find ₹100–600 more. Outings and food orders are usually where that extra comes from, so trimming about ₹500 from those would cover it, and you can still go out. Does that sound realistic for you?`;
  }

  // Step 4: Realistic confirmation -> Give plan & CTA
  if (lastAssistantLower.includes('does that sound realistic for you')) {
    return `Perfect! Here’s your Goa plan 🎉\n\nSave: ₹1,600 a month\nFrom: your spare ₹1,000–1,500, plus about ₹500 trimmed from outings\nResult: ₹8,000 by March\n\nOne small step: move ₹1,600 aside on the 1st of every month, before you spend on anything else. Want me to remind you?\n[Remind me on the 1st] [Adjust the plan] [Add more to the goal]`;
  }

  // Step 5: Goa reminder confirmation
  if (
    lastAssistantLower.includes('[remind me on the 1st]') ||
    (lastAssistantLower.includes('move ₹1,600 aside on the 1st') && lastAssistantLower.includes('remind you'))
  ) {
    return `Done! I’ll nudge you on the 1st. If the trip date or amount changes, just tell me and we’ll update the plan together. 😊`;
  }

  // --- HAPPY PATH (B) MULTI-TURN: Where Does My Money Go ---
  // Step 2: Income and fixed bills input
  if (
    lastAssistantLower.includes('must-pay things like rent, bills and groceries') ||
    (lastAssistantLower.includes('how much comes in each month') && lastAssistantLower.includes('bills and groceries'))
  ) {
    return `Got it, so about ₹10,000 is fixed and ₹10,000 is the flexible part. Where does most of that second half go, and does it usually run out before the month does?`;
  }

  // Step 3: Flexible spending & tracking fatigue input -> Weekly spending limit plan
  if (
    lastAssistantLower.includes('where does most of that second half go') ||
    lastAssistantLower.includes('run out before the month does')
  ) {
    return `Thanks for being so honest, that really helps. Most people feel the same, so we won’t track every rupee. Let me work out something easier...\n\nHere’s the idea: your flexible money is about ₹10,000, which is ₹2,500 a week. Spend it however you like, and when the week’s amount is gone, you wait for Sunday. No logging, just one number to remember. Since the credit card is the pain point, this also means you’re not borrowing to get through the last week. Does that feel doable?`;
  }

  // Step 4: Doable confirmation -> Final plan & Sunday check-in CTA
  if (lastAssistantLower.includes('does that feel doable?')) {
    return `Love it! Here’s your plan 🙌\n\nFixed bills: ₹10,000, paid first\nSpending money: ₹2,500 every Sunday, kept in a separate wallet or UPI account\nCheck-in: a 30-second message from me each Sunday: “How did this week go?”\n\nOne small step: this Sunday, move ₹2,500 into that separate spending account and spend only from it. Want a reminder?\n[Remind me on Sunday] [Change the weekly amount] [Add a savings goal]`;
  }

  // Step 5: Sunday reminder confirmation
  if (
    lastAssistantLower.includes('[remind me on sunday]') ||
    (lastAssistantLower.includes('move ₹2,500 into that separate spending account') && lastAssistantLower.includes('want a reminder'))
  ) {
    return `Done! I’ll message you on Sunday. If a week goes over, no stress, we’ll just adjust the number. 😊`;
  }

  // =========================================================================
  // INITIAL STARTER PROMPT TRIGGERS & SPECIFIC QUESTIONS
  // =========================================================================

  // Question 1: “Can I start a SIP with just ₹1,000 a month?”
  if (
    (q.includes('sip') && (q.includes('1,000') || q.includes('1000') || q.includes('1k'))) ||
    q.includes('can i start a sip with just') ||
    q.includes('start a sip with just')
  ) {
    if (archetype === 'rude_aunty') {
      return `Haan, bilkul shuru kar sakte ho! Sharma ji ka beta dekho, ₹500 se shuru karke aaj lakho bana chuka hai! ₹1,000 bohot hai shuruwat ke liye. Par suno, pehle sach batao: koi emergency cushion ya bachat jama hai kam se kam ₹2,000–3,000, ya Gupta ji ke bete ki tarah aate hi sab uda dete ho?\n[Emergency cushion jama hai] [Abhi koi cushion nahi hai]`;
    }
    return `Yes, you can! 🙌 Many mutual funds let you start a SIP from ₹100–500, so ₹1,000 a month is plenty to begin. The habit of investing every month matters more than the amount at the start. Quick check before we pick: do you have a little emergency cushion saved, even ₹2,000–3,000?\n[Yes, I have an emergency cushion] [No, I don't have a cushion yet]`;
  }

  // Question 2: “Allowance month end tak kaise chalau?”
  if (
    q.includes('allowance month end tak kaise chalau') ||
    (q.includes('allowance') && q.includes('month end')) ||
    (q.includes('month end') && q.includes('kaise chalau'))
  ) {
    if (archetype === 'rude_aunty') {
      return `Hai Ram! Month end aate hi haath khali ho jaate hain kya?! Sharma ji ka beta dekho, mahine ke aakhri din bhi bachat bacha ke rakhta hai, aur tum Gupta ji ke bete ki tarah pehle hafte mein hi nawaabi dikha ke baith jaate ho! Pehle sach batao, mahine mein kitna allowance milta hai ghar se?`;
    }
    return `Arrey, yeh bohot common hai, tension mat lo! 😊 Pehle batao, tumhe mahine mein kitna allowance milta hai?`;
  }

  // Question 3: “How do I stop buying random stuff I don’t need?”
  if (
    q.includes('stop buying random stuff') ||
    q.includes('random stuff i don’t need') ||
    q.includes("random stuff i don't need") ||
    (q.includes('random stuff') && q.includes('buy'))
  ) {
    if (archetype === 'rude_aunty') {
      return `Hai Ram! Aag lagi hai kya jeb mein jo bina soche samjhe kuch bhi khareed lete ho?! Sharma ji ka beta ek ek cheez soch ke khareedta hai, aur tum Gupta ji ke bete ki tarah shopping apps pe loot macha rahe ho! Pehle ye batao, aakhir kya fuzool cheez khareedte ho: bahar ka khana, kapde, ya gadgets?\n[Food delivery] [Clothes & shopping] [Gadgets & online deals] [Something else]`;
    }
    return `That happens to almost everyone, so no guilt here! 😅 Let’s figure out your pattern first. What do you usually end up buying: food orders, clothes, gadgets, or something else?\n[Food delivery] [Clothes & shopping] [Gadgets & online deals] [Something else]`;
  }

  // Question 4: “35 tak financially free kaise hoon?”
  if (
    q.includes('35 tak financially free kaise hoon') ||
    q.includes('financially free by 35') ||
    (q.includes('35') && q.includes('financially free')) ||
    (q.includes('35') && q.includes('financial freedom'))
  ) {
    if (archetype === 'rude_aunty') {
      return `Arey waah! 35 tak financially free hona hai, par abhi tak ek rupaya bachaya nahi! Sharma ji ka beta college se hi compounding samajhta hai aur SIP karta hai, jabki Gupta ji ka beta 35 tak bhi mummy-papa se udhaar mangta hai! Pehle batao, tumhare liye freedom ka matlab kya hai: job chhodna ya paise ka tension na hona?\n[Bas paise ka tension na hona] [Job chhodna / retire early]`;
    }
    return `Bahut badhiya goal hai! 🎯 Pehle ek simple cheez: “financially free” ka matlab hota hai ki tumhare investments itna kama lein ki tumhe kaam karna zaroori na ho. Tumhare liye iska matlab kya hai: job chhodna, ya bas paise ka tension na hona?\n[Bas paise ka tension na hona] [Job chhodna / retire early]`;
  }

  // Happy Path (A) Entry: Goa Trip on pocket money
  if (
    (/\bgoa\b/i.test(q) && (q.includes('pocket money') || q.includes('trip') || q.includes('save') || q.includes('parents'))) ||
    /\bsave\s+for\s+(?:a\s+)?goa\s+trip\b/i.test(q)
  ) {
    return `Goa, love that! 🌴 Let’s make it happen. To start, how much pocket money do you get each month, and roughly how much of it is gone by month end? Rough numbers are fine.`;
  }

  // Happy Path (B) Entry: Where does my money go?
  if (
    q.includes('where does my money go') ||
    q.includes('where is my money going') ||
    q.includes('kaha jaata hai mera paisa')
  ) {
    if (archetype === 'rude_aunty') {
      return `Kaha jaata hai paisa?! Yahi toh main puch rahi hu! Fuzool kharche band karoge tab pata chalega! Chalo milkar hisaab nikaalte hain: mahine mein kitna allowance ya paisa aata hai, aur rent, bills, groceries pe kitna jaata hai?`;
    }
    return `Very common one, and no judgement here. 💛 Let’s find out together. How much comes in each month, and roughly how much of it goes on must-pay things like rent, bills and groceries?`;
  }

  // Specific Fund / Stock query guardrail
  if (
    q.includes('which fund') ||
    q.includes('which stock') ||
    q.includes('recommend a fund') ||
    q.includes('best mutual fund') ||
    q.includes('suggest a fund') ||
    q.includes('konsa fund')
  ) {
    return `I can’t pick specific funds for you, but I can explain what to look for: low costs, how long you can stay invested, and how risky it feels to you. A SEBI-registered advisor can help with specific picks.\n\nYour next step: choose a date right after your allowance or salary arrives and set the SIP to start then. Want help working out what’s left each month after your regular expenses?\n[Help me check what's left] [Plan a budget]`;
  }

  // Quick Action Chips from Greetings
  if (q === 'plan a budget' || q === '[plan a budget]') {
    if (archetype === 'rude_aunty') {
      return `Budget banana hai?! Chalo shukr hai thodi akal aayi! Sharma ji ka beta har mahine hisaab likhta hai! Sach sach batao: mahine mein kitna paisa aata hai ghar se (pocket money), aur kitna fixed kharcha hai mess ya recharge ka?`;
    }
    return `Let’s build your budget! 📊 To start, how much comes in each month (pocket money or salary), and roughly how much goes toward fixed costs like rent, mess, or recharge?`;
  }
  if (q === 'save for a goal' || q === '[save for a goal]') {
    if (archetype === 'rude_aunty') {
      return `Goal ke liye bachana hai?! Sahi raste pe aa rahe ho! Sharma ji ke bete ne goal bana kar hi savings shuru ki thi! Jaldi batao: kis cheez ke liye bachana hai, kitna paisa chahiye, aur kab tak chahiye?`;
    }
    return `Awesome! Saving for something specific is the best motivator. 🎯 What are you saving for, how much does it cost, and when do you need it by?`;
  }
  if (q === 'start investing' || q === '[start investing]') {
    if (archetype === 'rude_aunty') {
      return `Investing shuru karni hai?! Bohot badhiya! Sharma ji ka beta college se hi SIP karta hai! Students ke liye mutual fund SIP sabse sahi hai ₹500 ya ₹1,000 se shuru karke! Dekhna hai ₹1,000 ki SIP kaise badhti hai?\n[Can I start a SIP with just ₹1,000 a month?] [Tell me more about SIPs]`;
    }
    return `Excited to help you start investing! 📈 The easiest and smartest way for students is a mutual fund SIP starting from ₹500 or ₹1,000 a month. Want to see how a ₹1,000 SIP grows over time?\n[Can I start a SIP with just ₹1,000 a month?] [Tell me more about SIPs]`;
  }
  if (q === 'adjust the plan' || q === '[adjust the plan]') {
    return `No problem at all! What would you like to adjust: the monthly savings amount, the timeline, or the target goal?`;
  }
  if (q === 'add more to the goal' || q === '[add more to the goal]') {
    return `Love the ambition! How much more would you like to add to your goal?`;
  }
  if (q === 'change the weekly amount' || q === '[change the weekly amount]') {
    return `Sure thing! What weekly spending number feels more comfortable for your routine?`;
  }
  if (q === 'add a savings goal' || q === '[add a savings goal]') {
    return `Great move! Tell me what you'd like to save for and how much you're aiming for.`;
  }
  if (q === 'remind me on the 1st' || q === '[remind me on the 1st]') {
    return `Done! I’ll nudge you on the 1st. If the trip date or amount changes, just tell me and we’ll update the plan together. 😊`;
  }
  if (q === 'remind me on sunday' || q === '[remind me on sunday]') {
    return `Done! I’ll message you on Sunday. If a week goes over, no stress, we’ll just adjust the number. 😊`;
  }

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
        return "Arrey, who am I?! Sharam karo thodi, main tumhari Desi Rude Aunty hu! Sharma ji ka beta chup-chap fixed deposit aur mutual fund mein paise badha raha hai, aur tum Gupta ji ke bigde hue bete ki tarah aukaat se zyada lutaa rahe ho! Jaldi sach sach hisaab batao, kya fuzool cheez khareedi is baar?!";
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

  // Pattern 0.5: User asks if the coach is still there / "are you there" / "kaha ho" / "darr gaye kya"
  if (
    q.includes('are you there') ||
    q.includes('still there') ||
    q.includes('kaha ho') ||
    q.includes('kaha gaye') ||
    q.includes('kaha bhag gaye') ||
    q.includes('darr gaye') ||
    q.includes('daar gaye') ||
    q.includes('sun rahe ho') ||
    q === 'there?' ||
    q === 'hello?'
  ) {
    switch (archetype) {
      case 'rude_aunty':
        return "Yahi khadi hu main! Kaha bhag jaungi? Tumhare ulte-seedhe kharche dekh kar Sharma ji ke bete ki tarah aage badhne ki jagah, mujhse puch rahe ho main kaha hu?! Darr gaye kya sach sunne se? Jaldi hisaab batao aage!";
      case 'penny_didi':
        return "Haanji, I'm right here! Bilkul yahi hu, don't worry. Take your time, koi hurry nahi hai. Koi confusion hai toh batao, saath mein figure out karte hain!";
      case 'drill_sergeant':
        return "AFFIRMATIVE RECRUIT! I AM ON POST AND AT ATTENTION! REPORT YOUR SITUATION IMMEDIATELY!";
      case 'sarcastic':
        return "Unfortunately for your wallet, yes, I am still right here watching you stall.";
      case 'gen_z':
        return "Still here bestie, locked in! No ghosting here. Spill the tea!";
      case 'child':
        return "I'm right here playing with my piggy bank! Did you want to count more coins with me?!";
      case 'custom':
        return `Yes, I am right here listening! Whenever you're ready, let me know what we should work on.`;
      default:
        return "Haanji, I'm right here! Bilkul yahi hu, take your time. Whenever you're ready, tell me what's on your mind!";
    }
  }

  // Pattern 1: Savings target from regular spend / budget / pocket money
  // e.g. "i would like to save 2K from the 16k i spend regularly", "save 2k from 16k", "want to save 2000 from 16000"
  const saveFromMatch = q.match(/save\s*(?:around|about|upto)?\s*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k\b|[0-9,]+)\s*(?:from|out of|from the|of my|of the)\s*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k\b|[0-9,]+)/i);
  const fromSaveMatch = !saveFromMatch && q.match(/(?:from|out of)\s*(?:the|my)?\s*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k\b|[0-9,]+)[^.,;]*?(?:save|saving|set aside)\s*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k\b|[0-9,]+)/i);
  const spendSaveMatch = !saveFromMatch && !fromSaveMatch && q.match(/(?:spend|spending|budget|allowance|income|have)\s*(?:of|is|around|about)?\s*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k\b|[0-9,]+)[^.,;]*?(?:save|saving|set aside)\s*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k\b|[0-9,]+)/i);
  const saveSpendMatch = !saveFromMatch && !fromSaveMatch && !spendSaveMatch && q.match(/(?:save|saving|set aside)\s*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k\b|[0-9,]+)[^.,;]*?(?:spend|spending|budget|allowance|from)\s*(?:of|is|around|about)?\s*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k\b|[0-9,]+)/i);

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
      const lengthPref = settings.responseLength || 'medium';

      if (lengthPref === 'short') {
        if (archetype === 'rude_aunty') {
          const userMentionedFood = /(?:food|swiggy|zomato|cafe|cafes|coffee|khana|canteen|chai|snacks|outside food|restaurant|delivery)/i.test(question);
          return `Hai Ram! Saving ${sym}${targetSave.toLocaleString('en-IN')} from ${sym}${totalSpend.toLocaleString('en-IN')} leaves you ${sym}${remainingSpend.toLocaleString('en-IN')} (~${sym}${dailySpend.toLocaleString('en-IN')}/day).\n\nSharma ji ka beta pehle din bachat karta hai, Gupta ji ke bete ki tarah ${userMentionedFood ? 'outside food pe sab uda nahi deta!' : 'faltu cheezo pe sab uda nahi deta!'}`;
        }
        return `Saving ${sym}${targetSave.toLocaleString('en-IN')} from ${sym}${totalSpend.toLocaleString('en-IN')} leaves you ${sym}${remainingSpend.toLocaleString('en-IN')} (~${sym}${dailySpend.toLocaleString('en-IN')}/day).\n\nTransfer ${sym}${targetSave.toLocaleString('en-IN')} on Day 1 to lock in your ${savingsPercent}% savings rate!`;
      }

      if (lengthPref === 'detailed') {
        if (archetype === 'rude_aunty') {
          const userMentionedFood = /(?:food|swiggy|zomato|cafe|cafes|coffee|khana|canteen|chai|snacks|outside food|restaurant|delivery)/i.test(question);
          return `1. Target Breakdown:\n• Total Spend: ${sym}${totalSpend.toLocaleString('en-IN')}\n• Mandatory Savings: ${sym}${targetSave.toLocaleString('en-IN')} (${savingsPercent}% rate)\n• Remaining Allowance: ${sym}${remainingSpend.toLocaleString('en-IN')} (~${sym}${dailySpend.toLocaleString('en-IN')}/day)\n\n2. Next Steps:\n• Sharma ji ke bete ki tarah pehle din ${sym}${targetSave.toLocaleString('en-IN')} seedha bachat mein daalo!\n• Daily kharcha ${sym}${dailySpend.toLocaleString('en-IN')} ke andar baandho aur Gupta ji ke bete ki tarah ${userMentionedFood ? 'Swiggy aur cafes pe lutana' : 'bina soche samjhe lutana'} foran band karo!`;
        }
        return `Here is your full budget roadmap:\n\n1. Target Breakdown:\n• Total Spend: ${sym}${totalSpend.toLocaleString('en-IN')}\n• Dedicated Savings: ${sym}${targetSave.toLocaleString('en-IN')} (${savingsPercent}% rate)\n• Remaining Spend: ${sym}${remainingSpend.toLocaleString('en-IN')} (~${sym}${dailySpend.toLocaleString('en-IN')}/day)\n\n2. Action Steps:\n• Move ${sym}${targetSave.toLocaleString('en-IN')} into a separate account the day allowance arrives.\n• Set a weekly spending allowance of ~${sym}${Math.round(dailySpend * 7).toLocaleString('en-IN')}.\n• Check your balance once a week to stay confident!`;
      }

      // Medium (balanced in blocks)
      if (archetype === 'rude_aunty') {
        return `Target Savings: ${sym}${targetSave.toLocaleString('en-IN')} (${savingsPercent}%)\n• Monthly Allowance: ${sym}${remainingSpend.toLocaleString('en-IN')}\n• Daily Spend Limit: ~${sym}${dailySpend.toLocaleString('en-IN')}/day\n\nSharma ji ka beta Day 1 pe chup-chap bachat karta hai! Gupta ji ke bigde hue bete ki tarah aukaat se zyada lutaa ke zero balance pe mat baitho!`;
      }
      return `Here is how your budget breaks down cleanly:\n\n• Dedicated Savings: ${sym}${targetSave.toLocaleString('en-IN')} (${savingsPercent}%)\n• Monthly Spending Cap: ${sym}${remainingSpend.toLocaleString('en-IN')}\n• Daily Budget: ~${sym}${dailySpend.toLocaleString('en-IN')}/day\n\nAutomate the ${sym}${targetSave.toLocaleString('en-IN')} transfer on Day 1 so you never have to stress!`;
    }
  }

  // Pattern 1B: Pocket Money / Income vs Kharche / Expenses
  // Handles: "Okay mera pocket money hai 5K, mere kharche hai 6K....mein pese kaha bachau", "pocket money 5000 kharche 6000", "income 8k expense 10k"
  const incomeRegex = /(?:pocket\s*money|allowance|income|salary|milte\s*hain|aate\s*hain|kamaata|kamata|have)[^0-9₹$]*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k\b|[0-9,]+)/i;
  const expenseRegex = /(?:kharch[aeiou]*|expenses?|spending|spends?|spend|udte\s*hain)[^0-9₹$]*(?:₹|rs\.?|inr)?\s*([0-9.]+\s*k\b|[0-9,]+)/i;

  const incomeMatch = q.match(incomeRegex);
  const expenseMatch = q.match(expenseRegex);

  if (incomeMatch && expenseMatch) {
    const rawIncome = incomeMatch[1];
    const rawExpense = expenseMatch[1];
    const income = parseAmountStr(rawIncome);
    const expense = parseAmountStr(rawExpense);
    const sym = question.includes('$') || q.includes('dollar') ? '$' : '₹';
    const lengthPref = settings.responseLength || 'medium';

    if (income > 0 && expense > 0) {
      if (expense > income) {
        // DEFICIT CASE: Kharche are higher than pocket money
        const deficit = expense - income;
        const dailyCap = Math.max(20, Math.floor((income - 500) / 30));

        if (archetype === 'rude_aunty') {
          const userMentionedFood = /(?:food|swiggy|zomato|cafe|cafes|coffee|khana|canteen|chai|snacks|outside food|restaurant|delivery)/i.test(question);
          if (lengthPref === 'short') {
            return `Hai Ram! Pocket money ${sym}${income.toLocaleString('en-IN')} aur kharche ${sym}${expense.toLocaleString('en-IN')}?! Dimag ka screw dheela hai kya tumhara?! Har mahine ${sym}${deficit.toLocaleString('en-IN')} ka karza chadha rahe ho!\n\nSharma ji ka beta chup-chap pehle bachat karta hai, aur tum Gupta ji ke bigde hue bete ki tarah aukaat se zyada lutaa rahe ho! ${userMentionedFood ? 'Bahar ka khana aur cafes foran band karo!' : 'Ye bina hisaab ki fuzool-kharchi foran band karo!'}`;
          }
          if (lengthPref === 'detailed') {
            return `1. Asli Sach:\nPocket money ${sym}${income.toLocaleString('en-IN')} aur kharche ${sym}${expense.toLocaleString('en-IN')}?! Sharam aati hai ya wo bhi bech khaa gaye?! Har mahine ${sym}${deficit.toLocaleString('en-IN')} udhaar ke gaddhe mein jaa rahe ho!\n\n2. Aunty Ka Faisla:\n${userMentionedFood ? 'Sabse pehle Swiggy, cafes aur bahar ka khana band karo!' : 'Bina hisaab-kitaab ke dosto mein nawabi jhaadna aur faltu online kharche foran band karo!'} Sharma ji ka beta pehle din 20% bachat karke FD aur SIP karta hai. Gupta ji ke bete ki tarah 20 tareekh ko kangal hoke udhaar mat mango!\n\n3. Next Action:\nDaily spend ~${sym}${dailyCap} ke andar baandho! Agle mahine pocket money aate hi pehle ₹500 alag account mein phenko, fir bache hue se poora mahina chalao!`;
          }
          // Medium
          return `Hai Ram! Pocket money ${sym}${income.toLocaleString('en-IN')} aur kharche ${sym}${expense.toLocaleString('en-IN')}?! Akal bech aaye ho kya bazaar mein?! Har mahine ${sym}${deficit.toLocaleString('en-IN')} deficit mein chal rahe ho!\n\nSharma ji ka beta ${sym}${income.toLocaleString('en-IN')} mein se ₹1,500 bacha ke FD kar leta hai, aur tum Gupta ji ke bigde hue bete ki tarah fuzool kharche badha rahe ho!\n\n${userMentionedFood ? 'Sabse pehle outside delivery aur cafes band karo.' : 'Bina hisaab ke faltu impulse shopping foran band karo.'} Roz ka kharcha ~${sym}${dailyCap} ke andar baandho aur Day 1 pe ₹500 bachat mein daalo!`;
        }

        // Penny Didi for Deficit
        if (lengthPref === 'short') {
          return `Your expenses (${sym}${expense.toLocaleString('en-IN')}) are ${sym}${deficit.toLocaleString('en-IN')} higher than your pocket money (${sym}${income.toLocaleString('en-IN')}).\n\nLet's trim non-essential deliveries to cap daily spending at ~${sym}${dailyCap}!`;
        }
        if (lengthPref === 'detailed') {
          return `1. Current Reality:\nYour expenses (${sym}${expense.toLocaleString('en-IN')}) exceed your pocket money (${sym}${income.toLocaleString('en-IN')}), creating a ${sym}${deficit.toLocaleString('en-IN')} monthly deficit.\n\n2. Where to Trim:\nAudit your UPI food deliveries and impulse snacks from last week. Trimming just two outside orders will save ₹600 to ₹800 right away.\n\n3. Action Plan:\nCap daily variable spending at ~${sym}${dailyCap}. When pocket money arrives, move ₹300 into a separate savings bucket on Day 1 before spending anything!`;
        }
        // Medium
        return `Right now your expenses (${sym}${expense.toLocaleString('en-IN')}) exceed your pocket money (${sym}${income.toLocaleString('en-IN')}) by ${sym}${deficit.toLocaleString('en-IN')} each month.\n\nThe quickest win is trimming flexible discretionary spending like food deliveries and paid subscriptions.\n\nBy capping daily discretionary spends at ~${sym}${dailyCap}, you can close the gap and start saving ₹300 on Day 1!`;
      } else {
        // SURPLUS CASE: Pocket money is higher than kharche
        const surplus = income - expense;
        const savingsPercent = Math.round((surplus / income) * 100);
        const dailySpend = Math.round(expense / 30);

        if (archetype === 'rude_aunty') {
          const userMentionedFood = /(?:food|swiggy|zomato|cafe|cafes|coffee|khana|canteen|chai|snacks|outside food|restaurant|delivery)/i.test(question);
          if (lengthPref === 'short') {
            return `Pocket money ${sym}${income.toLocaleString('en-IN')} hai aur kharche ${sym}${expense.toLocaleString('en-IN')}, matlab ${sym}${surplus.toLocaleString('en-IN')} seedha bach sakta hai!\n\nSharma ji ka beta Day 1 pe hi ${sym}${surplus.toLocaleString('en-IN')} FD mein daal deta hai, tum Gupta ji ke bete ki tarah sab udane ka intezaar mat karo!`;
          }
          if (lengthPref === 'detailed') {
            return `1. Asli Sach:\nPocket money ${sym}${income.toLocaleString('en-IN')} mein se kharcha ${sym}${expense.toLocaleString('en-IN')} hai, toh ${sym}${surplus.toLocaleString('en-IN')} (${savingsPercent}%) seedha bachat mein jaana chahiye!\n\n2. Aunty Ka Order:\nPaise account mein pade rahenge toh Gupta ji ke bete ki tarah ${userMentionedFood ? 'Zomato aur cafes' : 'faltu shauk aur shopping'} pe udd jayenge! Sharma ji ke bete ki tarah bachat ko pehle din hi alag karo!\n\n3. Next Action:\nPocket money aate hi pehle din ${sym}${surplus.toLocaleString('en-IN')} high-interest savings ya FD mein daalo. Baaki se daily ~${sym}${dailySpend} ka hisaab baandh ke chalo!`;
          }
          // Medium
          return `Pocket money ${sym}${income.toLocaleString('en-IN')} hai aur kharche ${sym}${expense.toLocaleString('en-IN')}, matlab har mahine ${sym}${surplus.toLocaleString('en-IN')} bachat ka mauka hai!\n\nSharma ji ka beta ${sym}${surplus.toLocaleString('en-IN')} aate hi SIP ya auto-sweep mein daalta hai, aur tum Gupta ji ke bete ki tarah account mein pada chhod doge toh sab udd jayega!\n\nDay 1 pe hi ${sym}${surplus.toLocaleString('en-IN')} alag account mein transfer karo aur roz ka limit ~${sym}${dailySpend} rakho!`;
        }

        // Penny Didi for Surplus
        if (lengthPref === 'short') {
          return `You have ${sym}${surplus.toLocaleString('en-IN')} left over each month (${sym}${income.toLocaleString('en-IN')} pocket money minus ${sym}${expense.toLocaleString('en-IN')} expenses).\n\nMove that into savings on Day 1 to lock in a ${savingsPercent}% savings rate!`;
        }
        if (lengthPref === 'detailed') {
          return `1. Financial Position:\nYou have a strong ${sym}${surplus.toLocaleString('en-IN')} monthly surplus (${sym}${income.toLocaleString('en-IN')} income minus ${sym}${expense.toLocaleString('en-IN')} outlays), representing a ${savingsPercent}% savings margin.\n\n2. Saving Strategy:\nAutomate a ${sym}${surplus.toLocaleString('en-IN')} transfer into an emergency fund or sweep-in deposit account immediately on allowance day.\n\n3. Daily Routine:\nWith ${sym}${expense.toLocaleString('en-IN')} allocated for living costs, your daily spending limit is ~${sym}${dailySpend}. Check your balance once a week to stay on track!`;
        }
        // Medium
        return `Great news: you have ${sym}${surplus.toLocaleString('en-IN')} in monthly margin (${sym}${income.toLocaleString('en-IN')} pocket money minus ${sym}${expense.toLocaleString('en-IN')} expenses).\n\nMoving ${sym}${surplus.toLocaleString('en-IN')} into a high-interest savings account the day you get paid keeps it protected.\n\nThat leaves you with a comfortable daily budget of ~${sym}${dailySpend} for your everyday needs!`;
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
      case 'rude_aunty': {
        const userMentionedFood = /(?:food|swiggy|zomato|cafe|cafes|coffee|khana|canteen|chai|snacks|outside food|restaurant|delivery)/i.test(question);
        if (userMentionedFood) {
          return "Sun lo Aunty ka strict order: Pehle apna phone kholo aur dekho bahar ke khane aur food delivery pe kitna paisa phooka hai—Gupta ji ke bete ki tarah mat bano! Doosra, faltu food delivery apps delete karo. Teesri baat, pocket money aate hi bachat alag karo—Sharma ji ka beta Day 1 pe chup-chap bachat karta hai!";
        }
        return "Sun lo Aunty ka strict order: Pehle pichle 7 din ke UPI transactions kholo aur dekho kis kis fuzool-kharchi pe aag lagayi hai—Gupta ji ke bigde hue bete ki tarah reckless mat bano! Doosra, bina hisaab ke ek rupaya kharch mat karo. Teesri baat, pocket money aate hi bachat alag karo—Sharma ji ka beta pehle din hi bachat alag karta hai!";
      }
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
            case 'rude_aunty': {
              const userMentionedFood = /(?:food|swiggy|zomato|cafe|cafes|coffee|khana|canteen|chai|snacks|outside food|restaurant|delivery)/i.test(question);
              if (empathy <= 3) {
                return `Hai Ram! Have you lost your mind completely?! You got ${sym}${total.toLocaleString('en-IN')} and already blew ${sym}${spent.toLocaleString('en-IN')}?! Now you only have ${sym}${remaining.toLocaleString('en-IN')} left for ${timeLabel}—that is barely ${sym}${perDay.toLocaleString('en-IN')} a day! ${userMentionedFood ? "Don't you dare spend a single rupee on outside food or Swiggy." : "Don't you dare spend a single extra rupee on useless things."} Sharma ji ka beta tracks every rupee, don't be like Gupta ji ka beta who goes bankrupt before month-end! Stick strictly to ${sym}${perDay.toLocaleString('en-IN')} a day before I inform your parents!`;
              } else if (empathy <= 7) {
                return `Arrey baba! You got ${sym}${total.toLocaleString('en-IN')} and spent ${sym}${spent.toLocaleString('en-IN')} already?! Now only ${sym}${remaining.toLocaleString('en-IN')} is left for ${timeLabel}—around ${sym}${perDay.toLocaleString('en-IN')} a day. ${userMentionedFood ? 'Cut out outside food' : 'Cut out unnecessary spending'} immediately! Sharma ji ka beta saves first, don't be like Gupta ji ka beta who cries with empty pockets!`;
              } else {
                return `Hai Ram! ${sym}${spent.toLocaleString('en-IN')} already spent from ${sym}${total.toLocaleString('en-IN')}?! Don't panic beta. You still have ${sym}${remaining.toLocaleString('en-IN')} for ${timeLabel}—about ${sym}${perDay.toLocaleString('en-IN')} a day. Keep your daily spending strictly within that limit and stop wasting money like Gupta ji ka beta!`;
              }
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
                // Stage 1: Objective Clarity — State facts directly and neutrally without emotional commentary.
                return `Let's look at the numbers cleanly without any judgment or shame: you've got ${sym}${remaining.toLocaleString('en-IN')} left for ${timeLabel}—around ${sym}${perDay.toLocaleString('en-IN')} a day. Seeing where that ${sym}${spent.toLocaleString('en-IN')} went is simply useful information to guide you forward. Stick to that ${sym}${perDay.toLocaleString('en-IN')} daily target for meals and transit, and you will navigate this stretch smoothly.`;
              } else if (empathy <= 4) {
                // Stage 2: Polite Acknowledgment — Politely acknowledge the student's question or situation.
                return `College expenses and socializing add up, and there's zero judgment or moralizing here. You've got ${sym}${remaining.toLocaleString('en-IN')} left for ${timeLabel}—around ${sym}${perDay.toLocaleString('en-IN')} a day. For the next ${timeLabel}, prioritize relaxed campus hangouts and free activities so you stay connected with friends while keeping your daily spend under ${sym}${perDay.toLocaleString('en-IN')}.`;
              } else if (empathy <= 6) {
                // Stage 3: Emotional Validation — Acknowledge and normalize financial challenges.
                return `You've got ${sym}${remaining.toLocaleString('en-IN')} left for ${timeLabel}—around ${sym}${perDay.toLocaleString('en-IN')} a day. Navigating this tight stretch is valuable practice for building long-term cash flow control and discipline. Protecting that ${sym}${perDay.toLocaleString('en-IN')} daily allowance will help you finish the month in complete control.`;
              } else if (empathy <= 8) {
                // Stage 4: Warm Reassurance — Offer warm encouragement and positive steps.
                return `You've got ${sym}${remaining.toLocaleString('en-IN')} left for ${timeLabel}, which gives you about ${sym}${perDay.toLocaleString('en-IN')} a day. Right now, funds are tight, so there is zero pressure to save anything; your essential daily meals and transit come first. Guard that ${sym}${perDay.toLocaleString('en-IN')} daily allowance strictly for basics to get through comfortably.`;
              } else {
                // Stage 5: Deep Compassion & Empowerment — Provide deep, compassionate empowerment and flexible support.
                return `A tight balance doesn't mean you failed—budgets are meant to flex when unexpected costs happen. You have ${sym}${remaining.toLocaleString('en-IN')} left for ${timeLabel}, giving you ${sym}${perDay.toLocaleString('en-IN')} per day. Adjust your category allocations to pause non-essentials and channel the entire ${sym}${perDay.toLocaleString('en-IN')} daily allowance to your routine essentials.`;
              }
          }
        }
      }
    }
  }

  return null;
}

export function isHandoverRequest(query: string): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return false;

  const directKeywords = [
    'human',
    'real person',
    'actual person',
    'talk to someone',
    'speak to someone',
    'speak with someone',
    'talk to a person',
    'real human',
    'live agent',
    'representative',
    'customer service',
    'customer support',
    'handover',
    'hand over',
    'operator',
    'transfer me',
    'transfer to',
    'connect me',
    'connect to',
    'pass me to',
    'switch to',
    'switch me',
    'switch human',
    'switch person',
    'talk to human',
    'talk to person',
    'speak with human',
    'speak to human',
    'speak with person',
    'need human',
    'want human',
    'give me human',
    'get me human',
    'bring human',
    'call human',
    'human please',
    'human help',
    'human assistance',
    'human intervention',
    'live person',
    'live support',
    'advisor',
    'counselor',
    'counsellor',
    'supervisor',
    'executive',
    'staff',
    'agent',
    'escalate',
  ];

  if (directKeywords.some((kw) => q.includes(kw))) {
    return true;
  }

  const switchPatterns = [
    /\b(?:switch|transfer|change|pass|redirect|move)\b.*?\b(?:human|person|agent|someone|staff|support|rep|executive)\b/i,
    /\b(?:talk|speak|chat|connect|reach)\b.*?\b(?:human|person|someone|somebody|agent|representative|expert|advisor)\b/i,
    /\b(?:want|need|give|get|call|bring|put me through to)\b.*?\b(?:human|person|real\s+person|actual\s+person|agent|someone\s+real)\b/i,
    /\b(?:not\s+a\s+bot|stop\s+bot|no\s+bot|no\s+ai|real\s+person\s+please)\b/i,
    /\b(?:are\s+you\s+(?:a\s+)?(?:bot|ai|robot))\b.*?\b(?:human|person|real)\b/i,
    /\b(?:can\s+i\s+(?:talk|speak)\s+to\s+(?:someone|anybody|a\s+human|a\s+person))\b/i,
    /\b(?:human\s+(?:agent|support|help|assistance|intervention))\b/i,
  ];

  return switchPatterns.some((pattern) => pattern.test(q));
}

export function parseHandoverThreshold(handoverRule?: string): number {
  if (!handoverRule) return 2;
  const rule = handoverRule.toLowerCase();
  if (rule.includes('twice') || rule.includes('2 times') || rule.includes('2 attempts') || rule.includes('2nd time') || rule.includes('two times') || rule.includes('two attempts') || rule.includes('2nd request') || rule.includes('second request') || rule.includes('second time')) {
    return 2;
  }
  if (rule.includes('thrice') || rule.includes('3 times') || rule.includes('3 attempts') || rule.includes('3rd time') || rule.includes('three times') || rule.includes('three attempts') || rule.includes('3rd request') || rule.includes('third request')) {
    return 3;
  }
  if (rule.includes('once') || rule.includes('1 time') || rule.includes('1 attempt') || rule.includes('first time') || rule.includes('immediately')) {
    return 1;
  }
  const match = rule.match(/\b(\d+)\s*(?:times?|attempts?|requests?)\b/i);
  if (match) {
    const parsed = parseInt(match[1], 10);
    if (!isNaN(parsed) && parsed > 0) return parsed;
  }
  return 2;
}

export function countPriorHandoverRequests(
  history?: Array<{ role?: string; content?: string; text?: string }>,
  currentQuestion?: string,
): number {
  if (!Array.isArray(history) || history.length === 0) return 0;
  const list = (currentQuestion && history.length > 0 && (history[history.length - 1].content === currentQuestion || history[history.length - 1].text === currentQuestion))
    ? history.slice(0, -1)
    : history;
  let count = 0;
  for (const turn of list) {
    if (turn.role === 'user' || turn.role === 'student') {
      const text = turn.content || turn.text || '';
      if (isHandoverRequest(text)) {
        count++;
      }
    }
  }
  return count;
}

export function getHandoverResponse(settings: AgentBehaviorSettings): string {
  const archetype = detectPersonaArchetype(settings.persona, settings.tone);
  switch (archetype) {
    case 'rude_aunty':
      return "Fine! Since you are asking for the second time, I'll handover and connect you to our human agent right now! Go talk to them, but don't say Aunty didn't warn you about wasting money!";
    case 'penny_didi':
    default:
      return "I understand completely. As this is your second request, I'll handover and connect you to our human agent right away to assist you directly.";
  }
}

export function getAuntyTopicReply(topicId: TopicId, lengthPref: ResponseLength, question: string): string {
  const isSaveQuestion = /bacha|bachau|saving|save|invest/i.test(question);
  const userMentionedFood = /(?:food|swiggy|zomato|cafe|cafes|coffee|khana|canteen|chai|snacks|outside food|restaurant|delivery)/i.test(question);

  if (topicId === 'budget_basics' || topicId === 'budget_50_30_20' || isSaveQuestion) {
    if (lengthPref === 'short') {
      if (userMentionedFood) {
        return `Hai Ram! Pese bachane hain toh sabse pehle bahar ka khana aur cafes band karo!\n\nSharma ji ka beta pehle din 20% savings alag rakhta hai, Gupta ji ke bete ki tarah delivery pe sab uda nahi deta!`;
      }
      return `Hai Ram! Pese bachane hain toh sabse pehle ye bina hisaab ki fuzool-kharchi band karo!\n\nSharma ji ka beta pehle din 20% savings alag rakhta hai, Gupta ji ke bigde hue bete ki tarah aukaat se zyada lutaa nahi deta!`;
    }
    if (lengthPref === 'detailed') {
      if (userMentionedFood) {
        return `1. Asli Sach:\nBachat tabhi hogi jab bahar ka khana aur delivery band hogi!\n\n2. Aunty Ka Faisla:\nSwiggy, Zomato aur cafe ke chashke foran roko! Sharma ji ka beta hamesha ghar ka khana khata hai aur mahine ke hazaro bachata hai, jabki Gupta ji ka beta delivery mangwa ke udhaar mein doobta hai!\n\n3. Next Action:\nPocket money ka kam se kam 20% pehle din alag savings account mein transfer karo aur roz ka hisaab note karo!`;
      }
      return `1. Asli Sach:\nBachat tabhi hogi jab bina soche samjhe roz ka faltu UPI kharcha band hoga!\n\n2. Aunty Ka Faisla:\nBina hisaab ke shopping aur dosto mein dikhava foran band karo! Sharam aati hai ya wo bhi bech khaa gaye?! Sharma ji ka beta pehle din se hisaab rakhta hai aur mahine ke hazaro bachata hai, jabki Gupta ji ka beta mahine ke aakhir mein kangal hoke baithta hai!\n\n3. Next Action:\nPocket money ka kam se kam 20% pehle din alag savings account mein transfer karo aur roz ka ek ek rupaya diary mein note karo!`;
    }
    if (userMentionedFood) {
      return `Bahar ka khana band karo agar paise bachane hain toh!\n\nSharma ji ka beta pocket money aate hi 20% FD ya SIP mein daalta hai, aur tum Gupta ji ke bete ki tarah cafe aur delivery pe uda ke mahine ke aakhir mein ro rahe ho!\n\nRoz ka hisaab likhna shuru karo aur bahar khana band karo!`;
    }
    return `Pese bachane ka ek hi seedha niyam hai: Pehle bachaao, fir aukaat mein reh kar kharch karo!\n\nSharma ji ka beta pocket money aate hi 20% FD ya SIP mein daal deta hai, aur tum Gupta ji ke bigde hue bete ki tarah pehle saare paise faltu cheezo pe uda ke aakhir mein ro rahe ho!\n\nRoz ka ek ek rupaye notebook mein likhna shuru karo aur bina hisaab ke ek paisa mat kharcho!`;
  }

  if (topicId === 'savings_emergency' || topicId === 'savings_hysa') {
    if (lengthPref === 'short') {
      return `Emergency fund sabse pehle banta hai! Kam se kam ₹3,000 se ₹5,000 alag bank account mein jama rakho.\n\nKal ko kuch zaroorat pad gayi toh Gupta ji ke bete ki tarah dosto se udhaar mangoge kya?!`;
    }
    if (lengthPref === 'detailed') {
      return `1. Asli Sach:\nBina emergency fund ke college mein rehna matlab disaster ko bulana!\n\n2. Aunty Ka Order:\nNormal savings account mein paise sadane se acha auto-sweep ya high-interest account mein daalo! Sharma ji ka beta 7% interest kamata hai aur tumhara paisa aalsiyo ki tarah pada rehta hai!\n\n3. Next Action:\nAgle pocket money se ₹1,000 seedha emergency account mein daalo aur tab tak mat chhuo jab tak sach mein emergency na ho!`;
    }
    return `Emergency fund sabse pehle banta hai! Kam se kam ₹3,000 se ₹5,000 alag account mein rakho.\n\nSharma ji ka beta auto-sweep aur FD se 7% interest kamata hai, aur tum Gupta ji ke bete ki tarah account khali karke emergency aane pe haath failaate ho!\n\nHar mahine kam se kam ₹500 emergency buffer mein daalna shuru karo!`;
  }

  if (topicId === 'definition_inflation') {
    if (lengthPref === 'short') {
      return `Mehengai badh rahi hai aur tumhare shauk bhi!\n\nAgar Sharma ji ke bete ki tarah bachat aur invest nahi karoge toh Gupta ji ke bete ki tarah haath pakad ke baithoge!`;
    }
    return `Mehengai badh rahi hai aur tumhare shauk bhi! Jo cheez pehle ₹50 ki thi ab ₹80 ki ho gayi hai.\n\nSharma ji ka beta mehengai se bachne ke liye mutual fund aur FD mein paisa grow karta hai, aur tum Gupta ji ke bete ki tarah ${userMentionedFood ? 'cafe mein udhaate ho!' : 'fuzool cheezo pe udhaate ho!'}\n\nBachat karo aur paise ko sadne mat do, ache account mein grow karo!`;
  }

  if (topicId === 'definition_compound_interest') {
    if (lengthPref === 'short') {
      return `Compound interest matlab byaaj par byaaj!\n\nSharma ji ka beta ₹500 mahine se SIP shuru karke hazaro bana raha hai, aur tum faltu shauk pe uda rahe ho!`;
    }
    return `Compound interest matlab byaaj par byaaj!\n\nSharma ji ka beta ₹500 mahine se SIP shuru karke hazaro bana raha hai, aur tum Gupta ji ke bete ki tarah saara paisa ${userMentionedFood ? 'canteen mein' : 'fuzool-kharchi mein'} uda ke gawa rahe ho!\n\nJitni jaldi bachat invest karoge, utna aage rahoge!`;
  }

  // Default / Open ended
  if (lengthPref === 'short') {
    return `Hai Ram! Seedhi baat suno: Pehle paise bachaao, fir aukaat mein reh kar kharch karo!\n\nSharma ji ka beta disciplined hai, Gupta ji ke bigde hue bete ki tarah fuzool kharche mat badhao!`;
  }
  if (lengthPref === 'detailed') {
    return `1. Asli Sach:\nHisaab-kitaab ke bina paisa paani ki tarah beh jaata hai!\n\n2. Aunty Ka Faisla:\n${userMentionedFood ? 'Bahar ka khana, delivery aur faltu cafes band karo!' : 'Faltu impulse shopping, online kharche aur dikhava band karo!'} Sharma ji ka beta ${userMentionedFood ? 'roz ghar ka khana khata hai' : 'ek ek rupaye ka hisaab rakhta hai'} aur mahine ke hazaro bachata hai, jabki Gupta ji ka beta 20 tareekh ko zero balance pe baithta hai!\n\n3. Next Action:\nHar ek kharche ko diary mein likho aur mahine ke pehle din 20% savings alag account mein daalo!`;
  }
  return `Seedhi baat suno! Agar paise bachane hain toh sabse pehle ${userMentionedFood ? 'bahar ka khana aur delivery' : 'faltu fuzool-kharchi aur bina hisaab ka kharcha'} band karo!\n\nSharma ji ka beta ${userMentionedFood ? 'roz ghar ka khana khata hai' : 'har rupaye ka hisaab rakhta hai'} aur mahine ke ₹2,000 bacha ke FD kar raha hai, jabki Gupta ji ka beta ${userMentionedFood ? 'roz Swiggy pe paise uda ke' : 'faltu cheezo pe paise uda ke'} mahine ke aakhir mein ro raha hota hai.\n\nHar ek rupaye ka hisaab likhna shuru karo abhi se!`;
}

export function generateCoachResponse(
  question: string,
  settings: AgentBehaviorSettings,
  history?: Array<{ role?: string; content?: string; text?: string }>,
): string {
  // 1. Check for handover request
  if (isHandoverRequest(question)) {
    const threshold = parseHandoverThreshold(settings.handover);
    const priorAttempts = countPriorHandoverRequests(history, question);
    const totalAttempts = priorAttempts + 1;

    if (totalAttempts < threshold) {
      const archetype = detectPersonaArchetype(settings.persona, settings.tone);
      const remainingAttempts = threshold - totalAttempts;
      const attemptNote = remainingAttempts === 1 ? 'one more time' : `${remainingAttempts} more times`;
      if (archetype === 'rude_aunty') {
        return sanitizeCoachReply(`Hai Ram! Why are you asking to switch to a human agent when Aunty is right here?! Sharma ji ka beta manages all his finances with discipline, only Gupta ji ka beta makes excuses and runs away! Ask your money question first! If you ask ${attemptNote}, fine, I'll handover and connect you to our human agent!`);
      }
      return sanitizeCoachReply(`I understand you'd like to switch to a human agent! As your AI money coach, I'm right here to help you navigate your questions about budgeting, saving, or student debt. If you still need a human, please ask ${attemptNote} and I'll connect you to our human agent right away.`);
    }

    return sanitizeCoachReply(getHandoverResponse(settings));
  }

  // 2. Check for direct interactive budget scenario or active conversational flow
  const scenarioMatch = detectDirectBudgetScenario(question, settings, history);
  if (scenarioMatch) {
    return sanitizeCoachReply(scenarioMatch);
  }

  // 3. Check for off-topic / irrelevant query
  if (isOffTopicQuery(question)) {
    return sanitizeCoachReply(getOffTopicResponse(settings));
  }

  const archetype = detectPersonaArchetype(settings.persona, settings.tone);
  const empathy = Math.max(0, Math.min(10, settings.empathy ?? 7));
  const goalOrientation = Math.max(0, Math.min(10, settings.goalOrientation ?? 6));
  const goal = (settings.goal || "").trim();

  const { topicId, specificSubject } = detectDetailedTopic(question);
  const entry = KNOWLEDGE_BASE[topicId] || KNOWLEDGE_BASE.open_ended;

  // Select core fact tailored to the active empathy stage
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

  const lengthPref = settings.responseLength || 'medium';

  // Tailor response based on response length preference (short, medium, detailed in block format)
  let directAnswer = "";
  if (lengthPref === 'short') {
    switch (archetype) {
      case 'rude_aunty':
        directAnswer = getAuntyTopicReply(topicId, 'short', question);
        break;
      case 'penny_didi':
      default:
        directAnswer = coreFact;
        break;
    }
  } else if (lengthPref === 'detailed') {
    switch (archetype) {
      case 'rude_aunty':
        directAnswer = getAuntyTopicReply(topicId, 'detailed', question);
        break;
      case 'penny_didi':
      default:
        directAnswer = `Here is your step-by-step breakdown:\n\n1. Core Principle:\n${coreFact}\n\n2. Immediate Action Steps:\n• Audit your last 7 days of UPI spends.\n• Pay essential bills first, then set a weekly discretionary limit.\n• Move ₹200 to ₹500 into savings the day your allowance arrives!`;
        break;
    }
  } else {
    // Medium (balanced in blocks)
    switch (archetype) {
      case 'rude_aunty':
        directAnswer = getAuntyTopicReply(topicId, 'medium', question);
        break;
      case 'penny_didi':
      default:
        directAnswer = `Here is the key to keep in mind:\n\n• Principle: ${coreFact}\n• First Step: Track your expenses for just seven days to build your baseline confidence!`;
        break;
    }
  }

  return sanitizeCoachReply(directAnswer);
}
