"use client";

import { useState } from "react";
import { Calculator, BarChart3, Loader2, ArrowRight, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { api, FinancialDataInput, RatioAnalysisResponse, RatioResult } from "@/lib/api";

export default function RatiosPage() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<RatioAnalysisResponse | null>(null);
  const [formData, setFormData] = useState<FinancialDataInput>({
    revenue: 5000000,
    net_income: 750000,
    total_assets: 10000000,
    total_liabilities: 4000000,
    current_assets: 3000000,
    current_liabilities: 1500000,
    inventory: 800000,
    shareholders_equity: 6000000,
    interest_expense: 200000,
    ebit: 1000000
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: Number(value) || 0 }));
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const response = await api.analyzeRatios(formData);
      setResult(response);
      toast.success("Ratios calculated successfully");
    } catch (error) {
      toast.error("Failed to analyze ratios");
      console.error(error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "good": return <TrendingUp className="h-5 w-5 text-emerald-500" />;
      case "critical": return <TrendingDown className="h-5 w-5 text-rose-500" />;
      default: return <Minus className="h-5 w-5 text-amber-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "good": return "border-emerald-200 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-950/20";
      case "critical": return "border-rose-200 bg-rose-50 dark:border-rose-900/50 dark:bg-rose-950/20";
      default: return "border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/20";
    }
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-slate-50 dark:bg-slate-950 p-6">
      <div className="max-w-6xl w-full mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-500 to-cyan-500 bg-clip-text text-transparent">
            Financial Ratio Analyzer
          </h1>
          <p className="text-muted-foreground mt-2">
            Input financial data to instantly calculate key performance indicators and receive AI-generated interpretations.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column - Input Form */}
          <Card className="lg:col-span-4 shadow-sm border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm h-fit">
            <CardHeader>
              <CardTitle>Financial Inputs</CardTitle>
              <CardDescription>Enter values from the Income Statement and Balance Sheet.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              
              <div className="space-y-4">
                <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center">
                  <span className="w-2 h-2 rounded-full bg-blue-500 mr-2"></span> Income Statement
                </h3>
                <div className="grid gap-3">
                  <div className="grid gap-1">
                    <Label className="text-xs text-muted-foreground">Revenue</Label>
                    <Input name="revenue" type="number" value={formData.revenue} onChange={handleInputChange} />
                  </div>
                  <div className="grid gap-1">
                    <Label className="text-xs text-muted-foreground">Net Income</Label>
                    <Input name="net_income" type="number" value={formData.net_income} onChange={handleInputChange} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="grid gap-1">
                      <Label className="text-xs text-muted-foreground">EBIT</Label>
                      <Input name="ebit" type="number" value={formData.ebit} onChange={handleInputChange} />
                    </div>
                    <div className="grid gap-1">
                      <Label className="text-xs text-muted-foreground">Interest Exp.</Label>
                      <Input name="interest_expense" type="number" value={formData.interest_expense} onChange={handleInputChange} />
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center">
                  <span className="w-2 h-2 rounded-full bg-cyan-500 mr-2"></span> Balance Sheet
                </h3>
                <div className="grid gap-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="grid gap-1">
                      <Label className="text-xs text-muted-foreground">Total Assets</Label>
                      <Input name="total_assets" type="number" value={formData.total_assets} onChange={handleInputChange} />
                    </div>
                    <div className="grid gap-1">
                      <Label className="text-xs text-muted-foreground">Total Liab.</Label>
                      <Input name="total_liabilities" type="number" value={formData.total_liabilities} onChange={handleInputChange} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="grid gap-1">
                      <Label className="text-xs text-muted-foreground">Current Assets</Label>
                      <Input name="current_assets" type="number" value={formData.current_assets} onChange={handleInputChange} />
                    </div>
                    <div className="grid gap-1">
                      <Label className="text-xs text-muted-foreground">Current Liab.</Label>
                      <Input name="current_liabilities" type="number" value={formData.current_liabilities} onChange={handleInputChange} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="grid gap-1">
                      <Label className="text-xs text-muted-foreground">Inventory</Label>
                      <Input name="inventory" type="number" value={formData.inventory} onChange={handleInputChange} />
                    </div>
                    <div className="grid gap-1">
                      <Label className="text-xs text-muted-foreground">Shareholder Eq.</Label>
                      <Input name="shareholders_equity" type="number" value={formData.shareholders_equity} onChange={handleInputChange} />
                    </div>
                  </div>
                </div>
              </div>

            </CardContent>
            <CardFooter>
              <Button 
                className="w-full bg-blue-600 hover:bg-blue-700" 
                onClick={handleAnalyze}
                disabled={isAnalyzing}
              >
                {isAnalyzing ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...</>
                ) : (
                  <><Calculator className="mr-2 h-4 w-4" /> Calculate Ratios</>
                )}
              </Button>
            </CardFooter>
          </Card>

          {/* Right Column - Results */}
          <div className="lg:col-span-8 space-y-6">
            {!result && !isAnalyzing ? (
              <Card className="h-full min-h-[400px] border-dashed flex flex-col items-center justify-center text-muted-foreground bg-transparent">
                <BarChart3 className="h-16 w-16 text-slate-300 dark:text-slate-700 mb-4" />
                <p>Fill out the financial data and click Calculate</p>
              </Card>
            ) : isAnalyzing ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Card key={i} className="animate-pulse shadow-none border-slate-200 dark:border-slate-800 opacity-60">
                    <CardHeader className="pb-2">
                      <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2 mb-2"></div>
                      <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-1/3"></div>
                    </CardHeader>
                    <CardContent>
                      <div className="h-16 bg-slate-200 dark:bg-slate-800 rounded w-full"></div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : result ? (
              <div className="space-y-6 animate-in fade-in duration-500">
                {/* AI Summary */}
                <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/20">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center">
                      <Bot className="mr-2 h-5 w-5 text-blue-500" /> Executive Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed">{result.summary}</p>
                  </CardContent>
                </Card>

                {/* Ratio Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.ratios.map((ratio: RatioResult, idx: number) => (
                    <Card key={idx} className={`shadow-sm border transition-all hover:shadow-md ${getStatusColor(ratio.status)}`}>
                      <CardHeader className="pb-2 flex flex-row items-start justify-between">
                        <div>
                          <CardDescription className="text-xs font-medium uppercase tracking-wider mb-1">
                            {ratio.name}
                          </CardDescription>
                          <div className="flex items-baseline gap-2">
                            <CardTitle className="text-2xl font-bold">
                              {ratio.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                            </CardTitle>
                          </div>
                        </div>
                        <div className="p-2 bg-white/50 dark:bg-slate-900/50 rounded-full shadow-sm">
                          {getStatusIcon(ratio.status)}
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="text-[10px] font-mono text-muted-foreground mb-3 opacity-70 bg-black/5 dark:bg-white/5 p-1.5 rounded inline-block">
                          {ratio.formula}
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300">
                          {ratio.interpretation}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
