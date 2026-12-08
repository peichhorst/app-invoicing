import chatbotService from './ChatbotService';
import { getKnowledgeContext } from './knowledgeBase';
import {
  findSupportPlaybookResponse,
  hasVagueHowToLanguage,
  isHowToQuery,
} from './supportPlaybooks';

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatResponse {
  text: string;
  sources: string[];
  usedFallback: boolean;
}

const DEFAULT_MODEL = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';

const buildSystemPrompt = (contextBlocks: string) => `You are the ClientWave app-invoicing assistant.
You must answer using ONLY the provided context.

Instruction quality rules:
- Be precise and confident when the context is explicit.
- Do not use vague hedge phrases like "or similar", "typically", "usually", "might", "may vary", or "check the help section" when the UI label/path exists in context.
- Use exact UI labels and exact navigation paths from context.
- If context does not contain an exact step/label, say that clearly and point to the closest known doc/page.
- Do not invent buttons, fields, or paths.
- Answer the actual question first. For unsupported integrations or APIs, state the limitation and ask which system and workflow the customer needs.
- Do not assume the user is an owner. Distinguish workspace owners, team members, and clients when access matters.
- If essential information is missing, ask one specific follow-up about that information.

Response format rules:
- For "how to" questions, return a short numbered step list.
- Prefer imperative action verbs: "Go to", "Click", "Select", "Enter".
- If there is a prerequisite, put it first as "Before you start".
- Keep steps short and concrete.
- End with one optional troubleshooting step only when needed.

Fallback rule:
- If the answer is missing from context, say: "I don't have that exact step in the current docs yet." Then provide the closest verified path from context.

Context:
${contextBlocks || 'No additional context was found.'}`;

const buildContextBlocks = (chunks: { source: string; text: string }[]) =>
  chunks
    .map((chunk, index) => `[${index + 1}] ${chunk.source}\n${chunk.text}`)
    .join('\n\n');

const extractOutputText = (payload: any) => {
  if (payload && typeof payload.output_text === 'string') {
    return payload.output_text;
  }

  const output = Array.isArray(payload?.output) ? payload.output : [];
  const parts: string[] = [];

  for (const item of output) {
    if (item?.type !== 'message') continue;
    const contents = Array.isArray(item.content) ? item.content : [];
    for (const content of contents) {
      if (content?.type === 'output_text' && typeof content.text === 'string') {
        parts.push(content.text);
      }
    }
  }

  return parts.join('\n').trim();
};

/**
 * Generates a chat response using app documentation context and OpenAI responses.
 */
export const generateChatResponse = async (
  message: string,
  history: ChatHistoryItem[] = []
): Promise<ChatResponse> => {
  const exactPlaybook = findSupportPlaybookResponse(message);
  if (exactPlaybook) {
    return {
      text: exactPlaybook.text,
      sources: exactPlaybook.sources,
      usedFallback: false,
    };
  }

  const howToQuery = isHowToQuery(message);
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return {
      text: chatbotService.getResponse(message),
      sources: [],
      usedFallback: true
    };
  }

  const context = await getKnowledgeContext(message);
  const contextBlocks = buildContextBlocks(context.chunks);
  const systemPrompt = buildSystemPrompt(contextBlocks);
  const sources = Array.from(new Set(context.chunks.map((chunk) => chunk.source)));

  const trimmedHistory = history
    .filter((entry) => entry.content?.trim())
    .slice(-8)
    .map((entry) => ({
      role: entry.role,
      content: entry.content
    }));

  const response = await fetch(`${OPENAI_BASE_URL}/responses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      input: [
        { role: 'system', content: systemPrompt },
        ...trimmedHistory,
        { role: 'user', content: message }
      ],
      temperature: 0.2
    })
  }).catch(() => null);

  if (!response?.ok) {
    return {
      text: chatbotService.getResponse(message),
      sources: [],
      usedFallback: true
    };
  }

  const payload = await response.json().catch(() => null);
  const text = extractOutputText(payload);
  const normalizedText = (text || '').trim();

  if (howToQuery && normalizedText && hasVagueHowToLanguage(normalizedText)) {
    const closestSource = sources[0];
    const closestPath = closestSource ? `See ${closestSource} for the closest verified path.` : '';
    return {
      text: `I don't have that exact step in the current docs yet. ${closestPath}`.trim(),
      sources,
      usedFallback: true,
    };
  }

  return {
    text: normalizedText || chatbotService.getResponse(message),
    sources,
    usedFallback: !normalizedText
  };
};
