"use client";

import { useState } from "react";
import { Calculator, ArrowRight, Loader2, FileDown, PlusCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { api, JournalEntryResponse } from "@/lib/api";

export default function JournalGeneratorPage() {
  const [description, setDescription] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<JournalEntryResponse | null>(null);

  const handleGenerate = async () => {
    if (!description.trim()) {
      toast.error("Please enter a transaction description");
      return;
    }
    
    setIsGenerating(true);
    try {
      const response = await api.generateJournalFromText(description);
      setResult(response);
      toast.success("Journal entry generated successfully");
    } catch (error) {
      toast.error("Failed to generate journal entry");
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const calculateTotals = () => {
    if (!result) return { debit: 0, credit: 0 };
    return result.entries.reduce(
      (acc, entry) => {
        if (entry.type === "debit") acc.debit += entry.amount;
        if (entry.type === "credit") acc.credit += entry.amount;
        return acc;
      },
      { debit: 0, credit: 0 }
    );
  };

  const totals = calculateTotals();
  const isBalanced = totals.debit === totals.credit && totals.debit > 0;

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-slate-50 dark:bg-slate-950 p-6">
      <div className="max-w-4xl w-full mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">
            Journal Entry Generator
          </h1>
          <p className="text-muted-foreground mt-2">
            Describe a financial transaction, and AI will generate the correct double-entry accounting journal.
          </p>
        </div>

        <Card className="shadow-sm border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Transaction Description</CardTitle>
            <CardDescription>Explain what happened (e.g., "Purchased laptops for $5000 via bank transfer")</CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="E.g., Received an invoice from AWS for $1,200 plus 18% GST for cloud hosting services..."
              className="min-h-[120px] resize-none text-base p-4"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="mt-4 flex gap-2">
              <Badge variant="outline" className="cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => setDescription("Paid office rent of $2,500 via check")}>Rent Payment</Badge>
              <Badge variant="outline" className="cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => setDescription("Sold goods worth $10,000 to Client X on credit")}>Credit Sales</Badge>
              <Badge variant="outline" className="cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => setDescription("Received $5,000 from Client X against pending invoice")}>Payment Receipt</Badge>
            </div>
          </CardContent>
          <CardFooter className="flex justify-end border-t pt-4">
            <Button 
              className="bg-emerald-600 hover:bg-emerald-700" 
              disabled={isGenerating || !description.trim()}
              onClick={handleGenerate}
            >
              {isGenerating ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating...</>
              ) : (
                <><Calculator className="mr-2 h-4 w-4" /> Generate Journal Entry</>
              )}
            </Button>
          </CardFooter>
        </Card>

        {result && (
          <Card className="shadow-sm border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-in zoom-in-95 duration-300">
            <CardHeader className="border-b bg-slate-50/50 dark:bg-slate-950/50 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Generated Entry</CardTitle>
                  <CardDescription className="mt-1">{result.description}</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Badge variant={isBalanced ? "default" : "destructive"} className={isBalanced ? "bg-emerald-500" : ""}>
                    {isBalanced ? "Balanced" : "Unbalanced"}
                  </Badge>
                  <Button variant="outline" size="sm" className="h-8">
                    <FileDown className="mr-2 h-3.5 w-3.5" /> Export CSV
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-slate-100/50 dark:bg-slate-900/50">
                  <TableRow>
                    <TableHead className="w-[100px] font-semibold">Account</TableHead>
                    <TableHead className="text-right font-semibold">Debit (Dr)</TableHead>
                    <TableHead className="text-right font-semibold">Credit (Cr)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.entries.map((entry, index) => (
                    <TableRow key={index}>
                      <TableCell className={`font-medium ${entry.type === 'credit' ? 'pl-8' : ''}`}>
                        {entry.account} {entry.type === 'debit' ? <span className="text-muted-foreground text-xs ml-1">A/c Dr.</span> : ''}
                      </TableCell>
                      <TableCell className="text-right">
                        {entry.type === 'debit' ? (
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {entry.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right">
                        {entry.type === 'credit' ? (
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {entry.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-slate-50/80 dark:bg-slate-900/80 border-t-2">
                    <TableCell className="font-bold text-right">Total:</TableCell>
                    <TableCell className={`text-right font-bold ${isBalanced ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                      {totals.debit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className={`text-right font-bold ${isBalanced ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                      {totals.credit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
