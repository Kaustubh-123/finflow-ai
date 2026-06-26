# FinFlow AI — API Reference

## Base URL

```
http://localhost:8000/api/v1
```

## Authentication

All API endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer YOUR_API_KEY
```

## Endpoints

### Health Check

```http
GET /health
```

Returns the API health status. No authentication required.

**Response:**
```json
{
  "status": "healthy",
  "version": "1.0.0"
}
```

---

### Chat

#### Send Message

```http
POST /api/v1/chat
Content-Type: application/json

{
  "content": "Explain the concept of GST Input Tax Credit",
  "session_id": "optional-session-id"
}
```

**Response:**
```json
{
  "session_id": "uuid",
  "message": {
    "id": "uuid",
    "role": "assistant",
    "content": "GST Input Tax Credit (ITC) is...",
    "created_at": "2025-06-26T12:00:00Z"
  }
}
```

#### List Chat Sessions

```http
GET /api/v1/chat/sessions
```

#### Get Chat Session

```http
GET /api/v1/chat/sessions/{session_id}
```

#### Delete Chat Session

```http
DELETE /api/v1/chat/sessions/{session_id}
```

---

### SAP Assistant

#### Query SAP

```http
POST /api/v1/sap/query
Content-Type: application/json

{
  "query": "How do I post a vendor invoice?"
}
```

**Response:**
```json
{
  "tcodes": [
    {
      "tcode": "FB60",
      "description": "Enter Incoming Invoices",
      "module": "FI-AP",
      "navigation": "SAP Menu → Accounting → Financial Accounting → Accounts Payable → Document Entry → FB60 - Enter Invoice",
      "required_fields": ["Company Code", "Vendor", "Invoice Date", "Amount", "Tax Code"],
      "steps": ["Step 1: ...", "Step 2: ..."],
      "common_errors": [{"error": "...", "solution": "..."}],
      "best_practices": ["Always verify vendor master data before posting"]
    }
  ],
  "explanation": "To post a vendor invoice in SAP..."
}
```

#### List T-Codes

```http
GET /api/v1/sap/tcodes
```

---

### Invoice Analyzer

#### Analyze Invoice

```http
POST /api/v1/invoice/analyze
Content-Type: multipart/form-data

file: <PDF/PNG/JPEG file>
```

**Response:**
```json
{
  "id": "uuid",
  "extraction": {
    "vendor_name": "ABC Corp",
    "invoice_number": "INV-2025-001",
    "gst_number": "29AABCU9603R1ZX",
    "invoice_date": "2025-06-15",
    "tax": 1800.00,
    "subtotal": 10000.00,
    "grand_total": 11800.00,
    "confidence": 0.95
  },
  "file_name": "invoice.pdf",
  "created_at": "2025-06-26T12:00:00Z"
}
```

#### List Invoices

```http
GET /api/v1/invoices
```

---

### Journal Entry Generator

#### Generate from Invoice

```http
POST /api/v1/journal/generate
Content-Type: application/json

{
  "invoice_id": "uuid",
  "description": "Purchase of raw materials"
}
```

#### Generate from Text

```http
POST /api/v1/journal/generate-from-text
Content-Type: application/json

{
  "description": "Purchased office supplies worth ₹5,000 plus 18% GST from ABC Suppliers"
}
```

**Response:**
```json
{
  "id": "uuid",
  "description": "Purchase of office supplies",
  "entries": [
    {"account": "Office Supplies A/c", "type": "debit", "amount": 5000.00},
    {"account": "Input CGST A/c", "type": "debit", "amount": 450.00},
    {"account": "Input SGST A/c", "type": "debit", "amount": 450.00},
    {"account": "ABC Suppliers A/c", "type": "credit", "amount": 5900.00}
  ],
  "created_at": "2025-06-26T12:00:00Z"
}
```

---

### Financial Ratio Analyzer

#### Analyze Ratios

```http
POST /api/v1/ratios/analyze
Content-Type: application/json

{
  "revenue": 5000000,
  "net_income": 750000,
  "total_assets": 10000000,
  "total_liabilities": 4000000,
  "current_assets": 3000000,
  "current_liabilities": 1500000,
  "inventory": 800000,
  "shareholders_equity": 6000000,
  "interest_expense": 200000,
  "ebit": 1000000
}
```

---

### Document Chat (RAG)

#### Upload Document

```http
POST /api/v1/documents/upload
Content-Type: multipart/form-data

file: <PDF file>
```

#### Query Documents

```http
POST /api/v1/documents/query
Content-Type: application/json

{
  "query": "What is the payment term?",
  "document_id": "optional-uuid"
}
```

#### List Documents

```http
GET /api/v1/documents
```

#### Delete Document

```http
DELETE /api/v1/documents/{document_id}
```

---

### Dashboard

```http
GET /api/v1/dashboard
```

---

### History

#### List History

```http
GET /api/v1/history?page=1&per_page=20&type=chat&search=GST
```

#### Delete History Item

```http
DELETE /api/v1/history/{history_id}
```

---

## Error Responses

All errors follow this format:

```json
{
  "detail": "Error message describing what went wrong"
}
```

| Status Code | Description |
|-------------|-------------|
| 400 | Bad Request — Invalid input |
| 401 | Unauthorized — Invalid or missing API key |
| 404 | Not Found — Resource doesn't exist |
| 429 | Too Many Requests — Rate limit exceeded |
| 500 | Internal Server Error |

## Rate Limiting

Default: **100 requests per 60 seconds** per API key.

Rate limit headers are included in responses:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1719403200
```
