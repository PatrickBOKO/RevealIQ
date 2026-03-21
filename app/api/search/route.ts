export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import prisma from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q')?.toLowerCase() || '';

    if (!query || query.length < 2) {
      return NextResponse.json({ deals: [], contacts: [], organizations: [] });
    }

    // Search deals
    const deals = await prisma.deal.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { organization: { companyName: { contains: query, mode: 'insensitive' } } },
          { contact: { name: { contains: query, mode: 'insensitive' } } },
        ],
      },
      include: {
        organization: true,
        contact: true,
      },
      take: 5,
    });

    // Search contacts
    const contacts = await prisma.contact.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { email: { contains: query, mode: 'insensitive' } },
          { organization: { companyName: { contains: query, mode: 'insensitive' } } },
        ],
      },
      include: {
        organization: true,
      },
      take: 5,
    });

    // Search organizations
    const organizations = await prisma.organization.findMany({
      where: {
        OR: [
          { companyName: { contains: query, mode: 'insensitive' } },
          { industry: { contains: query, mode: 'insensitive' } },
          { location: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: 5,
    });

    return NextResponse.json({
      deals: deals.map((d: any) => ({ ...d, value: d.value.toString() })),
      contacts,
      organizations: organizations.map((o: any) => ({
        ...o,
        annualRevenue: o.annualRevenue?.toString() || null,
      })),
    });
  } catch (error) {
    console.error('Error searching:', error);
    return NextResponse.json({ error: 'Search failed' }, { status: 500 });
  }
}
