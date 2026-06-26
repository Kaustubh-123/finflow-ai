"use client";

import { useState } from "react";
import { Search, Filter, Trash2, Clock, MessageSquare, FileText, FileSpreadsheet, Bot, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, HistoryItem } from "@/lib/api";

const DEMO_HISTORY: HistoryItem[] = [
  {
    id: "1",
    type: "chat",
    title: "Chat: Explain Ind AS 115",
    description: "Discussion about revenue recognition criteria and performance obligations under Ind AS 115...",
    metadata: { session_id: "xyz" },
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    id: "2",
    type: "invoice",
    title: "Invoice Extracted: INV-2025-001",
    description: "Extracted data for ABC Corp: Grand Total ₹11,800.00, Tax ₹1,800.00",
    metadata: {},
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
  },
  {
    id: "3",
    type: "sap",
    title: "SAP Query: Post vendor invoice",
    description: "Recommended T-Code FB60 (Enter Incoming Invoices) with step-by-step navigation.",
    metadata: {},
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
  {
    id: "4",
    type: "journal",
    title: "Journal Entry Generated",
    description: "Purchase of office supplies (Total: ₹5,900.00)",
    metadata: {},
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  }
];

export default function HistoryPage() {
  const [items, setItems] = useState<HistoryItem[]>(DEMO_HISTORY); // Fallback to demo data
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const getIcon = (type: string) => {
    switch(type) {
      case 'chat': return <MessageSquare className="h-4 w-4 text-indigo-500" />;
      case 'invoice': return <FileText className="h-4 w-4 text-emerald-500" />;
      case 'sap': return <Bot className="h-4 w-4 text-amber-500" />;
      case 'journal': return <FileSpreadsheet className="h-4 w-4 text-rose-500" />;
      case 'document': return <FileText className="h-4 w-4 text-blue-500" />;
      default: return <Clock className="h-4 w-4 text-slate-500" />;
    }
  };

  const getBadgeColor = (type: string) => {
    switch(type) {
      case 'chat': return "bg-indigo-100 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-400";
      case 'invoice': return "bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400";
      case 'sap': return "bg-amber-100 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400";
      case 'journal': return "bg-rose-100 text-rose-700 hover:bg-rose-100 dark:bg-rose-900/30 dark:text-rose-400";
      default: return "bg-slate-100 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-400";
    }
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setItems(items.filter(i => i.id !== id));
    toast.success("Item deleted from history");
  };

  const filteredItems = items.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(search.toLowerCase()) || 
                          item.description.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'all' || item.type === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-slate-50 dark:bg-slate-950 p-6">
      <div className="max-w-5xl w-full mx-auto space-y-6">
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Activity History</h1>
            <p className="text-muted-foreground mt-1">View and manage all your past AI interactions.</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-between bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800">
          <Tabs defaultValue="all" className="w-full sm:w-auto" onValueChange={setFilter}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="chat">Chat</TabsTrigger>
              <TabsTrigger value="sap">SAP</TabsTrigger>
              <TabsTrigger value="invoice">Invoices</TabsTrigger>
              <TabsTrigger value="journal">Journals</TabsTrigger>
            </TabsList>
          </Tabs>
          
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              type="search" 
              placeholder="Search history..." 
              className="pl-9 bg-slate-50 dark:bg-slate-950"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <CardContent className="p-0">
          <div className="space-y-4">
            {filteredItems.length === 0 ? (
              <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                <Clock className="h-12 w-12 mx-auto text-slate-300 dark:text-slate-700 mb-3" />
                <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100">No activity found</h3>
                <p className="text-slate-500 dark:text-slate-400 mt-1">Try adjusting your search or filters.</p>
              </div>
            ) : (
              filteredItems.map((item, index) => (
                <div 
                  key={item.id} 
                  className="group flex flex-col sm:flex-row gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-all cursor-pointer animate-in fade-in slide-in-from-bottom-2"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="h-12 w-12 rounded-full bg-slate-50 dark:bg-slate-950 border flex items-center justify-center shrink-0">
                    {getIcon(item.type)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="secondary" className={`capitalize text-xs font-medium ${getBadgeColor(item.type)}`}>
                        {item.type}
                      </Badge>
                      <span className="text-xs text-muted-foreground flex items-center">
                        <Clock className="mr-1 h-3 w-3" />
                        {new Date(item.created_at).toLocaleString()}
                      </span>
                    </div>
                    <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">{item.title}</h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{item.description}</p>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" onClick={(e) => handleDelete(item.id, e)}>
                      <Trash2 className="h-4 w-4 text-rose-500" />
                    </Button>
                    <Button variant="outline" size="sm" className="hidden sm:flex">
                      View <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>

      </div>
    </div>
  );
}
