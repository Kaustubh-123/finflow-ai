// ============================================
// FinFlow AI — API Client
// ============================================

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export class APIError extends Error {
  constructor(
    public status: number,
    public statusText: string,
    message: string
  ) {
    super(message);
    this.name = "APIError";
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorBody = await response.text().catch(() => "Unknown error");
    throw new APIError(response.status, response.statusText, errorBody);
  }
  return response.json();
}

function getHeaders(): HeadersInit {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  const apiKey = typeof window !== "undefined" 
    ? localStorage.getItem("finflow_api_key") 
    : null;
  if (apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }
  return headers;
}

export const api = {
  // ---- Chat ----
  async sendMessage(content: string, sessionId?: string) {
    const res = await fetch(`${API_BASE_URL}/api/v1/chat`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ content, session_id: sessionId }),
    });
    return handleResponse<ChatResponse>(res);
  },

  async getChatSessions() {
    const res = await fetch(`${API_BASE_URL}/api/v1/chat/sessions`, {
      headers: getHeaders(),
    });
    return handleResponse<ChatSession[]>(res);
  },

  async getChatSession(id: string) {
    const res = await fetch(`${API_BASE_URL}/api/v1/chat/sessions/${id}`, {
      headers: getHeaders(),
    });
    return handleResponse<ChatSession>(res);
  },

  async deleteChatSession(id: string) {
    const res = await fetch(`${API_BASE_URL}/api/v1/chat/sessions/${id}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    return handleResponse<{ success: boolean }>(res);
  },

  // ---- SAP Assistant ----
  async querySAP(query: string) {
    const res = await fetch(`${API_BASE_URL}/api/v1/sap/query`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ query }),
    });
    return handleResponse<SAPQueryResponse>(res);
  },

  async getSAPTCodes() {
    const res = await fetch(`${API_BASE_URL}/api/v1/sap/tcodes`, {
      headers: getHeaders(),
    });
    return handleResponse<SAPTCode[]>(res);
  },

  // ---- Invoice ----
  async analyzeInvoice(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    const headers: HeadersInit = {};
    const apiKey = typeof window !== "undefined"
      ? localStorage.getItem("finflow_api_key")
      : null;
    if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;
    
    const res = await fetch(`${API_BASE_URL}/api/v1/invoice/analyze`, {
      method: "POST",
      headers,
      body: formData,
    });
    return handleResponse<InvoiceResponse>(res);
  },

  async getInvoices() {
    const res = await fetch(`${API_BASE_URL}/api/v1/invoices`, {
      headers: getHeaders(),
    });
    return handleResponse<InvoiceResponse[]>(res);
  },

  // ---- Journal Entry ----
  async generateJournal(invoiceId?: string, description?: string) {
    const res = await fetch(`${API_BASE_URL}/api/v1/journal/generate`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ invoice_id: invoiceId, description }),
    });
    return handleResponse<JournalEntryResponse>(res);
  },

  async generateJournalFromText(description: string) {
    const res = await fetch(`${API_BASE_URL}/api/v1/journal/generate-from-text`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ description }),
    });
    return handleResponse<JournalEntryResponse>(res);
  },

  async getJournalEntries() {
    const res = await fetch(`${API_BASE_URL}/api/v1/journals`, {
      headers: getHeaders(),
    });
    return handleResponse<JournalEntryResponse[]>(res);
  },

  // ---- Financial Ratios ----
  async analyzeRatios(data: FinancialDataInput) {
    const res = await fetch(`${API_BASE_URL}/api/v1/ratios/analyze`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<RatioAnalysisResponse>(res);
  },

  // ---- Documents (RAG) ----
  async uploadDocument(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    const headers: HeadersInit = {};
    const apiKey = typeof window !== "undefined"
      ? localStorage.getItem("finflow_api_key")
      : null;
    if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;

    const res = await fetch(`${API_BASE_URL}/api/v1/documents/upload`, {
      method: "POST",
      headers,
      body: formData,
    });
    return handleResponse<DocumentUploadResponse>(res);
  },

  async queryDocuments(query: string, documentId?: string) {
    const res = await fetch(`${API_BASE_URL}/api/v1/documents/query`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ query, document_id: documentId }),
    });
    return handleResponse<DocumentQueryResponse>(res);
  },

  async getDocuments() {
    const res = await fetch(`${API_BASE_URL}/api/v1/documents`, {
      headers: getHeaders(),
    });
    return handleResponse<DocumentUploadResponse[]>(res);
  },

  async deleteDocument(id: string) {
    const res = await fetch(`${API_BASE_URL}/api/v1/documents/${id}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    return handleResponse<{ success: boolean }>(res);
  },

  // ---- Dashboard ----
  async getDashboard() {
    const res = await fetch(`${API_BASE_URL}/api/v1/dashboard`, {
      headers: getHeaders(),
    });
    return handleResponse<DashboardResponse>(res);
  },

  // ---- History ----
  async getHistory(params?: { page?: number; per_page?: number; type?: string; search?: string }) {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.per_page) searchParams.set("per_page", String(params.per_page));
    if (params?.type) searchParams.set("type", params.type);
    if (params?.search) searchParams.set("search", params.search);
    
    const res = await fetch(`${API_BASE_URL}/api/v1/history?${searchParams}`, {
      headers: getHeaders(),
    });
    return handleResponse<HistoryListResponse>(res);
  },

  async deleteHistoryItem(id: string) {
    const res = await fetch(`${API_BASE_URL}/api/v1/history/${id}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    return handleResponse<{ success: boolean }>(res);
  },
};

// ---- Type Definitions ----

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface ChatResponse {
  session_id: string;
  message: ChatMessage;
}

export interface SAPTCode {
  tcode: string;
  description: string;
  module: string;
  navigation: string;
  required_fields: string[];
  steps: string[];
  common_errors: { error: string; solution: string }[];
  best_practices: string[];
}

export interface SAPQueryResponse {
  tcodes: SAPTCode[];
  explanation: string;
}

export interface InvoiceExtraction {
  vendor_name: string;
  invoice_number: string;
  gst_number: string;
  invoice_date: string;
  tax: number;
  subtotal: number;
  grand_total: number;
  confidence: number;
}

export interface InvoiceResponse {
  id: string;
  extraction: InvoiceExtraction;
  file_name: string;
  created_at: string;
}

export interface JournalLine {
  account: string;
  type: "debit" | "credit";
  amount: number;
}

export interface JournalEntryResponse {
  id: string;
  description: string;
  entries: JournalLine[];
  created_at: string;
}

export interface FinancialDataInput {
  revenue: number;
  net_income: number;
  total_assets: number;
  total_liabilities: number;
  current_assets: number;
  current_liabilities: number;
  inventory: number;
  shareholders_equity: number;
  interest_expense: number;
  ebit: number;
}

export interface RatioResult {
  name: string;
  value: number;
  formula: string;
  interpretation: string;
  status: "good" | "warning" | "critical";
}

export interface RatioAnalysisResponse {
  ratios: RatioResult[];
  summary: string;
}

export interface DocumentUploadResponse {
  id: string;
  filename: string;
  chunk_count: number;
  created_at: string;
}

export interface Citation {
  content: string;
  page: number | null;
  score: number;
}

export interface DocumentQueryResponse {
  answer: string;
  citations: Citation[];
}

export interface DashboardStats {
  total_documents: number;
  invoices_processed: number;
  journal_entries: number;
  ai_chats: number;
}

export interface RecentActivity {
  id: string;
  type: string;
  title: string;
  description: string;
  created_at: string;
}

export interface DashboardResponse {
  stats: DashboardStats;
  recent_activity: RecentActivity[];
}

export interface HistoryItem {
  id: string;
  type: string;
  title: string;
  description: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface HistoryListResponse {
  items: HistoryItem[];
  total: number;
  page: number;
  per_page: number;
}
