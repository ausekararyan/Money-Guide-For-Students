export interface SeedChatTurn {
  id: string;
  sessionId: string;
  studentMessage: string;
  coachReply: string;
  empathyLevel: number;
  empathyStage: number;
  stageTitle: string;
  goalOrientation: number;
  goal: string;
  provider: 'built-in' | 'gemini' | 'openai';
  model: string;
  createdAt: string;
}

export const SEED_RECORDED_CHATS: SeedChatTurn[] = [
  // 1. Older Sibling 4-Step Framework (Reference Chat)
  {
    id: "seed_turn_01",
    sessionId: "sess_ref_framework_5000",
    studentMessage: "I got ₹5,000 this month and I've already spent ₹3,800. I still have two weeks left.",
    coachReply: "Okay, don't panic. You've got ₹1,200 left for two weeks — around ₹85 a day. Do you have any fixed expenses coming up? Let's account for those first and make a plan.",
    empathyLevel: 8,
    empathyStage: 4,
    stageTitle: "The Stretched-Budget Student",
    goalOrientation: 6,
    goal: "Prioritise essential survival expenses and maintain a realistic daily spend without shame.",
    provider: "built-in",
    model: "Penny Didi Engine",
    createdAt: "2026-10-13T09:15:00.000Z",
  },
  {
    id: "seed_turn_02",
    sessionId: "sess_ref_framework_5000",
    studentMessage: "I have a metro recharge and a friend's birthday next week.",
    coachReply: "Got it. Let's set aside money for those first, then see what's left for food and other expenses. Want me to help you break it down?",
    empathyLevel: 8,
    empathyStage: 4,
    stageTitle: "The Stretched-Budget Student",
    goalOrientation: 6,
    goal: "Prioritise essential survival expenses and maintain a realistic daily spend without shame.",
    provider: "built-in",
    model: "Penny Didi Engine",
    createdAt: "2026-10-13T09:16:30.000Z",
  },

  // 2. Pillar 1: The Unaware Spender
  {
    id: "seed_turn_03",
    sessionId: "sess_pillar1_unaware_spender",
    studentMessage: "I got ₹6,000 at the start of the month and now after 10 days I only have ₹1,500 left. I honestly don't even know where it went.",
    coachReply: "Take a deep breath, it happens to almost every student starting out and there is zero shame here. Let's trace your last three UPI payments together so we can see the pattern clearly and take back control.",
    empathyLevel: 7,
    empathyStage: 1,
    stageTitle: "The Unaware Spender",
    goalOrientation: 6,
    goal: "Help students recognise their spending patterns without judgement or shame.",
    provider: "built-in",
    model: "Penny Didi Engine",
    createdAt: "2026-10-13T10:30:00.000Z",
  },
  {
    id: "seed_turn_04",
    sessionId: "sess_pillar1_unaware_spender",
    studentMessage: "Mostly quick canteen snacks between lectures and two late night food deliveries with roommates.",
    coachReply: "Those small ₹40 to ₹150 taps add up quickly without feeling like real spending. How about we set a daily ₹100 pocket cash limit for snacks so you don't even have to stress about tracking every single tea?",
    empathyLevel: 7,
    empathyStage: 1,
    stageTitle: "The Unaware Spender",
    goalOrientation: 6,
    goal: "Help students recognise their spending patterns without judgement or shame.",
    provider: "built-in",
    model: "Penny Didi Engine",
    createdAt: "2026-10-13T10:32:00.000Z",
  },

  // 3. Pillar 2: The Lifestyle Spender
  {
    id: "seed_turn_05",
    sessionId: "sess_pillar2_lifestyle_spender",
    studentMessage: "All my friends eat out at cafes every weekend and I end up spending ₹2,000 just to fit in.",
    coachReply: "I completely understand — spending time with friends is a huge part of student life and no one wants to feel left out. Let's pick one weekend cafe outing to enjoy guilt-free, while suggesting campus library hangouts or canteen tea for the rest. How would that feel to try?",
    empathyLevel: 7,
    empathyStage: 2,
    stageTitle: "The Lifestyle Spender",
    goalOrientation: 6,
    goal: "Understand lifestyle expenses and evaluate costs without moralising.",
    provider: "built-in",
    model: "Penny Didi Engine",
    createdAt: "2026-10-13T11:45:00.000Z",
  },
  {
    id: "seed_turn_06",
    sessionId: "sess_pillar2_lifestyle_spender",
    studentMessage: "That actually sounds doable, I can suggest the college canteen for Friday afternoons.",
    coachReply: "Love that idea! You still get the memories with your crew without feeling broke on Sunday night.",
    empathyLevel: 7,
    empathyStage: 2,
    stageTitle: "The Lifestyle Spender",
    goalOrientation: 6,
    goal: "Understand lifestyle expenses and evaluate costs without moralising.",
    provider: "built-in",
    model: "Penny Didi Engine",
    createdAt: "2026-10-13T11:47:15.000Z",
  },

  // 4. Pillar 3: The Aspiring Wealth Builder
  {
    id: "seed_turn_07",
    sessionId: "sess_pillar3_wealth_builder",
    studentMessage: "I managed to save ₹1,500 from my tutoring gig. Can I start investing in mutual funds or SIP?",
    coachReply: "That is fantastic discipline! Building wealth early starts with simple habits. An index fund SIP with ₹500 a month is a gentle, low-risk way to learn compound growth without stressing your pocket money. Want me to explain how index funds work?",
    empathyLevel: 8,
    empathyStage: 3,
    stageTitle: "The Aspiring Wealth Builder",
    goalOrientation: 7,
    goal: "Support students in understanding savings, investment concepts, risks, and informed decisions.",
    provider: "built-in",
    model: "Penny Didi Engine",
    createdAt: "2026-10-13T13:10:00.000Z",
  },
  {
    id: "seed_turn_08",
    sessionId: "sess_pillar3_wealth_builder",
    studentMessage: "Yes please, what's an index fund in simple words?",
    coachReply: "Think of an index fund like a thali of India's top 50 biggest companies — instead of risking money on just one stock, your ₹500 is spread across all of them so you grow steadily as the whole market grows.",
    empathyLevel: 8,
    empathyStage: 3,
    stageTitle: "The Aspiring Wealth Builder",
    goalOrientation: 7,
    goal: "Support students in understanding savings, investment concepts, risks, and informed decisions.",
    provider: "built-in",
    model: "Penny Didi Engine",
    createdAt: "2026-10-13T13:11:40.000Z",
  },

  // 5. Pillar 4: The Stretched-Budget Student
  {
    id: "seed_turn_09",
    sessionId: "sess_pillar4_stretched_budget",
    studentMessage: "I only get ₹2,500 pocket money for the whole month and metro recharge takes ₹1,000, how do I survive?",
    coachReply: "Let's put survival and peace of mind first. When money is this tight, we will never pressure you to save — metro gets ₹1,000 immediately, leaving ₹1,500 for the remaining 30 days, which is ₹50 a day. Let's ring-fence that for daily basic needs.",
    empathyLevel: 9,
    empathyStage: 4,
    stageTitle: "The Stretched-Budget Student",
    goalOrientation: 5,
    goal: "Prioritise essential expenses and realistic budgeting with limited pocket money.",
    provider: "built-in",
    model: "Penny Didi Engine",
    createdAt: "2026-10-13T14:20:00.000Z",
  },

  // 6. Pillar 5: The Structured Planner
  {
    id: "seed_turn_10",
    sessionId: "sess_pillar5_structured_planner",
    studentMessage: "I had a strict monthly budget, but my phone screen cracked yesterday and the repair was ₹1,400. My whole budget is ruined and I feel like giving up.",
    coachReply: "A budget that bends never breaks, so please don't see this as a failure! Unexpected expenses happen to everyone. Let's temporarily pause non-essential spends for the next ten days to absorb the repair cost, and your budget will be right back on track.",
    empathyLevel: 8,
    empathyStage: 5,
    stageTitle: "The Structured Planner",
    goalOrientation: 7,
    goal: "Help students adapt existing budgets to unexpected expenses with flexibility.",
    provider: "built-in",
    model: "Penny Didi Engine",
    createdAt: "2026-10-13T15:05:00.000Z",
  },

  // 7. Persona: Desi Rude Aunty
  {
    id: "seed_turn_11",
    sessionId: "sess_persona_rude_aunty",
    studentMessage: "Aunty I spent ₹1,500 on branded sneakers and now I can't afford my hostel laundry bill.",
    coachReply: "Arre bhagwan! Look at Sharma ji's son who wears simple clean clothes and saves his entire allowance, and here you are walking around in fancy sneakers with unpaid laundry! Stop staring at shopping apps, wash your clothes with bucket and soap this week, and clear your hostel dues immediately!",
    empathyLevel: 2,
    empathyStage: 4,
    stageTitle: "The Stretched-Budget Student",
    goalOrientation: 9,
    goal: "Force the student to stop squandering money and clear dues.",
    provider: "built-in",
    model: "Server Engine (Rude Aunty)",
    createdAt: "2026-10-13T16:15:00.000Z",
  },

  // 8. Persona: 7-Year-Old Child
  {
    id: "seed_turn_12",
    sessionId: "sess_persona_child",
    studentMessage: "I spent all my money on snacks and now my wallet is empty.",
    coachReply: "Oh no! 🥺 Don't be sad! When my piggy bank gets hungry, I feed it shiny ₹5 coins one by one. Let's find some change in your backpack and make a happy coin stack so your piggy bank gets full again!",
    empathyLevel: 8,
    empathyStage: 1,
    stageTitle: "The Unaware Spender",
    goalOrientation: 4,
    goal: "Keep shiny coins safe in piggy bank.",
    provider: "built-in",
    model: "Server Engine (7-Year-Old Penny)",
    createdAt: "2026-10-13T16:40:00.000Z",
  },

  // 9. Persona: Military Drill Sergeant
  {
    id: "seed_turn_13",
    sessionId: "sess_persona_drill_sergeant",
    studentMessage: "Sergeant, I ordered food at 2 AM again and blew my weekend cash.",
    coachReply: "HALT! That is an unauthorized breach of fiscal perimeter! Delete the delivery app shortcut immediately, report to the kitchen for water, and lock down all remaining funds until Monday morning! Dismissed!",
    empathyLevel: 1,
    empathyStage: 4,
    stageTitle: "The Stretched-Budget Student",
    goalOrientation: 10,
    goal: "Enforce strict financial operational security and eliminate budget leaks.",
    provider: "built-in",
    model: "Server Engine (Drill Sergeant)",
    createdAt: "2026-10-13T16:55:00.000Z",
  },

  // 10. Persona: Sarcastic College Friend
  {
    id: "seed_turn_14",
    sessionId: "sess_persona_sarcastic",
    studentMessage: "Do I really need to budget? Money comes and money goes.",
    coachReply: "Yes, and right now money is sprinting away from you like it saw a ghost. You don't need a PhD in finance, just stop buying ₹300 iced coffees when you have ₹42 in your bank account.",
    empathyLevel: 4,
    empathyStage: 2,
    stageTitle: "The Lifestyle Spender",
    goalOrientation: 7,
    goal: "Prevent the student from going broke over impulse orders.",
    provider: "built-in",
    model: "Server Engine (Sarcastic Bestie)",
    createdAt: "2026-10-13T17:02:00.000Z",
  },

  // 11. Off-Topic Twist & Domain Redirection
  {
    id: "seed_turn_15",
    sessionId: "sess_domain_offtopic_twist",
    studentMessage: "Who is better, Messi or Ronaldo?",
    coachReply: "As much as I could debate football all day, I'm your money coach! Let's make sure your bank balance is winning its own championship instead. Got any college expense or savings questions we can tackle today?",
    empathyLevel: 7,
    empathyStage: 3,
    stageTitle: "The Aspiring Wealth Builder",
    goalOrientation: 6,
    goal: "Redirect non-financial query back to student money coach domain.",
    provider: "built-in",
    model: "Penny Didi Engine",
    createdAt: "2026-10-13T17:10:00.000Z",
  },

  // 12. Inactivity Check
  {
    id: "seed_turn_16",
    sessionId: "sess_inactivity_check",
    studentMessage: "How should I plan my expenses for exam week?",
    coachReply: "Exam weeks are hectic, so plan for healthy grab-and-go snacks and keep a small ₹300 comfort cushion so you don't panic while studying. What's your estimated budget for the week?",
    empathyLevel: 7,
    empathyStage: 4,
    stageTitle: "The Stretched-Budget Student",
    goalOrientation: 6,
    goal: "Support student through high-stress exam week budgeting.",
    provider: "built-in",
    model: "Penny Didi Engine",
    createdAt: "2026-10-13T17:45:00.000Z",
  },
  {
    id: "seed_turn_17",
    sessionId: "sess_inactivity_check",
    studentMessage: "(No input for 45s)",
    coachReply: "Are you still there?",
    empathyLevel: 7,
    empathyStage: 4,
    stageTitle: "The Stretched-Budget Student",
    goalOrientation: 6,
    goal: "Check in gently on student after inactivity.",
    provider: "built-in",
    model: "Inactivity Reminder (45s)",
    createdAt: "2026-10-13T17:45:45.000Z",
  },
];
