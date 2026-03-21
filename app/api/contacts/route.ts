export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, errorResponses } from '@/lib/security/auth';
import { createContactSchema } from '@/lib/security/validation';
import { sanitizeForStorage, sanitizeEmail, sanitizePhone } from '@/lib/security/sanitize';
import { checkPlanLimit } from '@/lib/plans';

export async function GET(request: Request) {
  try {
    // Require authentication
    const auth = await requireAuth();
    if (!auth.success) return auth.response;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const organizationId = searchParams.get('organizationId');
    const workspaceId = searchParams.get('workspaceId');

    if (!workspaceId) {
      return NextResponse.json({ error: 'workspaceId is required' }, { status: 400 });
    }

    const membership = await prisma.workspaceMember.findFirst({
      where: { userId: auth.user.id, workspaceId },
    });
    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const where: any = { workspaceId };

    if (organizationId) where.organizationId = organizationId;

    if (search) {
      // Sanitize search input
      const sanitizedSearch = sanitizeForStorage(search);
      where.OR = [
        { name: { contains: sanitizedSearch, mode: 'insensitive' } },
        { email: { contains: sanitizedSearch, mode: 'insensitive' } },
        { organization: { companyName: { contains: sanitizedSearch, mode: 'insensitive' } } },
      ];
    }

    const contacts = await prisma.contact.findMany({
      where,
      include: {
        organization: true,
        owner: { select: { id: true, name: true, email: true } },
        workspace: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(contacts);
  } catch (error) {
    console.error('Error fetching contacts:', error);
    return errorResponses.internalError();
  }
}

export async function POST(request: Request) {
  try {
    // Require authentication
    const auth = await requireAuth();
    if (!auth.success) return auth.response;

    // Parse request body
    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponses.badRequest('Invalid JSON body');
    }

    // Validate input
    const validation = createContactSchema.safeParse(body);
    if (!validation.success) {
      return errorResponses.validationError(
        validation.error.flatten().fieldErrors as Record<string, string[]>
      );
    }

    const data = validation.data;

    if (!data.workspaceId) {
      return NextResponse.json({ error: 'workspaceId is required' }, { status: 400 });
    }

    const membership = await prisma.workspaceMember.findFirst({
      where: { userId: auth.user.id, workspaceId: data.workspaceId },
    });
    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Check plan limits
    const currentCount = await prisma.contact.count({ where: { workspaceId: data.workspaceId } });
    const limitCheck = await checkPlanLimit(auth.user.id, 'contacts', currentCount);
    if (!limitCheck.allowed) {
      return errorResponses.badRequest(
        `You have reached the maximum of ${limitCheck.limit} contacts on your ${limitCheck.plan} plan. Please upgrade to add more.`
      );
    }

    // Create contact with sanitized data
    const contact = await prisma.contact.create({
      data: {
        name: sanitizeForStorage(data.name) as string,
        email: data.email ? sanitizeEmail(data.email) : null,
        phone: data.phone ? sanitizePhone(data.phone) : null,
        whatsapp: data.whatsapp ? sanitizePhone(data.whatsapp) : null,
        position: data.position ? sanitizeForStorage(data.position) : null,
        notes: data.notes ? sanitizeForStorage(data.notes) : null,
        organizationId: data.organizationId || null,
        workspaceId: data.workspaceId,
        ownerId: auth.user.id,
      },
      include: {
        organization: true,
        owner: { select: { id: true, name: true, email: true } },
        workspace: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(contact, { status: 201 });
  } catch (error) {
    console.error('Error creating contact:', error);
    return errorResponses.internalError();
  }
}
