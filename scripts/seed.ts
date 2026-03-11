import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create admin user (required for testing)
  const hashedPassword = await bcrypt.hash('johndoe123', 10);
  const adminUser = await prisma.user.upsert({
    where: { email: 'john@doe.com' },
    update: {},
    create: {
      email: 'john@doe.com',
      password: hashedPassword,
      name: 'John Doe',
      role: 'admin',
    },
  });

  console.log('Created admin user:', adminUser.email);

  // Create default workspace
  const defaultWorkspace = await prisma.workspace.upsert({
    where: { slug: 'default-workspace' },
    update: {},
    create: {
      id: 'workspace-default',
      name: 'Default Workspace',
      slug: 'default-workspace',
      description: 'The default workspace for RevealIQ',
      ownerId: adminUser.id,
      plan: 'professional',
    },
  });

  // Add admin user as workspace member if not already
  await prisma.workspaceMember.upsert({
    where: {
      workspaceId_userId: {
        workspaceId: defaultWorkspace.id,
        userId: adminUser.id,
      },
    },
    update: {},
    create: {
      workspaceId: defaultWorkspace.id,
      userId: adminUser.id,
      role: 'owner',
    },
  });

  console.log('Created default workspace:', defaultWorkspace.name);

  // Create sample organizations
  const orgs = [
    { companyName: 'Acme Corporation', industry: 'Technology', website: 'https://example.com/acme', location: 'San Francisco, CA', size: '50-200', annualRevenue: '5000000' },
    { companyName: 'Global Consulting Group', industry: 'Consulting', website: 'https://example.com/gcg', location: 'New York, NY', size: '200-500', annualRevenue: '15000000' },
    { companyName: 'StartupXYZ', industry: 'Software', website: 'https://example.com/startupxyz', location: 'Austin, TX', size: '10-50', annualRevenue: '1000000' },
    { companyName: 'Enterprise Solutions Inc', industry: 'Enterprise', website: 'https://example.com/enterprise', location: 'Chicago, IL', size: '500+', annualRevenue: '50000000' },
    { companyName: 'Digital Dynamics', industry: 'Marketing', website: 'https://example.com/digitaldynamics', location: 'Los Angeles, CA', size: '50-200', annualRevenue: '8000000' },
  ];

  const createdOrgs = [];
  for (const org of orgs) {
    const created = await prisma.organization.upsert({
      where: { id: `org-${org.companyName.toLowerCase().replace(/\s+/g, '-')}` },
      update: { workspaceId: defaultWorkspace.id },
      create: {
        id: `org-${org.companyName.toLowerCase().replace(/\s+/g, '-')}`,
        ...org,
        annualRevenue: org.annualRevenue,
        ownerId: adminUser.id,
        workspaceId: defaultWorkspace.id,
      },
    });
    createdOrgs.push(created);
  }
  console.log('Created organizations:', createdOrgs.length);

  // Create sample contacts
  const contacts = [
    { name: 'Sarah Chen', email: 'sarah@acme.com', phone: '+1 415-555-0101', position: 'VP of Sales', orgIndex: 0 },
    { name: 'Michael Brown', email: 'michael@globalconsulting.com', phone: '+1 212-555-0102', position: 'CEO', orgIndex: 1 },
    { name: 'Emily Davis', email: 'emily@startupxyz.io', phone: '+1 512-555-0103', position: 'CTO', orgIndex: 2 },
    { name: 'James Wilson', email: 'james@enterprise-solutions.com', phone: '+1 312-555-0104', position: 'Procurement Director', orgIndex: 3 },
    { name: 'Lisa Martinez', email: 'lisa@digitaldynamics.com', phone: '+1 323-555-0105', position: 'Marketing Manager', orgIndex: 4 },
    { name: 'Robert Taylor', email: 'robert@acme.com', phone: '+1 415-555-0106', position: 'CTO', orgIndex: 0 },
    { name: 'Amanda Johnson', email: 'amanda@globalconsulting.com', phone: '+1 212-555-0107', position: 'CFO', orgIndex: 1 },
  ];

  const createdContacts = [];
  for (const contact of contacts) {
    const created = await prisma.contact.upsert({
      where: { id: `contact-${contact.email.split('@')[0]}` },
      update: { workspaceId: defaultWorkspace.id },
      create: {
        id: `contact-${contact.email.split('@')[0]}`,
        name: contact.name,
        email: contact.email,
        phone: contact.phone,
        position: contact.position,
        organizationId: createdOrgs[contact.orgIndex].id,
        ownerId: adminUser.id,
        workspaceId: defaultWorkspace.id,
      },
    });
    createdContacts.push(created);
  }
  console.log('Created contacts:', createdContacts.length);

  // Create sample deals
  const deals = [
    { name: 'Enterprise License Deal', orgIndex: 0, contactIndex: 0, stage: 'Proposal', status: 'Open', value: 120000, probability: 70, source: 'Referral', priority: 'High', daysAgo: 2 },
    { name: 'Consulting Retainer', orgIndex: 1, contactIndex: 1, stage: 'Demo', status: 'Open', value: 50000, probability: 50, source: 'LinkedIn', priority: 'Medium', daysAgo: 5 },
    { name: 'Software Implementation', orgIndex: 2, contactIndex: 2, stage: 'Qualified', status: 'Open', value: 35000, probability: 30, source: 'Website', priority: 'Low', daysAgo: 10 },
    { name: 'Annual Platform Contract', orgIndex: 3, contactIndex: 3, stage: 'Closed Won', status: 'Won', value: 250000, probability: 100, source: 'Email', priority: 'High', daysAgo: 15 },
    { name: 'Marketing Campaign', orgIndex: 4, contactIndex: 4, stage: 'Lead', status: 'Open', value: 25000, probability: 10, source: 'Cold Call', priority: 'Medium', daysAgo: 1 },
    { name: 'Cloud Migration Project', orgIndex: 0, contactIndex: 5, stage: 'Proposal', status: 'Open', value: 85000, probability: 60, source: 'Referral', priority: 'High', daysAgo: 3 },
    { name: 'Strategy Workshop', orgIndex: 1, contactIndex: 6, stage: 'Closed Lost', status: 'Lost', value: 15000, probability: 0, source: 'Networking', priority: 'Low', daysAgo: 20, lossReason: 'Budget constraints' },
    { name: 'SaaS Subscription', orgIndex: 2, contactIndex: 2, stage: 'Demo', status: 'Open', value: 45000, probability: 45, source: 'Partner', priority: 'Medium', daysAgo: 8 },
    { name: 'Data Analytics Platform', orgIndex: 3, contactIndex: 3, stage: 'Qualified', status: 'Open', value: 180000, probability: 35, source: 'Conference', priority: 'High', daysAgo: 4 },
    { name: 'Training Program', orgIndex: 4, contactIndex: 4, stage: 'Lead', status: 'Open', value: 12000, probability: 15, source: 'Social Media', priority: 'Low', daysAgo: 12 },
  ];

  for (const deal of deals) {
    const lastContactDate = new Date();
    lastContactDate.setDate(lastContactDate.getDate() - deal.daysAgo);
    
    const expectedClose = new Date();
    expectedClose.setDate(expectedClose.getDate() + Math.floor(Math.random() * 60) + 10);

    await prisma.deal.upsert({
      where: { id: `deal-${deal.name.toLowerCase().replace(/\s+/g, '-')}` },
      update: { workspaceId: defaultWorkspace.id },
      create: {
        id: `deal-${deal.name.toLowerCase().replace(/\s+/g, '-')}`,
        name: deal.name,
        organizationId: createdOrgs[deal.orgIndex].id,
        contactId: createdContacts[deal.contactIndex].id,
        ownerId: adminUser.id,
        workspaceId: defaultWorkspace.id,
        stage: deal.stage,
        status: deal.status,
        value: deal.value,
        probability: deal.probability,
        source: deal.source,
        priority: deal.priority,
        lossReason: deal.lossReason,
        lastContactDate,
        expectedClose,
      },
    });
  }
  console.log('Created deals:', deals.length);

  console.log('Seeding completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });