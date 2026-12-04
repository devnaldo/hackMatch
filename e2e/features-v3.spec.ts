import { test, expect, Page } from '@playwright/test';

const PASSWORD = 'Demo1234!';
const ADMIN_EMAIL = 'admin@hackmatch.dev';
const PRIYA_EMAIL = 'priya.menon@example.com';
const MARCUS_EMAIL = 'marcus.lee@example.com';
const NEURAL_TEAM_ID = '33333333-3333-4333-8333-333333333331';

async function signIn(page: Page, email: string) {
  await page.getByLabel(/email address/i).fill(email);
  await page.getByLabel(/^password$/i).fill(PASSWORD);
  await page.getByRole('button', { name: /^sign in$/i }).click();
}

async function login(page: Page, email: string) {
  await page.goto('/login');
  await signIn(page, email);
  await page.waitForURL('**/dashboard');
}

async function register(page: Page, name: string, email: string) {
  await page.goto('/register');
  await page.getByLabel(/full name/i).fill(name);
  await page.getByLabel(/email address/i).fill(email);
  await page.getByLabel(/^password$/i).fill('Password123');
  await page.getByLabel(/^college$/i).fill('Test University');
  await page.getByRole('button', { name: /create account/i }).click();
  await page.waitForURL('**/dashboard');
}

test('two team members chat in real time across browser contexts', async ({ browser }) => {
  const firstContext = await browser.newContext();
  const secondContext = await browser.newContext();
  const firstPage = await firstContext.newPage();
  const secondPage = await secondContext.newPage();

  try {
    await login(firstPage, PRIYA_EMAIL);
    await login(secondPage, MARCUS_EMAIL);

    await firstPage.goto(`/teams/${NEURAL_TEAM_ID}?tab=chat`);
    await secondPage.goto(`/teams/${NEURAL_TEAM_ID}?tab=chat`);

    await expect(firstPage.getByText('Live chat')).toBeVisible({ timeout: 15000 });
    await expect(secondPage.getByText('Live chat')).toBeVisible({ timeout: 15000 });

    const fromPriya = `Hello from Priya ${Date.now()}`;
    await firstPage.getByLabel('Message your team').fill(fromPriya);
    await firstPage.getByRole('button', { name: 'Send' }).click();

    const firstLog = firstPage.getByRole('log', { name: 'Team chat messages' });
    const secondLog = secondPage.getByRole('log', { name: 'Team chat messages' });

    await expect(firstLog.getByText(fromPriya)).toBeVisible();
    await expect(secondLog.getByText(fromPriya)).toBeVisible({ timeout: 15000 });

    const fromMarcus = `Hello from Marcus ${Date.now()}`;
    await secondPage.getByLabel('Message your team').fill(fromMarcus);
    await secondPage.getByRole('button', { name: 'Send' }).click();

    await expect(secondLog.getByText(fromMarcus)).toBeVisible();
    await expect(firstLog.getByText(fromMarcus)).toBeVisible({ timeout: 15000 });
  } finally {
    await firstContext.close();
    await secondContext.close();
  }
});

test('admin creates and deletes a hackathon and promotes and demotes a user', async ({ browser }) => {
  const stamp = Date.now();
  const newcomerName = `Admin Candidate ${stamp}`;
  const newcomerEmail = `admin-candidate-${stamp}@example.com`;
  const title = `Admin E2E Hackathon ${stamp}`;

  const adminContext = await browser.newContext();
  const newcomerContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  const newcomerPage = await newcomerContext.newPage();

  adminPage.on('dialog', (dialog) => void dialog.accept());

  try {
    await register(newcomerPage, newcomerName, newcomerEmail);
    await login(adminPage, ADMIN_EMAIL);
    await adminPage.goto('/admin');
    await expect(adminPage.getByRole('heading', { name: 'Admin' })).toBeVisible();

    await adminPage.getByRole('button', { name: /new hackathon/i }).click();
    await adminPage.getByLabel('Title', { exact: true }).fill(title);
    await adminPage
      .getByLabel('Description')
      .fill('A hackathon created by the automated admin journey to verify the panel.');
    await adminPage.getByLabel('Start date').fill('2027-01-15');
    await adminPage.getByLabel('Registration deadline').fill('2027-01-10');
    await adminPage.getByLabel('Mode').selectOption('offline');
    await adminPage.getByLabel('City').fill('E2E City');
    await adminPage.getByLabel('Official website').fill('https://example.com/e2e-hackathon');
    await adminPage.getByLabel('Tags (comma separated)').fill('E2E, Test');
    await adminPage.getByRole('button', { name: 'Create hackathon' }).click();

    await expect(adminPage.getByText(title)).toBeVisible({ timeout: 10000 });
    await adminPage.getByRole('button', { name: `Delete ${title}` }).click();
    await expect(adminPage.getByText(title)).toBeHidden({ timeout: 10000 });

    await adminPage.getByRole('tab', { name: 'Users' }).click();
    await adminPage.getByLabel('Search users').fill(newcomerName);
    await expect(adminPage.getByText(newcomerEmail)).toBeVisible({ timeout: 10000 });

    await adminPage.getByRole('button', { name: `Promote ${newcomerName}` }).click();
    await expect(
      adminPage.getByRole('button', { name: `Promote ${newcomerName}` })
    ).toBeHidden({ timeout: 10000 });

    await adminPage.getByRole('tab', { name: 'Admins' }).click();
    const newcomerRow = adminPage.getByRole('listitem').filter({ hasText: newcomerName });
    await expect(newcomerRow).toBeVisible();
    await newcomerRow.getByRole('button', { name: /demote/i }).click();
    await expect(newcomerRow).toBeHidden({ timeout: 10000 });

    await adminPage.getByRole('tab', { name: 'Audit log' }).click();
    await expect(adminPage.getByText('hackathon.create').first()).toBeVisible();
  } finally {
    await adminContext.close();
    await newcomerContext.close();
  }
});

test('people can follow, add a custom skill, and filter hackathons by city', async ({ browser }) => {
  const stamp = Date.now();
  const followerName = `Follower ${stamp}`;
  const followerEmail = `follower-${stamp}@example.com`;
  const targetName = `Follow Target ${stamp}`;
  const targetEmail = `follow-target-${stamp}@example.com`;
  const customSkill = `Rust E2E ${stamp}`;
  const teamName = `Skill Team ${stamp}`;

  const followerContext = await browser.newContext();
  const targetContext = await browser.newContext();
  const followerPage = await followerContext.newPage();
  const targetPage = await targetContext.newPage();

  try {
    await register(followerPage, followerName, followerEmail);
    await register(targetPage, targetName, targetEmail);

    await followerPage.goto('/people');
    await followerPage.getByLabel('Search people').fill(targetName);
    await followerPage.getByRole('link', { name: targetName }).click({ timeout: 10000 });
    await expect(followerPage.getByRole('heading', { name: targetName })).toBeVisible();

    await followerPage.getByRole('button', { name: 'Follow', exact: true }).click();
    await expect(followerPage.getByRole('button', { name: 'Following', exact: true })).toBeVisible();
    await expect(followerPage.getByRole('button', { name: /Followers/ })).toContainText('1');
    await followerPage.getByRole('button', { name: 'Following', exact: true }).click();
    await expect(followerPage.getByRole('button', { name: 'Follow', exact: true })).toBeVisible();

    await followerPage.goto('/profile');
    await followerPage.getByLabel('Add your own').fill(customSkill);
    await followerPage.getByRole('button', { name: 'Add skill' }).click();
    await followerPage.getByRole('button', { name: 'Save profile' }).click();
    await expect(followerPage.getByText('Profile saved.')).toBeVisible({ timeout: 10000 });

    await followerPage.goto('/people');
    await followerPage.getByLabel('Skill').fill(customSkill);
    await expect(followerPage.getByRole('link', { name: followerName })).toBeVisible({ timeout: 10000 });

    await followerPage.goto('/teams/create');
    await followerPage.getByLabel('Team name').fill(teamName);
    await followerPage
      .getByLabel('Description')
      .fill('A team created to verify custom skills on the team form.');
    await followerPage.getByLabel('Add your own').last().fill('Public Speaking E2E');
    await followerPage.getByRole('button', { name: 'Add skill' }).last().click();
    await followerPage.getByRole('button', { name: 'Create team' }).click();
    await followerPage.waitForURL(/\/teams\/[0-9a-f]{8}-[0-9a-f]{4}-/);
    await expect(followerPage.getByText('Public Speaking E2E')).toBeVisible();

    await followerPage.goto('/hackathons');
    await followerPage.getByLabel('City').selectOption('Berlin, Germany');
    await expect(followerPage.getByRole('heading', { name: 'GreenStack Climate Hack' })).toBeVisible({
      timeout: 10000,
    });
    await expect(followerPage.getByRole('heading', { name: 'FinPulse Fintech Sprint' })).toBeHidden();

    await followerPage.getByLabel('City').selectOption('');
    await followerPage.getByLabel('Search hackathons').fill('NovaHack');
    await expect(followerPage.getByRole('heading', { name: 'NovaHack 2027' })).toBeVisible({
      timeout: 10000,
    });
    await expect(followerPage.getByRole('heading', { name: 'GreenStack Climate Hack' })).toBeHidden();
  } finally {
    await followerContext.close();
    await targetContext.close();
  }
});
