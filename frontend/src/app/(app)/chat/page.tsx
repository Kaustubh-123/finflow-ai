"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import { api, type ChatMessage, type ChatSession } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import {
  Brain,
  Send,
  Plus,
  MessageSquare,
  Trash2,
  Sparkles,
  User,
  Loader2,
} from "lucide-react";

const suggestions = [
  "Explain GST input tax credit rules",
  "What is IFRS 16 about leases?",
  "Journal entry for credit purchases",
  "Difference between accrual and cash basis",
  "What are the key financial ratios?",
  "How to reconcile bank statements?",
];

export default function ChatPage() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Load sessions
  useEffect(() => {
    async function loadSessions() {
      try {
        const data = await api.getChatSessions();
        setSessions(data);
        if (data.length > 0) {
          setActiveSessionId(data[0].id);
          setMessages(data[0].messages);
        }
      } catch {
        // No sessions available
      } finally {
        setLoadingSessions(false);
      }
    }
    loadSessions();
  }, []);

  // Load session messages when switching
  async function loadSession(session: ChatSession) {
    setActiveSessionId(session.id);
    try {
      const data = await api.getChatSession(session.id);
      setMessages(data.messages);
    } catch {
      setMessages(session.messages || []);
    }
  }

  function startNewChat() {
    setActiveSessionId(null);
    setMessages([]);
    setInput("");
    textareaRef.current?.focus();
  }

  async function sendMessage(content: string) {
    if (!content.trim() || sending) return;

    const userMessage: ChatMessage = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: content.trim(),
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setSending(true);

    try {
      const response = await api.sendMessage(content.trim(), activeSessionId ?? undefined);
      setActiveSessionId(response.session_id);
      setMessages((prev) => [...prev, response.message]);

      // Update sessions list
      setSessions((prev) => {
        const existingIndex = prev.findIndex((s) => s.id === response.session_id);
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            title: content.trim().slice(0, 50),
            updated_at: new Date().toISOString(),
          };
          return updated;
        }
        return [
          {
            id: response.session_id,
            title: content.trim().slice(0, 50),
            messages: [],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    } catch {
      // Fallback: generate demo response
      const demoResponse: ChatMessage = {
        id: `demo-${Date.now()}`,
        role: "assistant",
        content: `That's a great question about "${content.trim().slice(0, 60)}". Here's what I can tell you:\n\n**Key Points:**\n- This is a demo response since the backend is not connected\n- In production, the AI would provide detailed, accurate answers\n- You can ask about accounting standards, GST rules, IFRS, and more\n\n> Connect to the backend API to get real AI-powered responses.`,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, demoResponse]);
      toast.info("Using demo mode — connect backend for real AI responses");
    } finally {
      setSending(false);
    }
  }

  async function deleteSession(id: string) {
    try {
      await api.deleteChatSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeSessionId === id) {
        setActiveSessionId(null);
        setMessages([]);
      }
      toast.success("Chat session deleted");
    } catch {
      toast.error("Failed to delete session");
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  return (
    <div className="flex h-[calc(100vh-7.5rem)] gap-4">
      {/* Sessions Panel */}
      <div className="hidden w-64 shrink-0 flex-col rounded-xl border border-border/50 bg-card lg:flex">
        <div className="flex items-center justify-between border-b border-border/50 px-4 py-3">
          <h2 className="text-sm font-semibold">Chats</h2>
          <Button variant="ghost" size="icon" onClick={startNewChat} className="h-7 w-7">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <ScrollArea className="flex-1">
          <div className="space-y-1 p-2">
            {loadingSessions
              ? Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-2 rounded-lg p-2">
                    <Skeleton className="h-4 w-4" />
                    <Skeleton className="h-4 flex-1" />
                  </div>
                ))
              : sessions.map((session) => (
                  <div
                    key={session.id}
                    className={cn(
                      "group flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
                      activeSessionId === session.id
                        ? "bg-brand-500/10 text-brand-400"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                    onClick={() => loadSession(session)}
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                    <span className="flex-1 truncate">{session.title || "New Chat"}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSession(session.id);
                      }}
                      className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-error-500" />
                    </button>
                  </div>
                ))}
          </div>
        </ScrollArea>
      </div>

      {/* Chat Area */}
      <div className="flex flex-1 flex-col rounded-xl border border-border/50 bg-card">
        {/* Chat Header */}
        <div className="flex items-center gap-3 border-b border-border/50 px-5 py-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-accent-500">
            <Brain className="h-4 w-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">FinFlow AI Assistant</h2>
            <p className="text-xs text-muted-foreground">
              Expert in accounting, tax & finance
            </p>
          </div>
          <div className="ml-auto">
            <Badge variant="secondary" className="text-xs">
              <span className="mr-1 h-1.5 w-1.5 rounded-full bg-success-400 inline-block" /> Online
            </Badge>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 px-4">
          <div className="space-y-6 py-6">
            {messages.length === 0 && !sending ? (
              /* Empty State */
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500/20 to-accent-500/20">
                  <Sparkles className="h-8 w-8 text-brand-400" />
                </div>
                <h3 className="text-lg font-semibold">Start a conversation</h3>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">
                  Ask me anything about accounting, tax regulations, financial standards, or SAP.
                </p>

                {/* Suggestion Chips */}
                <div className="mt-8 flex max-w-lg flex-wrap justify-center gap-2">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => sendMessage(suggestion)}
                      className="rounded-full border border-border bg-muted/50 px-4 py-2 text-sm text-muted-foreground transition-all hover:border-brand-500/30 hover:bg-brand-500/5 hover:text-foreground"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex gap-3 animate-fade-in",
                      msg.role === "user" ? "flex-row-reverse" : "flex-row"
                    )}
                  >
                    <Avatar className="mt-1 h-8 w-8 shrink-0">
                      <AvatarFallback
                        className={cn(
                          "text-xs font-medium",
                          msg.role === "assistant"
                            ? "bg-gradient-to-br from-brand-500 to-accent-500 text-white"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {msg.role === "assistant" ? (
                          <Brain className="h-4 w-4" />
                        ) : (
                          <User className="h-4 w-4" />
                        )}
                      </AvatarFallback>
                    </Avatar>

                    <div
                      className={cn(
                        "max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
                        msg.role === "user"
                          ? "rounded-tr-md bg-brand-600 text-white"
                          : "rounded-tl-md border border-border/50 bg-muted/50"
                      )}
                    >
                      {msg.role === "assistant" ? (
                        <div className="prose prose-sm prose-slate dark:prose-invert max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      ) : (
                        <p>{msg.content}</p>
                      )}
                    </div>
                  </div>
                ))}

                {sending && (
                  <div className="flex gap-3 animate-fade-in">
                    <Avatar className="mt-1 h-8 w-8 shrink-0">
                      <AvatarFallback className="bg-gradient-to-br from-brand-500 to-accent-500 text-white">
                        <Brain className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="rounded-2xl rounded-tl-md border border-border/50 bg-muted/50 px-4 py-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Thinking...
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="border-t border-border/50 p-4">
          <div className="relative flex items-end gap-2">
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a finance question..."
              className="min-h-[44px] max-h-[120px] resize-none rounded-xl border-border/50 bg-muted/50 pr-12"
              rows={1}
            />
            <Button
              size="icon"
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || sending}
              className="absolute right-2 bottom-2 h-8 w-8 rounded-lg bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            FinFlow AI can make mistakes. Verify important financial information.
          </p>
        </div>
      </div>
    </div>
  );
}
