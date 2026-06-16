import { NextRequest, NextResponse } from "next/server";
import {
  upsertContact,
  updateContactStatus,
  deleteContact,
  CONTACT_CHANNELS,
  CONTACT_STATUSES,
  type ContactStatus,
} from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    // Fast path: status-only update (inline status change from the table).
    const keys = Object.keys(body);
    if (keys.length === 1 && keys[0] === "status") {
      if (!CONTACT_STATUSES.includes(body.status)) {
        return NextResponse.json({ error: "invalid status" }, { status: 400 });
      }
      const contact = await updateContactStatus(id, body.status as ContactStatus);
      if (!contact) {
        return NextResponse.json({ error: "Contact not found" }, { status: 404 });
      }
      return NextResponse.json({ ok: true, contact });
    }

    // Full update via upsert.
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
      id,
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
    console.error("Contact update error:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const deleted = await deleteContact(id);
    if (!deleted) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Contact delete error:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
