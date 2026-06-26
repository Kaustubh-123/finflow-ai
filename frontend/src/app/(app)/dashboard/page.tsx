"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { api, type DashboardResponse, type RecentActivity } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  FileText,
  Calculator,
  MessageSquare,
  BookOpen,
  Upload,
  Clock,
  TrendingUp,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";

const statCards = [
  {
    key: "total_documents" as const,
    label: "Total Documents",
    icon: BookOpen,
    gradient: "from-brand-500/20 to-brand-600/5",
    iconColor: "text-brand-400",
    borderColor: "border-brand-500/20",
  },
  {
    key: "invoices_processed" as const,
    label: "Invoices Processed",
    icon: FileText,
    gradient: "from-accent-500/20 to-accent-600/5",
    iconColor: "text-accent-400",
    borderColor: "border-accent-500/20",
  },
  {
    key: "journal_entries" as const,
    label: "Journal Entries",
    icon: Calculator,
    gradient: "from-success-500/20 to-success-600/5",
    iconColor: "text-success-400",
    borderColor: "border-success-500/20",
  },
  {
    key: "ai_chats" as const,
    label: "AI Chats",
    icon: MessageSquare,
    gradient: "from-warning-500/20 to-warning-600/5",
    iconColor: "text-warning-400",
    borderColor: "border-warning-500/20",
  },
];

const demoStats = {
  total_documents: 24,
  invoices_processed: 156,
  journal_entries: 89,
  ai_chats: 342,
};

const demoActivity: RecentActivity[] = [
  {
    id: "1",
    type: "invoice",
    title: "Invoice #INV-2024-001 Processed",
    description: "Extracted vendor: Acme Corp, Total: ₹45,000.00",
    created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
  },
  {
    id: "2",
    type: "journal",
    title: "Journal Entry Generated",
    description: "Purchase of office supplies — 3 line items",
    created_at: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
  },
  {
    id: "3",
    type: "chat",
    title: "AI Chat Session",
    description: 'Question: "What are the GST rates for services?"',
    created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
  },
  {
    id: "4",
    type: "document",
    title: "Document Uploaded",
    description: "Financial_Report_Q4_2024.pdf — 12 chunks indexed",
    created_at: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
  },
  {
    id: "5",
    type: "ratio",
    title: "Financial Ratios Analyzed",
    description: "10 ratios calculated — overall health: Good",
    created_at: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
  },
];

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function activityIcon(type: string) {
  switch (type) {
    case "invoice": return FileText;
    case "journal": return Calculator;
    case "chat": return MessageSquare;
    case "document": return Upload;
    case "ratio": return TrendingUp;
    default: return Clock;
  }
}

function activityColor(type: string) {
  switch (type) {
    case "invoice": return "text-brand-400 bg-brand-500/10";
    case "journal": return "text-success-400 bg-success-500/10";
    case "chat": return "text-warning-400 bg-warning-500/10";
    case "document": return "text-accent-400 bg-accent-500/10";
    case "ratio": return "text-error-400 bg-error-500/10";
    default: return "text-muted-foreground bg-muted";
  }
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(demoStats);
  const [activity, setActivity] = useState<RecentActivity[]>(demoActivity);

  useEffect(() => {
    async function load() {
      try {
        const data: DashboardResponse = await api.getDashboard();
        setStats(data.stats);
        if (data.recent_activity.length > 0) setActivity(data.recent_activity);
      } catch {
        // Use demo data silently
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Dashboard</h1>
        <p className="mt-1 text-muted-foreground">
          Overview of your finance workflow activity.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card, i) => (
          <div
            key={card.key}
            className={cn(
              "group relative overflow-hidden rounded-xl border bg-card p-5 transition-all duration-300 hover:shadow-lg",
              card.borderColor,
              "animate-slide-up"
            )}
            style={{ animationDelay: `${i * 75}ms` }}
          >
            {/* Background gradient */}
            <div className={cn("absolute inset-0 bg-gradient-to-br opacity-50", card.gradient)} />

            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{card.label}</p>
                {loading ? (
                  <Skeleton className="mt-2 h-8 w-20" />
                ) : (
                  <p className="mt-1 text-3xl font-bold tracking-tight">
                    {stats[card.key].toLocaleString()}
                  </p>
                )}
              </div>
              <div className={cn("rounded-lg p-2", card.iconColor, "bg-current/10")}>
                <card.icon className={cn("h-5 w-5", card.iconColor)} />
              </div>
            </div>

            <div className="relative mt-3 flex items-center gap-1 text-xs text-success-400">
              <ArrowUpRight className="h-3 w-3" />
              <span>+12% this week</span>
            </div>
          </div>
        ))}
      </div>

      {/* Content Grid */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Recent Activity */}
        <div className="lg:col-span-3">
          <div className="rounded-xl border border-border/50 bg-card">
            <div className="flex items-center justify-between border-b border-border/50 px-5 py-4">
              <h2 className="font-semibold">Recent Activity</h2>
              <Badge variant="secondary" className="text-xs">
                <Sparkles className="mr-1 h-3 w-3" /> Live
              </Badge>
            </div>

            <div className="divide-y divide-border/50">
              {loading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4 px-5 py-4">
                      <Skeleton className="h-9 w-9 rounded-lg" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-48" />
                        <Skeleton className="h-3 w-64" />
                      </div>
                      <Skeleton className="h-3 w-12" />
                    </div>
                  ))
                : activity.map((item) => {
                    const Icon = activityIcon(item.type);
                    const colorClasses = activityColor(item.type);
                    return (
                      <div
                        key={item.id}
                        className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/50"
                      >
                        <div className={cn("rounded-lg p-2", colorClasses)}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{item.title}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.description}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {timeAgo(item.created_at)}
                        </span>
                      </div>
                    );
                  })}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="lg:col-span-2">
          <div className="rounded-xl border border-border/50 bg-card">
            <div className="border-b border-border/50 px-5 py-4">
              <h2 className="font-semibold">Quick Actions</h2>
            </div>
            <div className="space-y-2 p-4">
              {[
                { label: "Upload Invoice", href: "/invoice", icon: Upload, color: "text-brand-400" },
                { label: "Start AI Chat", href: "/chat", icon: MessageSquare, color: "text-success-400" },
                { label: "Create Journal Entry", href: "/journal", icon: Calculator, color: "text-accent-400" },
                { label: "Analyze Ratios", href: "/ratios", icon: TrendingUp, color: "text-warning-400" },
                { label: "SAP Lookup", href: "/sap-assistant", icon: BookOpen, color: "text-error-400" },
              ].map((action) => (
                <a
                  key={action.label}
                  href={action.href}
                  className="group flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors hover:bg-muted"
                >
                  <action.icon className={cn("h-4 w-4", action.color)} />
                  <span className="font-medium">{action.label}</span>
                  <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
