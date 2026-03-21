export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { type, data, mapping, workspaceId } = await request.json();
    const userId = (session.user as any).id;

    if (!type || !data || !mapping) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const results = { success: 0, errors: 0, errorMessages: [] as string[] };

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      try {
        if (type === 'organizations') {
          await prisma.organization.create({
            data: {
              companyName: row[mapping.companyName] || `Organization ${i + 1}`,
              industry: row[mapping.industry] || null,
              website: row[mapping.website] || null,
              location: row[mapping.location] || null,
              size: row[mapping.size] || null,
              annualRevenue: row[mapping.annualRevenue] ? parseFloat(row[mapping.annualRevenue].replace(/[^0-9.]/g, '')) : null,
              ownerId: userId,
              workspaceId: workspaceId || null,
            },
          });
        } else if (type === 'contacts') {
          let organizationId = null;
          if (mapping.organization && row[mapping.organization]) {
            const org = await prisma.organization.findFirst({
              where: { companyName: { contains: row[mapping.organization], mode: 'insensitive' }, ownerId: userId },
            });
            organizationId = org?.id || null;
          }

          await prisma.contact.create({
            data: {
              name: row[mapping.name] || `Contact ${i + 1}`,
              email: row[mapping.email] || null,
              phone: row[mapping.phone] || null,
              whatsapp: row[mapping.whatsapp] || null,
              position: row[mapping.position] || null,
              notes: row[mapping.notes] || null,
              organizationId,
              ownerId: userId,
              workspaceId: workspaceId || null,
            },
          });
        } else if (type === 'deals') {
          let organizationId = null;
          let contactId = null;

          if (mapping.organization && row[mapping.organization]) {
            const org = await prisma.organization.findFirst({
              where: { companyName: { contains: row[mapping.organization], mode: 'insensitive' }, ownerId: userId },
            });
            organizationId = org?.id || null;
          }

          if (mapping.contact && row[mapping.contact]) {
            const contact = await prisma.contact.findFirst({
              where: { name: { contains: row[mapping.contact], mode: 'insensitive' }, ownerId: userId },
            });
            contactId = contact?.id || null;
          }

          const validStages = ['Lead', 'Qualified', 'Demo', 'Proposal', 'Closed Won', 'Closed Lost'];
          const stage = validStages.includes(row[mapping.stage]) ? row[mapping.stage] : 'Lead';

          const validStatuses = ['Open', 'Won', 'Lost'];
          const status = validStatuses.includes(row[mapping.status]) ? row[mapping.status] : 'Open';

          const validPriorities = ['High', 'Medium', 'Low'];
          const priority = validPriorities.includes(row[mapping.priority]) ? row[mapping.priority] : 'Medium';

          await prisma.deal.create({
            data: {
              name: row[mapping.name] || `Deal ${i + 1}`,
              organizationId,
              contactId,
              ownerId: userId,
              workspaceId: workspaceId || null,
              stage,
              status,
              value: row[mapping.value] ? parseFloat(row[mapping.value].replace(/[^0-9.]/g, '')) : 0,
              probability: row[mapping.probability] ? parseInt(row[mapping.probability]) : 10,
              expectedClose: row[mapping.expectedClose] ? new Date(row[mapping.expectedClose]) : null,
              source: row[mapping.source] || null,
              priority,
              notes: row[mapping.notes] || null,
              lastContactDate: new Date(),
            },
          });
        }
        results.success++;
      } catch (error: any) {
        results.errors++;
        results.errorMessages.push(`Row ${i + 1}: ${error.message || 'Unknown error'}`);
      }
    }

    return NextResponse.json(results);
  } catch (error) {
    console.error('Error importing data:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}