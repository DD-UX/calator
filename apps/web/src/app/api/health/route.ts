import { NextResponse } from 'next/server';

/** Smoke check: is the backend half of this app answering at all? */
export function GET() {
  return NextResponse.json({ ok: true });
}
