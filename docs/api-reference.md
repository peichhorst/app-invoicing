> Current support scope: No supported external support-ticketing integration or ticketing API is available. Internal application routes do not imply supported public OAuth, machine tokens, SDKs, or ticket creation/status sync. Ask which ticketing system and workflow is required before proposing integration work.

# API Reference

## Current implementation

The current product and invoice API is the same API used by the signed-in web application. Its base URL is **https://www.clientwave.app/api**. Authentication uses the existing HTTP-only session cookie. `getCurrentUser()` does not accept an `Authorization: Bearer` API key. There is currently no Settings > API Access token-generation screen. The older reference below describes planned/unverified capabilities and must not be used as a working integration contract.

For code running on the signed-in application's origin, use `fetch('/api/...', { credentials: 'include' })`. External server scripts and automations need a separately implemented API-key or other machine-authentication flow; do not treat browser-session cookies as durable API keys.

Responses are direct JSON objects/arrays or `{ "error": "..." }`; there is no universal success/data/timestamp envelope. No general per-tier rate-limit contract has been verified for these endpoints.

## Verified product endpoints

Product management requires Owner, Admin, or Superadmin access.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /api/admin/products | List catalog products; optional status, type, q, tag filters |
| POST | /api/admin/products | Create a product |
| GET | /api/admin/products/{id} | Read a product |
| PATCH | /api/admin/products/{id} | Edit a product using its stable ID |
| DELETE | /api/admin/products/{id} | Archive a product |
| GET | /api/invoice-products | List active USD catalog options for authenticated invoice editors |

Product API `unitAmount` uses integer cents: 2495 means $24.95. The web form displays decimal dollars and converts on save. Subscription product intervals use DAY, WEEK, MONTH, YEAR with a positive intervalCount. One-time products use ONE_TIME with null interval/intervalCount. A slug is generated automatically when omitted.

### Usage example: create a one-time product from signed-in app code

This request creates a catalog record. Run only when intending to create the example product, from code on the signed-in application's origin.

```javascript
const response = await fetch('/api/admin/products', {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'Setup service',
    type: 'ONE_TIME',
    status: 'ACTIVE',
    unitAmount: 2495,
    currency: 'usd',
    interval: null,
    intervalCount: null
  })
});
const result = await response.json();
if (!response.ok) throw new Error(JSON.stringify(result.error));
console.log(result.id);
```

For a monthly subscription product, use type SUBSCRIPTION, interval MONTH, and intervalCount 1.

## Verified invoice save endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| POST | /api/invoices | Create an invoice; the current route also sends its invoice email |
| PUT | /api/invoices/{id} | Edit the existing invoice; sendEmail true requests email sending |

Invoice creation requires clientId, issueDate, and items. Each item uses description/name, quantity, unitPrice, optional productId and taxRate. **Invoice unitPrice uses decimal dollars**, unlike product unitAmount. Use the actual visible client/product IDs from the workspace. Product IDs link the saved line but do not automatically fill its price on the API; callers provide the invoice price snapshot.

Set recurring true with recurringInterval (day/week/month/quarter/year), nextOccurrence (ISO timestamp), and applicable recurringDayOfMonth or recurringDayOfWeek to create a recurring series. Recurring creation requires Pro or an active Pro Trial. One-time invoices accept one-time products; recurring invoices accept subscription products matching the shared supported cadence. Existing unchanged legacy product links are preserved during edits. Set applyToRecurring true on edits only when intentionally updating future series settings. A changed series cadence schedules its next invoice from today; unrelated edits keep its existing schedule.

Use stripeFeeResponsibility business_absorbs or client_pays for an override, or default to snapshot the current workspace setting. An absent fee choice during an edit preserves the saved invoice choice.

The current POST invoice API is not a save-without-sending endpoint: sending false does not provide a draft-only contract. The web UI's Save Without Sending uses a server action. External API access with scoped tokens and an explicit no-email create contract remains future work.

## Legacy planning reference (not verified against the running app)

The following older material is retained as planning history. Its URL, bearer-token assumptions, schemas, SDKs, pagination, permissions, and rate limits are not a supported integration contract. Prefer the verified sections above.

## Opportunities API

### Get All Opportunities
```
GET /opportunities
```

**Parameters:**
- `status` (optional): Filter by status (new, qualified, proposed, won, lost)
- `assigned_to` (optional): Filter by assigned user ID
- `created_after` (optional): ISO 8601 date
- `limit` (optional): Number of results (default: 50, max: 100)
- `offset` (optional): Pagination offset

**Example Request:**
```bash
curl -X GET \
  "https://api.clientwave.app/v1/opportunities?status=qualified&limit=10" \
  -H "Authorization: Bearer YOUR_API_TOKEN"
```

**Example Response:**
```json
{
  "success": true,
  "data": {
    "opportunities": [
      {
        "id": "opp_12345",
        "title": "New Roof Installation",
        "client_id": "cli_67890",
        "status": "qualified",
        "estimated_value": 15000,
        "probability": 0.7,
        "created_at": "2023-10-01T10:00:00Z",
        "updated_at": "2023-10-01T12:00:00Z"
      }
    ],
    "pagination": {
      "current_page": 1,
      "total_pages": 5,
      "total_count": 45
    }
  }
}
```

### Create Opportunity
```
POST /opportunities
```

**Request Body:**
```json
{
  "title": "New Roof Installation",
  "client_id": "cli_67890",
  "description": "Complete roof replacement for residential property",
  "estimated_value": 15000,
  "estimated_close_date": "2023-11-15",
  "probability": 0.7,
  "tags": ["construction", "residential"],
  "custom_fields": {
    "property_type": "single_family",
    "square_footage": 2500
  }
}
```

### Get Opportunity Details
```
GET /opportunities/{id}
```

### Update Opportunity
```
PUT /opportunities/{id}
```

### Delete Opportunity
```
DELETE /opportunities/{id}
```

## Clients API

### Get All Clients
```
GET /clients
```

**Parameters:**
- `tag` (optional): Filter by tag
- `industry` (optional): Filter by industry
- `created_after` (optional): ISO 8601 date
- `limit` (optional): Number of results (default: 50, max: 100)
- `offset` (optional): Pagination offset

**Example Request:**
```bash
curl -X GET \
  "https://api.clientwave.app/v1/clients?industry=construction&limit=5" \
  -H "Authorization: Bearer YOUR_API_TOKEN"
```

### Create Client
```
POST /clients
```

**Request Body:**
```json
{
  "name": "Smith Construction",
  "email": "contact@smithconstruction.com",
  "phone": "+15551234567",
  "address": {
    "street": "123 Main St",
    "city": "San Diego",
    "state": "CA",
    "zip": "92101",
    "country": "US"
  },
  "industry": "construction",
  "website": "https://smithconstruction.com",
  "tags": ["commercial", "high-value"],
  "custom_fields": {
    "license_number": "ABC123456",
    "insurance_valid_until": "2024-12-31"
  }
}
```

## Proposals API

### Get All Proposals
```
GET /proposals
```

**Parameters:**
- `status` (optional): draft, sent, accepted, declined, expired
- `client_id` (optional): Filter by client
- `opportunity_id` (optional): Filter by opportunity
- `created_after` (optional): ISO 8601 date
- `limit` (optional): Number of results (default: 50, max: 100)

### Create Proposal
```
POST /proposals
```

**Request Body:**
```json
{
  "title": "Roof Replacement Project",
  "client_id": "cli_67890",
  "opportunity_id": "opp_12345",
  "description": "Complete roof replacement with premium materials",
  "valid_until": "2023-11-01",
  "terms": "Payment due within 30 days of completion",
  "line_items": [
    {
      "description": "Roof tear-off",
      "quantity": 1,
      "unit_price": 1500,
      "tax_rate": 0.08
    },
    {
      "description": "Shingle installation",
      "quantity": 2500,
      "unit_price": 3.50,
      "tax_rate": 0.08
    }
  ],
  "discount_percentage": 5.0,
  "custom_fields": {
    "project_manager": "John Doe",
    "estimated_hours": 40
  }
}
```

### Send Proposal
```
POST /proposals/{id}/send
```

### Accept Proposal
```
POST /proposals/{id}/accept
```

## Invoices API

### Get All Invoices
```
GET /invoices
```

**Parameters:**
- `status` (optional): draft, sent, paid, partially_paid, overdue, void
- `client_id` (optional): Filter by client
- `created_after` (optional): ISO 8601 date
- `due_after` (optional): Filter by due date
- `limit` (optional): Number of results (default: 50, max: 100)

### Create Invoice
```
POST /invoices
```

**Request Body:**
```json
{
  "client_id": "cli_67890",
  "due_date": "2023-11-01",
  "po_number": "PO-2023-001",
  "notes": "Thank you for your business!",
  "payment_terms": "Net 30 days",
  "line_items": [
    {
      "description": "Roof installation labor",
      "quantity": 40,
      "unit_price": 50,
      "tax_rate": 0.08
    },
    {
      "description": "Materials",
      "quantity": 1,
      "unit_price": 5000,
      "tax_rate": 0.08
    }
  ],
  "discount_amount": 100,
  "custom_fields": {
    "project_reference": "ROOF-2023-001",
    "billing_contact": "Jane Smith"
  }
}
```

### Send Invoice
```
POST /invoices/{id}/send
```

### Record Payment
```
POST /invoices/{id}/payments
```

**Request Body:**
```json
{
  "amount": 5000,
  "payment_method": "credit_card",
  "transaction_id": "txn_12345",
  "notes": "Partial payment for roof installation"
}
```

## Contracts API

### Get All Contracts
```
GET /contracts
```

**Parameters:**
- `status` (optional): draft, pending_signature, executed, terminated, expired
- `client_id` (optional): Filter by client
- `created_after` (optional): ISO 8601 date
- `limit` (optional): Number of results (default: 50, max: 100)

### Create Contract
```
POST /contracts
```

**Request Body:**
```json
{
  "title": "Roof Installation Contract",
  "client_id": "cli_67890",
  "proposal_id": "prop_12345",
  "start_date": "2023-11-01",
  "end_date": "2023-11-15",
  "contract_value": 7000,
  "payment_schedule": [
    {
      "amount": 2100,
      "due_date": "2023-11-01",
      "description": "50% deposit"
    },
    {
      "amount": 2100,
      "due_date": "2023-11-08",
      "description": "Progress payment"
    },
    {
      "amount": 2800,
      "due_date": "2023-11-15",
      "description": "Final payment"
    }
  ],
  "terms": "Standard construction terms apply",
  "custom_fields": {
    "project_manager": "John Doe",
    "insurance_certificate_required": true
  }
}
```

### Send for Signature
```
POST /contracts/{id}/send-signature
```

## Webhooks API

### Create Webhook Subscription
```
POST /webhooks
```

**Request Body:**
```json
{
  "url": "https://yourapp.com/webhooks/clientwave",
  "events": ["opportunity.created", "invoice.paid", "proposal.accepted"],
  "secret": "your_webhook_secret"
}
```

### Webhook Events
The following events are available for subscription:

- `opportunity.created` - New opportunity created
- `opportunity.updated` - Opportunity status changed
- `opportunity.closed_won` - Opportunity converted to client
- `opportunity.closed_lost` - Opportunity lost
- `client.created` - New client added
- `client.updated` - Client information changed
- `proposal.sent` - Proposal sent to client
- `proposal.accepted` - Proposal accepted
- `proposal.declined` - Proposal declined
- `invoice.created` - New invoice created
- `invoice.sent` - Invoice sent to client
- `invoice.paid` - Payment received
- `invoice.overdue` - Invoice is overdue
- `contract.executed` - Contract signed and executed

## Error Handling

### HTTP Status Codes
- `200` - Success
- `201` - Created
- `204` - No Content
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `409` - Conflict
- `422` - Unprocessable Entity
- `429` - Too Many Requests
- `500` - Internal Server Error

### Error Response Format
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input parameters",
    "details": {
      "field": "email",
      "issue": "Invalid email format"
    }
  }
}
```

## SDKs and Libraries

### Official SDKs
- JavaScript/Node.js
- Python
- PHP
- Ruby
- Java

### Example Usage (JavaScript)
```javascript
const ClientWave = require('@clientwave/sdk');

const client = new ClientWave({
  apiKey: 'YOUR_API_KEY'
});

// Create a new opportunity
const opportunity = await client.opportunities.create({
  title: 'New Project',
  clientId: 'cli_12345',
  estimatedValue: 5000
});
```

## Support

For API-related questions, consult our [FAQ](./faq.md) or contact support at [support@clientwave.app](mailto:support@clientwave.app).