export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, errorResponses } from '@/lib/security/auth';
import { createDealSchema } from '@/lib/security/validation';
import { sanitizeForStorage } from '@/lib/security/sanitize';
import { checkPlanLimit } from '@/lib/plans';

// Valid sort fields to prevent injection
const VALID_SORT_FIELDS = ['createdAt', 'updatedAt', 'name', 'value', 'expectedClose', 'stage', 'priority'];

export async function GET(request: Request) {
  try {
    // Require authentication
    const auth = await requireAuth();
    if (!auth.success) return auth.response;

    const { searchParams } = new URL(request.url);
    const stage = searchParams.get('stage');
    const status = searchParams.get('status');
    const priority = searchParams.get('priority');
    const search = searchParams.get('search');
    const workspaceId = searchParams.get('workspaceId');
    let sortBy = searchParams.get('sortBy') || 'updatedAt';
    const sortOrder = searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc';

    // Validate sort field
    if (!VALID_SORT_FIELDS.includes(sortBy)) {
      sortBy = 'updatedAt';
    }

    // Require workspaceId
    if (!workspaceId) {
      return NextResponse.json({ error: 'workspaceId is required' }, { status: 400 });
    }

    // Verify workspace membership
    const membership = await prisma.workspaceMember.findFirst({
      where: { userId: auth.user.id, workspaceId },
    });
    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const where: any = { workspaceId };

    if (stage && stage !== 'all') where.stage = stage;
    if (status && status !== 'all') where.status = status;
    if (priority && priority !== 'all') where.priority = priority;

    if (search) {
      // Sanitize search input
      const sanitizedSearch = sanitizeForStorage(search);
      where.OR = [
        { name: { contains: sanitizedSearch, mode: 'insensitive' } },
        { organization: { companyName: { contains: sanitizedSearch, mode: 'insensitive' } } },
        { contact: { name: { contains: sanitizedSearch, mode: 'insensitive' } } },
      ];
    }

    const deals = await prisma.deal.findMany({
      where,
      include: {
        organization: true,
        contact: true,
        owner: { select: { id: true, name: true, email: true } },
        workspace: { select: { id: true, name: true } },
      },
      orderBy: { [sortBy]: sortOrder },
    });

    // Serialize Decimal values
    const serializedDeals = deals.map((deal: any) => ({
      ...deal,
      value: deal.value?.toString() ?? '0',
    }));

    return NextResponse.json(serializedDeals);
  } catch (error) {
    console.error('Error fetching deals:', error);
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
    const validation = createDealSchema.safeParse(body);
    if (!validation.success) {
      return errorResponses.validationError(
        validation.error.flatten().fieldErrors as Record<string, string[]>
      );
    }

    const data = validation.data;

    // Require workspaceId
    if (!data.workspaceId) {
      return NextResponse.json({ error: 'workspaceId is required' }, { status: 400 });
    }

    // Verify workspace membership
    const membership = await prisma.workspaceMember.findFirst({
      where: { userId: auth.user.id, workspaceId: data.workspaceId },
    });
    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Check plan limits
    const currentCount = await prisma.deal.count({ where: { workspaceId: data.workspaceId } });
    const limitCheck = await checkPlanLimit(auth.user.id, 'deals', currentCount);
    if (!limitCheck.allowed) {
      return errorResponses.badRequest(
        `You have reached the maximum of ${limitCheck.limit} deals on your ${limitCheck.plan} plan. Please upgrade to add more.`
      );
    }

    // Create deal with sanitized data
    const deal = await prisma.deal.create({
      data: {
        name: sanitizeForStorage(data.name) as string,
        organizationId: data.organizationId || null,
        contactId: data.contactId || null,
        ownerId: auth.user.id,
        workspaceId: data.workspaceId,
        stage: data.stage || 'Lead',
        status: data.status || 'Open',
        value: typeof data.value === 'string' ? parseFloat(data.value) : data.value,
        probability: typeof data.probability === 'string' ? parseInt(data.probability) : data.probability,
        expectedClose: data.expectedClose ? new Date(data.expectedClose) : null,
        source: data.source ? sanitizeForStorage(data.source) : null,
        priority: data.priority || 'Medium',
        notes: data.notes ? sanitizeForStorage(data.notes) : null,
        lastContactDate: new Date(),
      },
      include: {
        organization: true,
        contact: true,
        owner: { select: { id: true, name: true, email: true } },
        workspace: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({
      ...deal,
      value: deal.value?.toString() ?? '0',
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating deal:', error);
    return errorResponses.internalError();
  }
}
