"use client";

import { useState } from "react";
import { UploadCloud, FileText, CheckCircle, AlertCircle, File, Loader2, ArrowRight } from "lucide-react";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, InvoiceResponse } from "@/lib/api";
import { Progress } from "@/components/ui/progress";

export default function InvoiceAnalyzerPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<InvoiceResponse | null>(null);
  const [progress, setProgress] = useState(0);

  const onDrop = (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setResult(null);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png']
    },
    maxFiles: 1
  });

  const handleAnalyze = async () => {
    if (!file) return;
    setIsAnalyzing(true);
    setProgress(20);
    
    // Simulate progress
    const interval = setInterval(() => {
      setProgress(prev => Math.min(prev + 15, 90));
    }, 500);

    try {
      const response = await api.analyzeInvoice(file);
      clearInterval(interval);
      setProgress(100);
      setResult(response);
      toast.success("Invoice analyzed successfully");
    } catch (error) {
      clearInterval(interval);
      setProgress(0);
      toast.error("Failed to analyze invoice");
      console.error(error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-slate-50 dark:bg-slate-950 p-6">
      <div className="max-w-5xl w-full mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-indigo-500 to-violet-500 bg-clip-text text-transparent">
            Invoice Analyzer
          </h1>
          <p className="text-muted-foreground mt-2">
            Upload an invoice (PDF or Image) to extract key financial data automatically using AI vision.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1 shadow-sm border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Upload Document</CardTitle>
              <CardDescription>Drag and drop or click to select</CardDescription>
            </CardHeader>
            <CardContent>
              <div 
                {...getRootProps()} 
                className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 ${
                  isDragActive ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/20" : "border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-600"
                }`}
              >
                <input {...getInputProps()} />
                <UploadCloud className={`h-12 w-12 mb-4 ${isDragActive ? "text-indigo-500" : "text-slate-400"}`} />
                {isDragActive ? (
                  <p className="text-sm font-medium text-indigo-500">Drop the file here ...</p>
                ) : (
                  <>
                    <p className="text-sm font-medium">Drag & drop an invoice here</p>
                    <p className="text-xs text-muted-foreground mt-1">PDF, JPEG, or PNG up to 10MB</p>
                  </>
                )}
              </div>

              {file && (
                <div className="mt-6 flex items-center p-3 rounded-lg border bg-slate-50 dark:bg-slate-900">
                  <FileText className="h-8 w-8 text-indigo-500 mr-3" />
                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-medium truncate">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); setFile(null); setResult(null); }}>
                    <AlertCircle className="h-4 w-4 text-rose-500" />
                  </Button>
                </div>
              )}

              {isAnalyzing && (
                <div className="mt-6 space-y-2">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Analyzing document...</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>
              )}
            </CardContent>
            <CardFooter>
              <Button 
                className="w-full bg-indigo-600 hover:bg-indigo-700" 
                disabled={!file || isAnalyzing}
                onClick={handleAnalyze}
              >
                {isAnalyzing ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Extracting...</>
                ) : (
                  "Analyze Invoice"
                )}
              </Button>
            </CardFooter>
          </Card>

          <Card className="lg:col-span-2 shadow-sm border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Extraction Results</CardTitle>
                  <CardDescription>Data extracted by FinFlow AI</CardDescription>
                </div>
                {result && (
                  <Badge variant={result.extraction.confidence > 0.8 ? "default" : "secondary"} className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border-emerald-500/20">
                    Confidence: {(result.extraction.confidence * 100).toFixed(0)}%
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {!result && !isAnalyzing ? (
                <div className="h-[300px] flex flex-col items-center justify-center text-muted-foreground">
                  <File className="h-16 w-16 text-slate-200 dark:text-slate-800 mb-4" />
                  <p>Upload and analyze an invoice to see results here</p>
                </div>
              ) : result ? (
                <div className="space-y-6 animate-in fade-in duration-500">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 rounded-xl border bg-slate-50 dark:bg-slate-900">
                      <p className="text-xs text-muted-foreground mb-1">Invoice Number</p>
                      <p className="text-sm font-semibold truncate">{result.extraction.invoice_number || "—"}</p>
                    </div>
                    <div className="p-4 rounded-xl border bg-slate-50 dark:bg-slate-900">
                      <p className="text-xs text-muted-foreground mb-1">Date</p>
                      <p className="text-sm font-semibold truncate">{result.extraction.invoice_date || "—"}</p>
                    </div>
                    <div className="p-4 rounded-xl border bg-slate-50 dark:bg-slate-900 col-span-2 md:col-span-2">
                      <p className="text-xs text-muted-foreground mb-1">Vendor Name</p>
                      <p className="text-sm font-semibold truncate">{result.extraction.vendor_name || "—"}</p>
                    </div>
                  </div>
                  
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Field</TableHead>
                        <TableHead className="text-right">Extracted Value</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell className="font-medium text-slate-500">GST Number</TableCell>
                        <TableCell className="text-right font-mono">{result.extraction.gst_number || "—"}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium text-slate-500">Subtotal</TableCell>
                        <TableCell className="text-right font-semibold">₹{result.extraction.subtotal?.toLocaleString() || "0.00"}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium text-slate-500">Tax Amount</TableCell>
                        <TableCell className="text-right font-semibold text-rose-500">₹{result.extraction.tax?.toLocaleString() || "0.00"}</TableCell>
                      </TableRow>
                      <TableRow className="bg-slate-50 dark:bg-slate-900/50">
                        <TableCell className="font-bold">Grand Total</TableCell>
                        <TableCell className="text-right font-bold text-lg text-indigo-600 dark:text-indigo-400">
                          ₹{result.extraction.grand_total?.toLocaleString() || "0.00"}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="h-[300px] flex flex-col items-center justify-center space-y-4">
                  <div className="grid grid-cols-2 gap-4 w-full opacity-50">
                    <div className="h-16 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
                    <div className="h-16 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
                    <div className="h-16 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse col-span-2" />
                  </div>
                  <div className="h-32 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse w-full opacity-50 mt-4" />
                </div>
              )}
            </CardContent>
            {result && (
              <CardFooter className="flex justify-end border-t pt-4">
                <Button variant="outline" className="mr-2 text-indigo-600 hover:text-indigo-700">
                  Generate Journal Entry <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </CardFooter>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
