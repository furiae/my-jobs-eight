import { NextRequest, NextResponse } from "next/server";
import { sendPresentationEmail } from "@/lib/agents/booking";
import { Lead } from "@/lib/db";
import { generatePresentationPDF } from "@/lib/pdf-generator";

interface EmailTestRequest {
  testEmail?: string;
  dryRun?: boolean;
}

/**
 * Email delivery test endpoint
 *
 * Usage:
 * - GET /api/test/email-delivery → Show test options
 * - POST /api/test/email-delivery?dryRun=true → Validate email structure without sending
 * - POST /api/test/email-delivery?testEmail=your@email.com → Send test email to specified address
 */
export async function GET() {
  return NextResponse.json({
    message: "Email delivery test endpoint (FUR-540)",
    endpoints: {
      dryRun: "POST /api/test/email-delivery?dryRun=true — Validate email without sending",
      sendTest: "POST /api/test/email-delivery?testEmail=your@email.com — Send actual test email",
    },
    requirements: {
      dryRun: "No API key required",
      sendTest: "Requires RESEND_API_KEY in environment",
    },
    status: "Ready to test once RESEND_API_KEY is configured",
  });
}

export async function POST(request: NextRequest) {
  const dryRun = request.nextUrl.searchParams.get("dryRun") === "true";
  const testEmail = request.nextUrl.searchParams.get("testEmail");

  // Validate input
  if (!dryRun && !testEmail) {
    return NextResponse.json(
      {
        error: "Missing parameters. Use ?dryRun=true or ?testEmail=your@email.com",
      },
      { status: 400 }
    );
  }

  if (!dryRun && !testEmail?.includes("@")) {
    return NextResponse.json(
      { error: "Invalid email address" },
      { status: 400 }
    );
  }

  try {
    // Create test lead
    const testLead: Lead = {
      id: `test-${Date.now()}`,
      email: testEmail || "test@example.com",
      phone: "(555) 123-4567",
      business_name: "Test Business",
      business_type: "Professional Services",
      getfrontspot_id: "test-123",
      raw_data: {},
      created_at: new Date(),
    };

    // Generate test PDF
    const mockAnalysisResult = {
      seo_score: 68,
      audit_findings: [
        {
          title: "Mobile Optimization",
          description: "Website is not fully mobile responsive",
          priority: "high",
          recommendation: "Implement responsive design",
        },
      ],
      competitor_analysis: [
        {
          competitor_name: "Competitor A",
          strength: "Strong local SEO",
          weakness: "Limited content",
          opportunity: "Expand content strategy",
        },
      ],
      market_analysis: {
        total_competitors: 5,
        market_saturation: "medium",
        opportunity_score: 72,
      },
      review_analysis: {
        estimated_review_count: 12,
        average_rating: 4.2,
        improvement_areas: ["Response time", "Service quality"],
      },
      summary: "Good foundation with opportunities for improvement in mobile and local SEO.",
    };

    const pdfBuffer = await generatePresentationPDF(testLead, mockAnalysisResult);

    // Test email content generation
    const emailContent = `
Test Email for ${testLead.business_name}

Hi,

We've analyzed your business and identified several opportunities to improve your online presence.

Key findings:
- SEO Score: 68/100
- Top priority: Mobile optimization
- Market opportunity: 72%

Please review the attached presentation for detailed recommendations.

Best regards,
My Jobs Eight Team
    `.trim();

    // For dry-run, validate structure without sending
    if (dryRun) {
      return NextResponse.json(
        {
          success: true,
          mode: "dryRun",
          validation: {
            pdfGenerated: true,
            pdfSize: pdfBuffer.length,
            emailContent: emailContent.substring(0, 100) + "...",
            resendApiKeyRequired: "RESEND_API_KEY environment variable",
            status: "Structure valid. Ready to send once API key is configured.",
          },
        },
        { status: 200 }
      );
    }

    // Check if API key is configured
    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json(
        {
          success: false,
          error: "RESEND_API_KEY not configured",
          nextSteps: [
            "1. Get RESEND_API_KEY from Resend dashboard (resend.com)",
            "2. Add to Vercel environment: vercel env add RESEND_API_KEY",
            "3. Deploy with new environment variable",
            "4. Retry this test",
          ],
        },
        { status: 503 }
      );
    }

    // Send actual test email
    console.log(`[email-test] Sending test email to ${testEmail}`);
    const emailSent = await sendPresentationEmail(testLead, pdfBuffer, emailContent);

    if (emailSent) {
      return NextResponse.json(
        {
          success: true,
          mode: "production",
          result: {
            emailSent: true,
            recipient: testEmail,
            pdfSize: pdfBuffer.length,
            timestamp: new Date().toISOString(),
            nextSteps: [
              "Check your email inbox for test message",
              "Verify attachment is included",
              "Test workflow is complete",
              "Ready to mark FUR-521 as done",
            ],
          },
        },
        { status: 200 }
      );
    } else {
      return NextResponse.json(
        {
          success: false,
          error: "Email delivery failed",
          debugging: {
            apiKeyConfigured: !!process.env.RESEND_API_KEY,
            pdfGenerated: true,
            suggestion: "Check RESEND_API_KEY validity and Resend service status",
          },
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("[email-test] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
