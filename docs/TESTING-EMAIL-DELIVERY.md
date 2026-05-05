# Email Delivery Testing Guide (FUR-540)

This guide explains how to test the email delivery system once the `RESEND_API_KEY` is configured.

## Quick Start (5 minutes)

### Prerequisites
- RESEND_API_KEY obtained from [Resend dashboard](https://resend.com)
- Access to Vercel project settings
- Project deployed to production

### Step 1: Add API Key to Vercel (~2 minutes)

```bash
# Option A: Using Vercel CLI (if installed)
vercel env add RESEND_API_KEY

# Option B: Using Vercel Dashboard
# 1. Go to https://vercel.com/dashboard
# 2. Select "my-jobs-eight" project
# 3. Settings → Environment Variables
# 4. Add new variable:
#    Name: RESEND_API_KEY
#    Value: [paste key from Resend]
# 5. Add to: Production, Preview, Development
```

### Step 2: Redeploy (~1 minute)

The project must be redeployed for environment variables to take effect:

```bash
git push origin main  # or trigger deployment via Vercel dashboard
# Wait for deployment to complete
```

### Step 3: Run Tests (~2 minutes)

#### Dry-Run Test (No Email Sending)

Test email structure without actually sending:

```bash
curl -X POST "https://my-jobs-eight.vercel.app/api/test/email-delivery?dryRun=true"
```

Expected response:
```json
{
  "success": true,
  "mode": "dryRun",
  "validation": {
    "pdfGenerated": true,
    "pdfSize": 45678,
    "emailContent": "Test Email for Test Business...",
    "status": "Structure valid. Ready to send once API key is configured."
  }
}
```

#### Live Email Test

Send actual test email to verify delivery:

```bash
curl -X POST "https://my-jobs-eight.vercel.app/api/test/email-delivery?testEmail=YOUR_EMAIL@example.com"
```

Expected response:
```json
{
  "success": true,
  "mode": "production",
  "result": {
    "emailSent": true,
    "recipient": "YOUR_EMAIL@example.com",
    "pdfSize": 45678,
    "timestamp": "2026-05-05T10:30:00Z",
    "nextSteps": [
      "Check your email inbox for test message",
      "Verify attachment is included",
      "Test workflow is complete",
      "Ready to mark FUR-521 as done"
    ]
  }
}
```

#### Full Workflow Test

Test the complete getfrontspot→booking workflow:

```bash
# 1. Send webhook test
curl -X POST "https://my-jobs-eight.vercel.app/api/webhooks/getfrontspot/test"

# Expected response includes:
# - leadId: newly created lead ID
# - workflowId: orchestration workflow ID

# 2. Check workflow status
curl "https://my-jobs-eight.vercel.app/api/debug/workflow?id=WORKFLOW_ID"

# Verify all stages completed:
# - intake_result: ✓
# - analysis_result: ✓
# - presentation_url: ✓
# - booking_status: ✓
```

## Troubleshooting

### Error: "RESEND_API_KEY not configured"

**Solution:**
1. Verify the environment variable was added to **all three** Vercel environments: Production, Preview, Development
2. Check the variable name is exactly `RESEND_API_KEY` (case-sensitive)
3. Redeploy the project: `git push origin main`

### Error: "Email delivery failed"

**Possible causes:**
- Invalid RESEND_API_KEY: Verify the key is correct at [Resend dashboard](https://resend.com)
- Resend service down: Check [Resend status page](https://status.resend.com)
- Email validation issue: Verify test email address format

### PDF attachment not included

**Solution:**
- Verify `generatePresentationPDF` is working: dry-run should show `pdfGenerated: true`
- Check Resend attachment limits: max 10MB per email

## Success Criteria

✅ Dry-run test completes with valid structure  
✅ Live email test delivers to inbox  
✅ Email includes PDF attachment  
✅ Full workflow test shows all stages complete  
✅ No errors in deployment logs  

Once all tests pass, **mark FUR-521 as complete**.

## Architecture Reference

The test endpoints validate:

1. **Email Content Generation** (`lib/agents/booking.ts:generateEmailContent`)
   - Claude API integration for personalized content
   - ANTHROPIC_API_KEY handling

2. **PDF Generation** (`lib/pdf-generator.ts`)
   - Presentation PDF creation from analysis results
   - Buffer handling and encoding

3. **Email Delivery** (`lib/agents/booking.ts:sendPresentationEmail`)
   - Resend API integration
   - Attachment handling with base64 encoding
   - HTML template rendering

4. **Workflow Orchestration** (`lib/orchestration.ts`)
   - Sequential agent execution: Intake → Analysis → Presentation → Booking
   - State machine with error recovery

## Supporting Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/test/email-delivery` | GET | Show test options |
| `/api/test/email-delivery?dryRun=true` | POST | Validate structure |
| `/api/test/email-delivery?testEmail=...` | POST | Send test email |
| `/api/webhooks/getfrontspot/test` | POST | Simulate webhook |
| `/api/debug/workflow?id=...` | GET | Check workflow status |

## Timeline

- **Once RESEND_API_KEY provided:** Add to Vercel (2 min)
- **Redeploy:** 1-3 minutes depending on build
- **Run tests:** 2-5 minutes
- **Total:** ~5-10 minutes from key receipt to completion

---

**Related Issues:**
- FUR-521: Build getfrontspot Integration & Agent Orchestration
- FUR-542: Provide RESEND_API_KEY (CEO action)
- FUR-540: Email delivery test suite (this document)
