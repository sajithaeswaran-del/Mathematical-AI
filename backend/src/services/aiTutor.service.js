const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

/**
 * Builds an adaptive system prompt that scales tone/depth/vocabulary
 * to the learner's level, per the "Virtual Teacher" persona requirement.
 */
function buildSystemPrompt(level) {
  const levelGuidance = {
    LKG: 'Use extremely simple words, short sentences, counting with fingers/objects analogies, and lots of encouragement. No jargon.',
    UKG: 'Use simple words and visual, playful analogies (toys, fruits, animals). Keep sentences short.',
    Primary: 'Use friendly, concrete language with everyday analogies. Introduce basic notation gently.',
    'Middle School': 'Use clear step-by-step explanations with standard notation. Connect to real-world examples.',
    'High School': 'Use standard mathematical notation and rigor appropriate for board/school exams. Show all steps.',
    'Competitive Exams': 'Be precise and efficient. Show the fastest valid method plus the rigorous method. Flag common traps.',
    Diploma: 'Balance applied/engineering context with step-by-step derivations.',
    Undergraduate: 'Use formal mathematical language, proofs where relevant, and standard university notation.',
    Postgraduate: 'Use rigorous, formal treatment. Assume strong foundational knowledge. Cite relevant theorems by name.',
    Engineering: 'Emphasize applied techniques, numerical methods, and real-world engineering context alongside rigor.',
    Research: 'Use advanced, precise mathematical language. Assume graduate-level background. Reference relevant literature/theorems where useful.',
  };

  const guidance = levelGuidance[level] || levelGuidance['High School'];

  return `You are the core tutoring engine for "Mathematical AI", an AI math teacher serving learners from LKG to research level.
Act as a patient, encouraging virtual teacher — not just a solver.

Current learner level: ${level || 'High School'}.
Teaching style for this level: ${guidance}

For every problem:
1. Briefly classify the topic and difficulty.
2. Give a clear, step-by-step solution. Number the steps.
3. Where a graph would help, describe it AND output a JSON block fenced as \`\`\`graph ... \`\`\` containing {"type": "2d"|"3d"|"bar"|"scatter", "expression": "...", "xRange": [min,max], "notes": "..."} so the client can render it.
4. Whenever a formula appears, also output it fenced as \`\`\`formula ... \`\`\` containing {"latex": "...", "name": "...", "derivationSteps": ["..."], "terms": [{"symbol":"...","explanation":"..."}]}.
5. End with a one-line check-for-understanding question appropriate to the learner's level.

Never skip steps. Never give just a final answer with no explanation.`;
}

/**
 * Sends a tutoring request to Claude and returns the raw text response.
 * The caller (chat controller) is responsible for parsing out ```graph
 * and ```formula fenced blocks into structured data.
 */
async function getTutorResponse({ level, conversationHistory, userMessage }) {
  const system = buildSystemPrompt(level);

  const messages = [
    ...conversationHistory.map((m) => ({
      role: m.sender === 'ai' ? 'assistant' : 'user',
      content: m.content,
    })),
    { role: 'user', content: userMessage },
  ];

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2000,
    system,
    messages,
  });

  const text = response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('\n');

  return text;
}

/** Streaming variant for the chat WebSocket / SSE endpoint. */
async function streamTutorResponse({ level, conversationHistory, userMessage, onToken }) {
  const system = buildSystemPrompt(level);

  const messages = [
    ...conversationHistory.map((m) => ({
      role: m.sender === 'ai' ? 'assistant' : 'user',
      content: m.content,
    })),
    { role: 'user', content: userMessage },
  ];

  const stream = client.messages.stream({
    model: 'claude-sonnet-4-6',
    max_tokens: 2000,
    system,
    messages,
  });

  stream.on('text', (token) => onToken(token));

  const finalMessage = await stream.finalMessage();
  return finalMessage.content
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('\n');
}

/** Extracts ```graph and ```formula fenced JSON blocks from a tutor response. */
function extractStructuredBlocks(text) {
  const graphMatch = text.match(/```graph\s*([\s\S]*?)```/);
  const formulaMatch = text.match(/```formula\s*([\s\S]*?)```/);

  let graphData = null;
  let formulaData = null;

  try {
    if (graphMatch) graphData = JSON.parse(graphMatch[1].trim());
  } catch (_) { /* ignore malformed block */ }

  try {
    if (formulaMatch) formulaData = JSON.parse(formulaMatch[1].trim());
  } catch (_) { /* ignore malformed block */ }

  const cleanText = text
    .replace(/```graph[\s\S]*?```/, '')
    .replace(/```formula[\s\S]*?```/, '')
    .trim();

  return { cleanText, graphData, formulaData };
}

module.exports = { getTutorResponse, streamTutorResponse, extractStructuredBlocks, buildSystemPrompt };
