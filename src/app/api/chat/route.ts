import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { chat, ChatMessage, getAvailableProviders } from '@/lib/ai-client';
import {
  createConversation,
  addMessage,
  getMessagesByConversation,
  getFilesByConversation,
  getConversation,
  MessageRecord,
  FileRecord,
} from '@/lib/database';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, conversationId, provider } = body;

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    // Check if AI is configured
    const providers = getAvailableProviders();
    if (!providers.openai && !providers.gemini) {
      return NextResponse.json(
        { error: 'No AI provider configured. Please set OPENAI_API_KEY or GEMINI_API_KEY.' },
        { status: 500 }
      );
    }

    let currentConversationId = conversationId;

    // Create new conversation if needed
    if (!currentConversationId) {
      currentConversationId = uuidv4();
      const title = message.substring(0, 50) + (message.length > 50 ? '...' : '');
      createConversation(currentConversationId, title);
    } else {
      // Verify conversation exists
      const conv = getConversation(currentConversationId);
      if (!conv) {
        return NextResponse.json(
          { error: 'Conversation not found' },
          { status: 404 }
        );
      }
    }

    // Save user message
    const userMessageId = uuidv4();
    addMessage(userMessageId, currentConversationId, 'user', message);

    // Get conversation history
    const dbMessages = getMessagesByConversation(currentConversationId) as MessageRecord[];
    const chatMessages: ChatMessage[] = dbMessages.map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

    // Get any PDF content from uploaded files
    const files = getFilesByConversation(currentConversationId) as FileRecord[];
    const pdfContent = files
      .filter((f) => f.extracted_text)
      .map((f) => `[File: ${f.original_name}]\n${f.extracted_text}`)
      .join('\n\n---\n\n');

    // Get AI response
    const aiResponse = await chat(
      chatMessages,
      pdfContent || undefined,
      provider as 'openai' | 'gemini' | undefined
    );

    // Save assistant message
    const assistantMessageId = uuidv4();
    addMessage(assistantMessageId, currentConversationId, 'assistant', aiResponse.content);

    return NextResponse.json({
      conversationId: currentConversationId,
      message: {
        id: assistantMessageId,
        role: 'assistant',
        content: aiResponse.content,
      },
      provider: aiResponse.provider,
    });
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to process chat' },
      { status: 500 }
    );
  }
}

// Get available providers
export async function GET() {
  const providers = getAvailableProviders();
  return NextResponse.json({ providers });
}
