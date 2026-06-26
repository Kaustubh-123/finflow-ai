# FinFlow AI API Examples

## Chat with AI

```bash
# Start a new chat session
curl -X POST http://localhost:8000/api/v1/chat \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "Explain the difference between IFRS and Ind AS"
  }'

# Continue conversation
curl -X POST http://localhost:8000/api/v1/chat \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "Give me specific examples of key differences",
    "session_id": "SESSION_ID_FROM_PREVIOUS_RESPONSE"
  }'
```

## SAP T-Code Lookup

```bash
# Query SAP assistant
curl -X POST http://localhost:8000/api/v1/sap/query \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "How do I post a vendor invoice in SAP?"
  }'

# List all supported T-Codes
curl -X GET http://localhost:8000/api/v1/sap/tcodes \
  -H "Authorization: Bearer YOUR_API_KEY"
```

## Invoice Analysis

```bash
# Upload and analyze an invoice
curl -X POST http://localhost:8000/api/v1/invoice/analyze \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -F "file=@/path/to/invoice.pdf"
```

## Journal Entry Generation

```bash
# Generate from text description
curl -X POST http://localhost:8000/api/v1/journal/generate-from-text \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "description": "Purchased office supplies worth ₹5,000 plus 18% GST from ABC Suppliers, paid via bank transfer"
  }'
```

## Financial Ratio Analysis

```bash
curl -X POST http://localhost:8000/api/v1/ratios/analyze \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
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
  }'
```

## Document RAG

```bash
# Upload a document
curl -X POST http://localhost:8000/api/v1/documents/upload \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -F "file=@/path/to/financial_report.pdf"

# Query the document
curl -X POST http://localhost:8000/api/v1/documents/query \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What are the payment terms mentioned in the document?",
    "document_id": "DOCUMENT_ID"
  }'
```
