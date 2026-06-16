import { NextRequest, NextResponse } from "next/server";
import {
  listContacts,
  upsertContact,
  CONTACT_CHANNELS,
  CONTACT_STATUSES,
  type ContactChannel,
  type ContactStatus,
  type ContactSortField,
  type SortDir,
} from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const statusParam = searchParams.get("status");
  const channelParam = searchParams.get("channel");
  const status =
    statusParam && CONTACT_STATUSES.includes(statusParam as ContactStatus)
      ? (statusParam as ContactStatus)
      : undefined;
  const channel =
    channelParam && CONTACT_CHANNELS.includes(channelParam as ContactChannel)
      ? (channelParam as ContactChannel)
      : undefined;
  const sortField = (searchParams.get("sortField") || "next_action_date") as ContactSortField;
  const sortDir = (searchParams.get("sortDir") || "asc") as SortDir;

  try {
    const contacts = await listContacts({ status, channel, sortField, sortDir });
    return NextResponse.json({ contacts, total: contacts.length });
  } catch (err) {
    console.error("Contacts fetch error:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body?.name || typeof body.name !== "string" || !body.name.trim()) {
      return NextResponse.json({ error: "name required" }, { status: 400 });
    }
    if (body.channel && !CONTACT_CHANNELS.includes(body.channel)) {
      return NextResponse.json({ error: "invalid channel" }, { status: 400 });
    }
    if (body.status && !CONTACT_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: "invalid status" }, { status: 400 });
    }
    const contact = await upsertContact({
      id: body.id || undefined,
      name: body.name.trim(),
      company: body.company ?? null,
      role: body.role ?? null,
      channel: body.channel,
      status: body.status,
      relevance:
        body.relevance === undefined || body.relevance === null || body.relevance === ""
          ? null
          : Number(body.relevance),
      source: body.source ?? null,
      email: body.email ?? null,
      linkedin_url: body.linkedin_url ?? null,
      notes: body.notes ?? null,
      next_action: body.next_action ?? null,
      next_action_date: body.next_action_date || null,
    });
    return NextResponse.json({ ok: true, contact });
  } catch (err) {
    console.error("Contact upsert error:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
