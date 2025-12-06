'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import ChatMessage from './ChatMessage';
import FileUpload from './FileUpload';
import ConversationHistory from './ConversationHistory';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at?: string;
}

interface UploadedFile {
  id: string;
  name: string;
  size: number;
  hasExtractedText: boolean;
}

interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

interface Providers {
  openai: boolean;
  gemini: boolean;
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [providers, setProviders] = useState<Providers>({ openai: false, gemini: false });
  const [selectedProvider, setSelectedProvider] = useState<'openai' | 'gemini' | ''>('');
  const [showUpload, setShowUpload] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Fetch available providers
  useEffect(() => {
    fetch('/api/chat')
      .then(res => res.json())
      .then(data => {
        setProviders(data.providers);
        if (data.providers.openai) setSelectedProvider('openai');
        else if (data.providers.gemini) setSelectedProvider('gemini');
      })
      .catch(console.error);
  }, []);

  // Fetch conversation history
  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/history');
      const data = await res.json();
      setConversations(data.conversations || []);
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
    }
  }, []);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Load a conversation
  const loadConversation = async (id: string) => {
    try {
      const res = await fetch(`/api/history?id=${id}`);
      const data = await res.json();
      if (data.conversation) {
        setConversationId(id);
        setMessages(data.conversation.messages || []);
        setUploadedFiles(
          (data.conversation.files || []).map((f: { id: string; original_name: string; file_size: number; extracted_text: string }) => ({
            id: f.id,
            name: f.original_name,
            size: f.file_size,
            hasExtractedText: !!f.extracted_text,
          }))
        );
        setShowUpload(false);
      }
    } catch (error) {
      console.error('Failed to load conversation:', error);
    }
  };

  // Start new conversation
  const startNewConversation = () => {
    setConversationId(null);
    setMessages([]);
    setUploadedFiles([]);
    setShowUpload(true);
    setInput('');
  };

  // Delete conversation
  const deleteConversation = async (id: string) => {
    try {
      await fetch(`/api/history?id=${id}`, { method: 'DELETE' });
      if (conversationId === id) {
        startNewConversation();
      }
      fetchConversations();
    } catch (error) {
      console.error('Failed to delete conversation:', error);
    }
  };

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle file upload
  const handleUploadComplete = (newConversationId: string, file: UploadedFile) => {
    setConversationId(newConversationId);
    setUploadedFiles(prev => [...prev, file]);
    setShowUpload(false);
    fetchConversations();
  };

  // Send message
  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;
    if (!providers.openai && !providers.gemini) {
      alert('No AI provider configured. Please set OPENAI_API_KEY or GEMINI_API_KEY in .env.local');
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage.content,
          conversationId,
          provider: selectedProvider || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to send message');
      }

      if (!conversationId) {
        setConversationId(data.conversationId);
      }

      setMessages(prev => [...prev, data.message]);
      fetchConversations();
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          content: `Error: ${error instanceof Error ? error.message : 'Failed to get response'}`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle textarea auto-resize and Enter key
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    // Auto-resize
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 200)}px`;
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <ConversationHistory
        conversations={conversations}
        currentId={conversationId}
        onSelect={loadConversation}
        onNew={startNewConversation}
        onDelete={deleteConversation}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="bg-white border-b px-4 py-3 flex items-center gap-4 shadow-sm">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 hover:bg-gray-100 rounded-lg"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="flex items-center gap-3 flex-1">
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center shadow-md">
              <span className="text-white font-bold text-lg">F</span>
            </div>
            <div>
              <h1 className="font-bold text-gray-900">Fee - SESMag Agent</h1>
              <p className="text-xs text-gray-500">AI-powered SESMag review from Fee&apos;s perspective</p>
            </div>
          </div>

          {/* Provider selector */}
          {(providers.openai || providers.gemini) && (
            <select
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value as 'openai' | 'gemini')}
              className="text-sm border rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {providers.openai && <option value="openai">GPT-4o</option>}
              {providers.gemini && <option value="gemini">Gemini</option>}
            </select>
          )}
        </header>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {messages.length === 0 && showUpload ? (
            <div className="max-w-2xl mx-auto">
              {/* Welcome section */}
              <div className="text-center mb-8">
                <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
                  <span className="text-white font-bold text-3xl">F</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Welcome to Fee SESMag Agent
                </h2>
                <p className="text-gray-600 max-w-lg mx-auto">
                  I&apos;m Fee, a SESMag persona representing users with high technology access and confidence.
                  Upload a PDF document and I&apos;ll provide a SESMag review from my perspective.
                </p>
              </div>

              {/* File upload */}
              <div className="mb-8">
                <FileUpload
                  conversationId={conversationId}
                  onUploadComplete={handleUploadComplete}
                  disabled={isLoading}
                />
              </div>

              {/* Quick info cards */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl p-4 border shadow-sm">
                  <h3 className="font-semibold text-gray-900 mb-2">About Fee</h3>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>High technology access</li>
                    <li>Risk-tolerant explorer</li>
                    <li>High self-efficacy</li>
                    <li>Views tech output as challengeable</li>
                  </ul>
                </div>
                <div className="bg-white rounded-xl p-4 border shadow-sm">
                  <h3 className="font-semibold text-gray-900 mb-2">What I Review</h3>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>Software documentation</li>
                    <li>User interface designs</li>
                    <li>Technical specifications</li>
                    <li>Any document for inclusivity</li>
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto">
              {/* Uploaded files indicator */}
              {uploadedFiles.length > 0 && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2 text-green-700">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-sm font-medium">
                      {uploadedFiles.length} file(s) loaded for review
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {uploadedFiles.map(file => (
                      <span key={file.id} className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                        {file.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Messages */}
              {messages.map((msg) => (
                <ChatMessage
                  key={msg.id}
                  role={msg.role}
                  content={msg.content}
                  timestamp={msg.created_at}
                />
              ))}

              {/* Loading indicator */}
              {isLoading && (
                <div className="flex justify-start mb-4">
                  <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
                        <span className="text-white text-xs font-bold">F</span>
                      </div>
                      <span className="text-sm text-purple-600 font-semibold">Fee is thinking...</span>
                    </div>
                    <div className="flex gap-1 mt-2">
                      <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input area */}
        <div className="border-t bg-white p-4">
          <div className="max-w-3xl mx-auto">
            {/* Show upload button if conversation started */}
            {!showUpload && (
              <div className="mb-2 flex items-center gap-2">
                <label className="cursor-pointer flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                  </svg>
                  <span>Attach PDF</span>
                  <input
                    type="file"
                    accept=".pdf"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const formData = new FormData();
                        formData.append('file', file);
                        if (conversationId) formData.append('conversationId', conversationId);
                        fetch('/api/upload', { method: 'POST', body: formData })
                          .then(res => res.json())
                          .then(data => {
                            if (data.file) {
                              handleUploadComplete(data.conversationId, data.file);
                            }
                          });
                      }
                    }}
                  />
                </label>
              </div>
            )}

            <div className="flex gap-2 items-end">
              <textarea
                ref={inputRef}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder="Ask Fee about your document or SESMag methodology..."
                disabled={isLoading}
                rows={1}
                className="flex-1 resize-none border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
              <button
                onClick={sendMessage}
                disabled={isLoading || !input.trim()}
                className="px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>

            {!providers.openai && !providers.gemini && (
              <p className="text-xs text-red-500 mt-2 text-center">
                No AI provider configured. Add OPENAI_API_KEY or GEMINI_API_KEY to .env.local
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
