"use client";

import Link from "next/link";
import { useState } from "react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import {
  Brain,
  FileText,
  Calculator,
  BarChart3,
  MessageSquare,
  Search,
  Upload,
  BookOpen,
  Github,
  Menu,
  X,
  ArrowRight,
  Sparkles,
  Shield,
  Zap,
  Sun,
  Moon,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

const features = [
  {
    icon: MessageSquare,
    title: "AI Finance Chat",
    description:
      "Ask questions about accounting standards, tax laws, GST rules, and get instant expert-level answers.",
  },
  {
    icon: Search,
    title: "SAP Assistant",
    description:
      "Navigate SAP T-Codes effortlessly. Get step-by-step guides, required fields, and best practices.",
  },
  {
    icon: FileText,
    title: "Invoice Analysis",
    description:
      "Upload invoices and extract vendor details, tax, amounts, and GST numbers automatically with AI.",
  },
  {
    icon: Calculator,
    title: "Journal Entries",
    description:
      "Generate accurate debit/credit journal entries from invoices or plain text descriptions.",
  },
  {
    icon: BarChart3,
    title: "Financial Ratios",
    description:
      "Calculate profitability, liquidity, and solvency ratios with AI-powered interpretations.",
  },
  {
    icon: BookOpen,
    title: "Document Q&A",
    description:
      "Upload financial documents and ask questions. Get answers with cited source references.",
  },
  {
    icon: Shield,
    title: "Enterprise Security",
    description:
      "Your data stays yours. Self-hosted deployment with no data leaving your infrastructure.",
  },
  {
    icon: Zap,
    title: "Blazing Fast",
    description:
      "Built with modern tech stack for lightning fast responses and beautiful real-time interactions.",
  },
];

const steps = [
  {
    number: "01",
    title: "Upload or Ask",
    description:
      "Drop an invoice, type a financial question, or describe a transaction you need to record.",
  },
  {
    number: "02",
    title: "AI Processes",
    description:
      "Our AI engine analyzes your input using specialized financial models and knowledge bases.",
  },
  {
    number: "03",
    title: "Get Results",
    description:
      "Receive structured outputs — extracted data, journal entries, ratio analysis, or expert answers.",
  },
];

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <button
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      aria-label="Toggle theme"
    >
      <Sun className="hidden h-4 w-4 dark:block" />
      <Moon className="block h-4 w-4 dark:hidden" />
    </button>
  );
}

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ── Navbar ── */}
      <nav className="glass fixed top-0 right-0 left-0 z-50 border-b border-border/50">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-accent-500">
              <Brain className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight">
              Fin<span className="gradient-text">Flow</span> AI
            </span>
          </Link>

          {/* Desktop links */}
          <div className="hidden items-center gap-1 md:flex">
            {["Features", "How it Works"].map((label) => (
              <a
                key={label}
                href={`#${label.toLowerCase().replace(/\s+/g, "-")}`}
                className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {label}
              </a>
            ))}
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle />
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Github className="h-4 w-4" />
            </a>
            <Link href="/dashboard">
              <Button size="sm" className="gap-1.5 bg-brand-600 text-white hover:bg-brand-700">
                Get Started <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button
            className="rounded-lg p-2 md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="border-t border-border/50 px-4 py-4 md:hidden">
            <div className="flex flex-col gap-2">
              {["Features", "How it Works"].map((label) => (
                <a
                  key={label}
                  href={`#${label.toLowerCase().replace(/\s+/g, "-")}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-foreground"
                >
                  {label}
                </a>
              ))}
              <div className="flex items-center gap-2 pt-2">
                <ThemeToggle />
                <Link href="/dashboard" className="flex-1">
                  <Button className="w-full gap-1.5 bg-brand-600 text-white hover:bg-brand-700">
                    Get Started <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-28">
        {/* Background gradient orbs */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -left-40 h-80 w-80 rounded-full bg-brand-500/20 blur-[100px]" />
          <div className="absolute top-20 -right-20 h-60 w-60 rounded-full bg-accent-500/20 blur-[80px]" />
          <div className="absolute -bottom-20 left-1/3 h-60 w-60 rounded-full bg-brand-600/10 blur-[80px]" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          {/* Badge */}
          <div className="mb-8 inline-flex animate-fade-in items-center gap-2 rounded-full border border-border bg-muted/50 px-4 py-1.5 text-sm text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-brand-400" />
            AI-Powered Finance Automation
          </div>

          {/* Heading */}
          <h1 className="animate-fade-in text-4xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl">
            Finance workflows,
            <br />
            <span className="gradient-text">supercharged by AI</span>
          </h1>

          {/* Subtitle */}
          <p className="delay-200 mx-auto mt-6 max-w-2xl animate-fade-in text-lg leading-relaxed text-muted-foreground sm:text-xl">
            From invoice extraction to journal entries, SAP navigation to
            financial analysis — automate your entire finance workflow with
            intelligent AI assistants.
          </p>

          {/* CTAs */}
          <div className="delay-300 mt-10 flex animate-fade-in flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/dashboard">
              <Button
                size="lg"
                className="h-12 gap-2 rounded-xl bg-brand-600 px-8 text-base text-white shadow-lg shadow-brand-500/25 transition-all hover:bg-brand-700 hover:shadow-xl hover:shadow-brand-500/30"
              >
                Start for Free <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#features">
              <Button
                variant="outline"
                size="lg"
                className="h-12 rounded-xl px-8 text-base"
              >
                See Features
              </Button>
            </a>
          </div>

          {/* Hero visual: floating feature cards */}
          <div className="delay-500 relative mt-20 animate-fade-in">
            <div className="glass-card mx-auto max-w-4xl overflow-hidden rounded-2xl p-1 shadow-2xl">
              <div className="rounded-xl bg-card p-6 sm:p-10">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {[
                    { icon: FileText, label: "Invoice AI", color: "text-brand-400" },
                    { icon: Calculator, label: "Journal Entries", color: "text-success-400" },
                    { icon: Search, label: "SAP Helper", color: "text-accent-400" },
                    { icon: BarChart3, label: "Ratio Analysis", color: "text-warning-400" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex flex-col items-center gap-2 rounded-xl bg-muted/50 p-4 transition-transform hover:-translate-y-1"
                    >
                      <item.icon className={cn("h-6 w-6", item.color)} />
                      <span className="text-sm font-medium">{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Everything you need for{" "}
              <span className="gradient-text">modern finance</span>
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              A comprehensive suite of AI-powered tools designed for
              accountants, auditors, and finance professionals.
            </p>
          </div>

          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, i) => (
              <div
                key={feature.title}
                className={cn(
                  "group relative rounded-2xl border border-border/50 bg-card p-6 transition-all duration-300 hover:border-brand-500/30 hover:shadow-lg hover:shadow-brand-500/5",
                  "animate-slide-up"
                )}
                style={{ animationDelay: `${i * 75}ms` }}
              >
                <div className="mb-4 inline-flex rounded-xl bg-brand-500/10 p-2.5">
                  <feature.icon className="h-5 w-5 text-brand-400" />
                </div>
                <h3 className="mb-2 font-semibold">{feature.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it Works ── */}
      <section id="how-it-works" className="border-t border-border/50 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Simple as <span className="gradient-text">1-2-3</span>
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Get started in minutes, not months. No complex setup required.
            </p>
          </div>

          <div className="mt-16 grid gap-8 md:grid-cols-3">
            {steps.map((step, i) => (
              <div
                key={step.number}
                className="relative rounded-2xl border border-border/50 bg-card p-8 text-center"
              >
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-accent-500 text-lg font-bold text-white">
                  {step.number}
                </div>
                <h3 className="mb-2 text-lg font-semibold">{step.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
                {i < steps.length - 1 && (
                  <ChevronRight className="absolute top-1/2 -right-4 hidden h-6 w-6 -translate-y-1/2 text-muted-foreground/30 md:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-accent-600 p-10 text-center sm:p-16">
            {/* Decorative blurs */}
            <div className="pointer-events-none absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />

            <h2 className="relative text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Ready to transform your finance workflow?
            </h2>
            <p className="relative mx-auto mt-4 max-w-xl text-lg text-white/80">
              Join thousands of finance professionals who use FinFlow AI to save
              hours every week.
            </p>
            <div className="relative mt-8">
              <Link href="/dashboard">
                <Button
                  size="lg"
                  className="h-12 gap-2 rounded-xl bg-white px-8 text-base text-brand-700 shadow-lg transition-all hover:bg-white/90"
                >
                  Get Started Now <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-border/50 py-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-accent-500">
              <Brain className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-sm font-semibold">FinFlow AI</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} FinFlow AI. Built with Next.js & AI.
          </p>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              <Github className="h-4 w-4" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
