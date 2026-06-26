"use client";

import { useState } from "react";
import { FileDown, UploadCloud, FileText, Bot, FileQuestion, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { api, DocumentUploadResponse } from "@/lib/api";

interface Message {
  role: "user" | "assistant";
  content: string;
  citations?: { content: string; score: number }[];
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentUploadResponse[]>([]);
  const [activeDoc, setActiveDoc] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  const onDrop = async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    const file = acceptedFiles[0];
    
    setIsUploading(true);
    try {
      const response = await api.uploadDocument(file);
      setDocuments(prev => [response, ...prev]);
      setActiveDoc(response.id);
      toast.success("Document indexed successfully");
      
      setMessages([{
        role: "assistant",
        content: `I've successfully read "${file.name}". What would you like to know about this document?`
      }]);
    } catch (error) {
      toast.error("Failed to upload document");
      console.error(error);
    } finally {
      setIsUploading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1
  });

  const handleSend = async () => {
    if (!input.trim() || !activeDoc) return;
    
    const userMsg = input;
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMsg }]);
    setIsTyping(true);

    try {
      const response = await api.queryDocuments(userMsg, activeDoc);
      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: response.answer,
        citations: response.citations 
      }]);
    } catch (error) {
      toast.error("Failed to query document");
      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: "Sorry, I encountered an error while analyzing the document." 
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex h-full overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Left Sidebar - Documents List */}
      <div className="w-80 border-r bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm flex flex-col hidden md:flex">
        <div className="p-4 border-b">
          <h2 className="font-semibold text-lg flex items-center">
            <FileText className="mr-2 h-5 w-5 text-amber-500" /> Documents
          </h2>
          <p className="text-xs text-muted-foreground mt-1">Upload PDFs to chat with them</p>
        </div>
        
        <div className="p-4 border-b">
          <div 
            {...getRootProps()} 
            className={`border-2 border-dashed rounded-lg p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 ${
              isDragActive ? "border-amber-500 bg-amber-50 dark:bg-amber-950/20" : "border-slate-300 dark:border-slate-700 hover:border-amber-400"
            }`}
          >
            <input {...getInputProps()} />
            {isUploading ? (
              <Bot className="h-6 w-6 mb-2 text-amber-500 animate-bounce" />
            ) : (
              <UploadCloud className="h-6 w-6 mb-2 text-slate-400" />
            )}
            <p className="text-xs font-medium">{isUploading ? "Indexing PDF..." : "Drop PDF to analyze"}</p>
          </div>
        </div>

        <ScrollArea className="flex-1 p-3">
          {documents.length === 0 ? (
            <div className="text-center p-4 text-sm text-muted-foreground flex flex-col items-center mt-10">
              <FileQuestion className="h-10 w-10 text-slate-300 dark:text-slate-700 mb-2" />
              <p>No documents uploaded yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {documents.map(doc => (
                <div 
                  key={doc.id}
                  onClick={() => setActiveDoc(doc.id)}
                  className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                    activeDoc === doc.id 
                      ? "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50 shadow-sm" 
                      : "bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  <p className="text-sm font-medium truncate" title={doc.filename}>{doc.filename}</p>
                  <div className="flex justify-between items-center mt-2">
                    <p className="text-[10px] text-muted-foreground">{doc.chunk_count} chunks indexed</p>
                    <Badge variant="outline" className="text-[10px] h-4">PDF</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Right Content - Chat Interface */}
      <div className="flex-1 flex flex-col relative">
        {activeDoc ? (
          <>
            <div className="p-4 border-b bg-white/80 dark:bg-slate-900/80 backdrop-blur-md flex items-center justify-between sticky top-0 z-10">
              <div>
                <h3 className="font-medium text-sm">Document QA Session</h3>
                <p className="text-xs text-muted-foreground">Ask questions based entirely on the uploaded document.</p>
              </div>
            </div>

            <ScrollArea className="flex-1 p-6">
              <div className="space-y-6 max-w-3xl mx-auto pb-4">
                {messages.map((msg, idx) => (
                  <div key={idx} className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {msg.role === 'assistant' && (
                      <Avatar className="h-8 w-8 mt-1 border-2 border-amber-100 dark:border-amber-900">
                        <AvatarFallback className="bg-amber-100 text-amber-700"><Bot className="h-4 w-4" /></AvatarFallback>
                      </Avatar>
                    )}
                    <div className={`flex flex-col gap-2 max-w-[85%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                      <div className={`p-3.5 rounded-2xl text-sm shadow-sm ${
                        msg.role === 'user' 
                          ? 'bg-amber-500 text-white rounded-tr-sm' 
                          : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-tl-sm'
                      }`}>
                        {msg.content}
                      </div>
                      
                      {/* Citations */}
                      {msg.citations && msg.citations.length > 0 && (
                        <div className="mt-2 space-y-2 w-full">
                          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Sources from document:</p>
                          {msg.citations.map((cit, i) => (
                            <div key={i} className="p-2.5 rounded-lg border bg-amber-50/50 dark:bg-amber-950/20 text-xs text-slate-600 dark:text-slate-400 border-amber-100 dark:border-amber-900/50">
                              <span className="font-mono text-[10px] text-amber-600 mr-2">[{i+1}]</span>
                              {cit.content.length > 150 ? cit.content.substring(0, 150) + '...' : cit.content}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                
                {isTyping && (
                  <div className="flex gap-4 justify-start animate-in fade-in">
                    <Avatar className="h-8 w-8 mt-1 border-2 border-amber-100">
                      <AvatarFallback className="bg-amber-100 text-amber-700"><Bot className="h-4 w-4" /></AvatarFallback>
                    </Avatar>
                    <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border rounded-tl-sm shadow-sm flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            <div className="p-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-t">
              <div className="max-w-3xl mx-auto relative flex items-center">
                <Input 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                  placeholder="Ask a question about the document..."
                  className="pr-12 py-6 rounded-xl border-slate-300 dark:border-slate-700 focus-visible:ring-amber-500 shadow-sm"
                  disabled={isTyping}
                />
                <Button 
                  size="icon"
                  className="absolute right-1.5 h-9 w-9 rounded-lg bg-amber-500 hover:bg-amber-600"
                  onClick={handleSend}
                  disabled={!input.trim() || isTyping}
                >
                  <MessageSquare className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 animate-in fade-in duration-700">
            <div className="h-24 w-24 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mb-6">
              <FileText className="h-10 w-10 text-amber-600 dark:text-amber-500" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight mb-2">Document Intelligence</h2>
            <p className="text-muted-foreground max-w-md">
              Upload PDF reports, financial statements, or policies in the left sidebar to start a secure RAG-powered Q&A session.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
