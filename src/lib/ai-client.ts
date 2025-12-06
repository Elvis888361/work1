import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { FEE_SYSTEM_PROMPT, SESMAG_KNOWLEDGE } from './fee-persona';

// Types
export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface AIResponse {
  content: string;
  provider: 'openai' | 'gemini';
}

// Initialize clients based on available API keys
function getOpenAIClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  return new OpenAI({ apiKey });
}

function getGeminiClient(): GoogleGenerativeAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenerativeAI(apiKey);
}

// Build the full system prompt with context
function buildSystemPrompt(pdfContent?: string): string {
  let prompt = FEE_SYSTEM_PROMPT + '\n\n' + SESMAG_KNOWLEDGE;

  if (pdfContent) {
    prompt += `\n\n## Document Content for Review:\n\`\`\`\n${pdfContent}\n\`\`\`\n\nPlease analyze this document from Fee's perspective using the SESMag methodology.`;
  }

  return prompt;
}

// Chat with OpenAI (GPT-4o)
async function chatWithOpenAI(
  messages: ChatMessage[],
  pdfContent?: string
): Promise<string> {
  const client = getOpenAIClient();
  if (!client) {
    throw new Error('OpenAI API key not configured');
  }

  const systemPrompt = buildSystemPrompt(pdfContent);

  const openaiMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: 'system', content: systemPrompt },
    ...messages.map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    })),
  ];

  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    messages: openaiMessages,
    temperature: 0.7,
    max_tokens: 2000,
  });

  return response.choices[0]?.message?.content || 'No response generated';
}

// Chat with Google Gemini
async function chatWithGemini(
  messages: ChatMessage[],
  pdfContent?: string
): Promise<string> {
  const client = getGeminiClient();
  if (!client) {
    throw new Error('Gemini API key not configured');
  }

  const systemPrompt = buildSystemPrompt(pdfContent);
  const model = client.getGenerativeModel({ model: 'gemini-1.5-pro' });

  // Build conversation history for Gemini
  const history = messages.slice(0, -1).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const chat = model.startChat({
    history: [
      { role: 'user', parts: [{ text: 'Please acknowledge the following context and persona:\n\n' + systemPrompt }] },
      { role: 'model', parts: [{ text: 'I understand. I am Fee, a SESMag persona. I will analyze documents and provide feedback from my perspective as someone with high technology access, high self-efficacy, and a risk-tolerant approach to technology. I\'m ready to help with SESMag reviews.' }] },
      ...history as Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>,
    ],
  });

  const lastMessage = messages[messages.length - 1];
  const result = await chat.sendMessage(lastMessage.content);
  const response = await result.response;

  return response.text() || 'No response generated';
}

// Main chat function - tries OpenAI first, falls back to Gemini
export async function chat(
  messages: ChatMessage[],
  pdfContent?: string,
  preferredProvider?: 'openai' | 'gemini'
): Promise<AIResponse> {
  const hasOpenAI = !!process.env.OPENAI_API_KEY;
  const hasGemini = !!process.env.GEMINI_API_KEY;

  if (!hasOpenAI && !hasGemini) {
    throw new Error('No AI API key configured. Please set OPENAI_API_KEY or GEMINI_API_KEY in your .env.local file.');
  }

  // Use preferred provider if specified and available
  if (preferredProvider === 'openai' && hasOpenAI) {
    const content = await chatWithOpenAI(messages, pdfContent);
    return { content, provider: 'openai' };
  }

  if (preferredProvider === 'gemini' && hasGemini) {
    const content = await chatWithGemini(messages, pdfContent);
    return { content, provider: 'gemini' };
  }

  // Default: try OpenAI first, then Gemini
  if (hasOpenAI) {
    try {
      const content = await chatWithOpenAI(messages, pdfContent);
      return { content, provider: 'openai' };
    } catch (error) {
      console.error('OpenAI error, falling back to Gemini:', error);
      if (hasGemini) {
        const content = await chatWithGemini(messages, pdfContent);
        return { content, provider: 'gemini' };
      }
      throw error;
    }
  }

  // Only Gemini available
  const content = await chatWithGemini(messages, pdfContent);
  return { content, provider: 'gemini' };
}

// Check which providers are available
export function getAvailableProviders(): { openai: boolean; gemini: boolean } {
  return {
    openai: !!process.env.OPENAI_API_KEY,
    gemini: !!process.env.GEMINI_API_KEY,
  };
}
