import { NextResponse } from 'next/server';
import { getPublicSummary } from '../../../lib/db';
export const dynamic = 'force-dynamic';
export async function GET() { return NextResponse.json(await getPublicSummary(), { headers:{'Cache-Control':'no-store'} }); }
