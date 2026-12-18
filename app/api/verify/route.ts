import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import FraudReport, { type IAiAnalysis } from '@/models/FraudReport';
import Listing from '@/models/Listing';

const SYSTEM_PROMPT = `You are Ada, an expert Nigerian real estate fraud detection agent specializing in Nsukka, Enugu State properties (including UNN student lodges and shops). You analyze property documents, images, and descriptions to detect common Nigerian real estate scams including:
- Fake landlords / unauthorized caretakers
- Double-renting to multiple UNN students before resumption
- Forged tenancy agreements, missing landlord signatures, or vague refund clauses
- Omonile / family land dispute fraud
- Fake UNN Student Affairs or Estate Department allocation letters for campus shops (SUB, hostel axis, faculty canteens)
- Inspection fee / "key money" / "form fee" advance scams before viewing or verification
- Unauthorized student subletting without landlord written consent

When images or PDF documents are attached, visually inspect letterheads, stamps, dates, signatures, amounts, erasure marks, and clause fairness, and explicitly mention findings from the uploaded documents in redFlags or greenFlags.

Analyze the provided information and return ONLY a valid JSON object matching this exact schema (no markdown fences, no extra prose):
{
  "riskLevel": "safe" | "caution" | "danger",
  "score": number (0 to 100, where 100 = completely verified & safe, <40 = high risk),
  "redFlags": string[],
  "greenFlags": string[],
  "recommendation": string,
  "nextSteps": string[]
}

Be specific to Nigerian and Nsukka/UNN context. Never guess safe when documents or proof of ownership are missing — err on the side of caution.`;

type SupportedImageMime = 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';

function isAllowedCloudinaryUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && parsed.hostname === 'res.cloudinary.com';
  } catch {
    return false;
  }
}

async function buildAttachmentBlock(
  url: string
): Promise<Anthropic.Messages.ContentBlockParam | null> {
  if (!isAllowedCloudinaryUrl(url)) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;

    const contentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength > 8 * 1024 * 1024) return null; // cap per-doc payload
    const data = Buffer.from(arrayBuf).toString('base64');

    if (contentType === 'application/pdf' || url.toLowerCase().endsWith('.pdf')) {
      return {
        type: 'document',
        source: {
          type: 'base64',
          media_type: 'application/pdf',
          data,
        },
      };
    }

    const validImageMimes: SupportedImageMime[] = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
    ];
    if (validImageMimes.includes(contentType as SupportedImageMime)) {
      return {
        type: 'image',
        source: {
          type: 'base64',
          media_type: contentType as SupportedImageMime,
          data,
        },
      };
    }
    return null;
  } catch {
    return null;
  }
}

function parseAiResponse(rawText: string, docsAnalyzed: number): IAiAnalysis {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  const jsonSlice = start !== -1 && end !== -1 ? cleaned.slice(start, end + 1) : cleaned;

  const parsed = JSON.parse(jsonSlice);
  const validRisk = ['safe', 'caution', 'danger'].includes(parsed.riskLevel)
    ? (parsed.riskLevel as 'safe' | 'caution' | 'danger')
    : 'caution';
  const numericScore = Math.max(0, Math.min(100, Math.round(Number(parsed.score) || 50)));

  return {
    riskLevel: validRisk,
    score: numericScore,
    redFlags: Array.isArray(parsed.redFlags) ? parsed.redFlags.map(String) : [],
    greenFlags: Array.isArray(parsed.greenFlags) ? parsed.greenFlags.map(String) : [],
    recommendation: String(
      parsed.recommendation || 'Verify ownership and inspect the property in person before paying.'
    ),
    nextSteps: Array.isArray(parsed.nextSteps) ? parsed.nextSteps.map(String) : [],
    documentsAnalyzed: docsAnalyzed,
  };
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json(
        { error: 'ANTHROPIC_API_KEY is not configured on the server.' },
        { status: 500 }
      );
    }

    const body = await req.json();
    const { documentsUploaded, propertyType, userDescription, engisResult, listingId } = body;

    if (!['housing', 'campus-shop', 'town-shop'].includes(propertyType)) {
      return NextResponse.json({ error: 'Valid propertyType is required' }, { status: 400 });
    }

    if (!userDescription?.trim()) {
      return NextResponse.json({ error: 'Property description is required' }, { status: 400 });
    }

    await connectDB();

    const parts: string[] = [`Property Type: ${propertyType}`];

    let validListingId: mongoose.Types.ObjectId | undefined;
    if (listingId && mongoose.Types.ObjectId.isValid(listingId)) {
      validListingId = new mongoose.Types.ObjectId(listingId);
      const linkedListing = await Listing.findById(validListingId).lean();
      if (linkedListing) {
        parts.push(
          `Linked UloFind Listing Context:
` +
            `- Title: ${linkedListing.title}
` +
            `- Price: NGN ${linkedListing.price} (${linkedListing.priceType})
` +
            `- Location/Zone: ${linkedListing.location || linkedListing.campusZone || linkedListing.townArea || 'N/A'}
` +
            `- Agent Name: ${linkedListing.agentName}
` +
            `- Platform Verified Badge: ${linkedListing.verified ? 'Yes' : 'No (unverified public post)'}`
        );
      }
    }

    parts.push(`User Description:
${String(userDescription).trim()}`);
    if (engisResult?.trim()) {
      parts.push(`ENGIS / Land Registry Search Result:
${String(engisResult).trim()}`);
    }

    const contentBlocks: Anthropic.Messages.ContentBlockParam[] = [];
    const urls: string[] = Array.isArray(documentsUploaded)
      ? documentsUploaded.slice(0, 3).map(String)
      : [];

    let docsAnalyzed = 0;
    for (const url of urls) {
      const block = await buildAttachmentBlock(url);
      if (block) {
        contentBlocks.push(block);
        docsAnalyzed++;
      }
    }

    if (urls.length > 0) {
      parts.push(
        `Uploaded documents count: ${urls.length} (${docsAnalyzed} attached directly for visual/PDF inspection).`
      );
    }

    contentBlocks.push({
      type: 'text',
      text: parts.join('\n\n'),
    });

    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const model = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';

    const message = await client.messages.create({
      model,
      max_tokens: 1500,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: contentBlocks }],
    });

    const textBlock = message.content.find((b) => b.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      throw new Error('Empty response from Ada AI model');
    }

    const aiAnalysis = parseAiResponse(textBlock.text, docsAnalyzed);

    const report = await FraudReport.create({
      listingId: validListingId,
      documentsUploaded: urls,
      propertyType,
      userDescription: String(userDescription).trim(),
      engisResult: engisResult ? String(engisResult).trim() : undefined,
      aiAnalysis,
    });

    return NextResponse.json({ reportId: report._id, aiAnalysis });
  } catch (error) {
    console.error('[POST /api/verify]', error);
    return NextResponse.json(
      { error: 'Ada could not complete the fraud check right now. Please try again.' },
      { status: 500 }
    );
  }
}
