"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { api, type SAPTCode, type SAPQueryResponse } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Search,
  ChevronDown,
  ChevronRight,
  Terminal,
  MapPin,
  ListChecks,
  AlertTriangle,
  Lightbulb,
  ClipboardList,
  Loader2,
  BookOpen,
  Sparkles,
} from "lucide-react";

const popularTCodes = [
  { code: "FB50", desc: "G/L Account Posting", module: "FI" },
  { code: "F-02", desc: "Enter G/L Account Document", module: "FI" },
  { code: "F110", desc: "Automatic Payment Program", module: "FI" },
  { code: "FB60", desc: "Enter Vendor Invoice", module: "FI-AP" },
  { code: "FB70", desc: "Enter Customer Invoice", module: "FI-AR" },
  { code: "FBL1N", desc: "Vendor Line Items", module: "FI-AP" },
  { code: "FBL3N", desc: "G/L Account Line Items", module: "FI" },
  { code: "F-53", desc: "Post Outgoing Payments", module: "FI" },
  { code: "F-28", desc: "Post Incoming Payments", module: "FI" },
];

const moduleColors: Record<string, string> = {
  FI: "bg-brand-500/10 text-brand-400 border-brand-500/20",
  "FI-AP": "bg-accent-500/10 text-accent-400 border-accent-500/20",
  "FI-AR": "bg-success-500/10 text-success-400 border-success-500/20",
};

function CollapsibleSection({
  title,
  icon: Icon,
  children,
  defaultOpen = true,
}: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-border/50 last:border-b-0">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2 px-5 py-3 text-sm font-medium transition-colors hover:bg-muted/50"
      >
        <Icon className="h-4 w-4 text-muted-foreground" />
        <span>{title}</span>
        <div className="ml-auto">
          {open ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </button>
      {open && <div className="px-5 pb-4">{children}</div>}
    </div>
  );
}

function TCodeResultCard({ tcode }: { tcode: SAPTCode }) {
  return (
    <div className="animate-scale-in overflow-hidden rounded-xl border border-border/50 bg-card">
      {/* Header */}
      <div className="bg-gradient-to-r from-brand-600/10 to-accent-600/5 px-5 py-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Badge className="bg-brand-600 text-white font-mono text-xs">
                {tcode.tcode}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {tcode.module}
              </Badge>
            </div>
            <h3 className="mt-2 text-lg font-semibold">{tcode.description}</h3>
          </div>
          <Terminal className="h-5 w-5 text-brand-400" />
        </div>
      </div>

      {/* Sections */}
      <CollapsibleSection title="Navigation Path" icon={MapPin}>
        <p className="rounded-lg bg-muted/50 px-3 py-2 font-mono text-sm text-muted-foreground">
          {tcode.navigation}
        </p>
      </CollapsibleSection>

      <CollapsibleSection title="Required Fields" icon={ClipboardList}>
        <div className="flex flex-wrap gap-2">
          {tcode.required_fields.map((field) => (
            <Badge key={field} variant="secondary" className="text-xs">
              {field}
            </Badge>
          ))}
        </div>
      </CollapsibleSection>

      <CollapsibleSection title="Steps" icon={ListChecks}>
        <ol className="space-y-2">
          {tcode.steps.map((step, i) => (
            <li key={i} className="flex gap-3 text-sm">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-500/10 text-xs font-medium text-brand-400">
                {i + 1}
              </span>
              <span className="text-muted-foreground">{step}</span>
            </li>
          ))}
        </ol>
      </CollapsibleSection>

      <CollapsibleSection title="Common Errors" icon={AlertTriangle} defaultOpen={false}>
        <div className="space-y-3">
          {tcode.common_errors.map((err, i) => (
            <div key={i} className="rounded-lg border border-error-500/10 bg-error-500/5 p-3">
              <p className="text-sm font-medium text-error-400">{err.error}</p>
              <p className="mt-1 text-xs text-muted-foreground">{err.solution}</p>
            </div>
          ))}
        </div>
      </CollapsibleSection>

      <CollapsibleSection title="Best Practices" icon={Lightbulb} defaultOpen={false}>
        <ul className="space-y-2">
          {tcode.best_practices.map((practice, i) => (
            <li key={i} className="flex gap-2 text-sm text-muted-foreground">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning-400" />
              {practice}
            </li>
          ))}
        </ul>
      </CollapsibleSection>
    </div>
  );
}

export default function SAPAssistantPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SAPTCode[]>([]);
  const [explanation, setExplanation] = useState("");
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  async function handleSearch(searchQuery?: string) {
    const q = searchQuery ?? query;
    if (!q.trim()) return;

    setLoading(true);
    setSearched(true);

    try {
      const data: SAPQueryResponse = await api.querySAP(q.trim());
      setResults(data.tcodes);
      setExplanation(data.explanation);
    } catch {
      // Demo fallback
      const match = popularTCodes.find(
        (t) => t.code.toLowerCase() === q.trim().toLowerCase()
      );
      const demoTCode: SAPTCode = {
        tcode: match?.code ?? q.trim().toUpperCase(),
        description: match?.desc ?? "SAP Transaction Code",
        module: match?.module ?? "FI",
        navigation: `SAP Menu → Accounting → Financial Accounting → ${match?.desc ?? "Transaction"}`,
        required_fields: ["Company Code", "Document Date", "Posting Date", "Currency", "Amount"],
        steps: [
          `Enter transaction code ${match?.code ?? q.trim().toUpperCase()} in the command field`,
          "Fill in header data: Company Code, Document Date, Posting Date",
          "Enter line items with account assignments",
          "Verify and simulate the document",
          "Post the document",
        ],
        common_errors: [
          { error: "No authorization", solution: "Contact your SAP admin to assign proper roles" },
          { error: "Period not open", solution: "Check posting period in OB52 and open if needed" },
        ],
        best_practices: [
          "Always simulate before posting",
          "Use document splitting for parallel accounting",
          "Set up recurring entries for periodic transactions",
        ],
      };
      setResults([demoTCode]);
      setExplanation("Demo mode: showing sample T-Code information. Connect the backend for real SAP data.");
      toast.info("Using demo mode — connect backend for real SAP data");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">SAP Assistant</h1>
        <p className="mt-1 text-muted-foreground">
          Search SAP T-Codes and get step-by-step navigation guides.
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Search T-Code (e.g., FB50) or describe what you want to do..."
              className="h-11 rounded-xl border-border/50 bg-muted/50 pl-10"
            />
          </div>
          <Button
            onClick={() => handleSearch()}
            disabled={!query.trim() || loading}
            className="h-11 gap-2 rounded-xl bg-brand-600 px-6 text-white hover:bg-brand-700"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Search
          </Button>
        </div>
      </div>

      {/* Popular T-Codes */}
      {!searched && (
        <div>
          <h2 className="mb-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Popular T-Codes
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {popularTCodes.map((tcode, i) => (
              <button
                key={tcode.code}
                onClick={() => {
                  setQuery(tcode.code);
                  handleSearch(tcode.code);
                }}
                className={cn(
                  "group flex items-center gap-4 rounded-xl border border-border/50 bg-card p-4 text-left transition-all duration-200 hover:border-brand-500/30 hover:shadow-md",
                  "animate-slide-up"
                )}
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-500/10">
                  <Terminal className="h-4.5 w-4.5 text-brand-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold">{tcode.code}</span>
                    <Badge
                      variant="outline"
                      className={cn("text-[10px]", moduleColors[tcode.module] ?? "")}
                    >
                      {tcode.module}
                    </Badge>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{tcode.desc}</p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/30 transition-colors group-hover:text-brand-400" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="space-y-4">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      )}

      {/* Results */}
      {!loading && searched && results.length > 0 && (
        <div className="space-y-6">
          {explanation && (
            <div className="rounded-xl border border-brand-500/20 bg-brand-500/5 p-4">
              <div className="flex items-start gap-2">
                <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
                <p className="text-sm text-muted-foreground">{explanation}</p>
              </div>
            </div>
          )}

          <div className="space-y-6">
            {results.map((tcode) => (
              <TCodeResultCard key={tcode.tcode} tcode={tcode} />
            ))}
          </div>
        </div>
      )}

      {/* No results */}
      {!loading && searched && results.length === 0 && (
        <div className="flex flex-col items-center py-16 text-center">
          <Search className="mb-4 h-12 w-12 text-muted-foreground/30" />
          <h3 className="font-semibold">No T-Codes found</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a different search term or browse the popular T-Codes above.
          </p>
          <Button variant="outline" className="mt-4" onClick={() => setSearched(false)}>
            Browse T-Codes
          </Button>
        </div>
      )}
    </div>
  );
}
