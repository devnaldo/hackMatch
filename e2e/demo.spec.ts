import { test, expect, Page } from '@playwright/test';

const PASSWORD = 'Demo1234!';
const AISHA_EMAIL = 'aisha.rahman@hackmatch.dev';
const MARCUS_EMAIL = 'marcus.lee@example.com';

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

test('demo user can sign in and sign out', async ({ page }) => {
  await login(page, AISHA_EMAIL);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

  await page.getByRole('button', { name: /account menu/i }).click();
  await page.getByRole('menuitem', { name: /log out/i }).click();

  await expect(page).not.toHaveURL(/\/dashboard/);
  await expect(page.getByRole('link', { name: /sign in/i }).first()).toBeVisible();
});

test('guest sees public previews but must sign in for app pages', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /find your hackathon team/i })).toBeVisible();
  await expect(page.getByRole('link', { name: 'NovaHack 2027' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Teams', exact: true })).toHaveCount(0);

  await page.goto('/teams');
  await page.waitForURL(/\/login\?next=/);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

  await signIn(page, AISHA_EMAIL);
  await page.waitForURL('**/teams');
  await expect(page.getByRole('heading', { name: 'Teams' })).toBeVisible();
  expect(new URL(page.url()).searchParams.get('next')).toBeNull();
});

test('guest opens a hackathon by signing in and returns to its detail page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'NovaHack 2027' }).click();

  await page.waitForURL(/\/login\?next=/);
  await signIn(page, AISHA_EMAIL);
  await page.waitForURL(/\/hackathons\/[0-9a-f-]+/);
  await expect(page.getByRole('heading', { name: 'NovaHack 2027' })).toBeVisible();
  await expect(page.getByRole('link', { name: /find a team for this event/i })).toBeVisible();
});

test('theme toggle applies immediately and survives a reload', async ({ page }) => {
  await page.goto('/');
  const initial = await page.locator('html').getAttribute('data-theme');
  const toggle = page.locator('header').getByRole('button', { name: /switch to .* theme/i }).first();

  await toggle.click();
  const next = initial === 'dark' ? 'light' : 'dark';
  await expect(page.locator('html')).toHaveAttribute('data-theme', next);
  expect(await page.evaluate(() => localStorage.getItem('hackmatch-theme'))).toBe(next);

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', next);
});

test('member can create a team and land on its detail page', async ({ page }) => {
  const teamName = `E2E Crew ${Date.now()}`;

  await login(page, MARCUS_EMAIL);
  await page.goto('/teams/create');
  await page.getByLabel(/team name/i).fill(teamName);
  await page.getByLabel(/^description$/i).fill('A team created by the automated end-to-end suite for validation.');
  await page.getByRole('button', { name: /create team/i }).click();

  await page.waitForURL(/\/teams\/[0-9a-f]{8}-[0-9a-f]{4}-/);
  await expect(page.getByRole('heading', { name: teamName })).toBeVisible();
});

test('dashboard event pages and page-history controls work at mobile width', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await login(page, AISHA_EMAIL);
  await expect(page.getByRole('heading', { name: 'Ready to build, Aisha?' })).toBeVisible();
  await expect(page.getByText('Page 1 of 2')).toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await expect(page.locator('section[aria-labelledby="upcoming-events"]').getByRole('heading', { name: 'CivicGrid Open Data Jam' })).toBeVisible();
  await page.getByRole('button', { name: 'Previous' }).click();
  await expect(page.getByText('Page 1 of 2')).toBeVisible();

  await page.getByRole('link', { name: /explore teams/i }).click();
  await expect(page).toHaveURL(/\/teams$/);
  await page.getByRole('button', { name: 'Go back' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.getByRole('button', { name: 'Go forward' }).click();
  await expect(page).toHaveURL(/\/teams$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('core journey: sign up, host a team, request to join, accept', async ({ browser }) => {
  const stamp = Date.now();
  const teamName = `Journey Team ${stamp}`;
  const leaderName = `Leader ${stamp}`;
  const applicantName = `Applicant ${stamp}`;
  const leaderEmail = `leader-${stamp}@example.com`;
  const applicantEmail = `applicant-${stamp}@example.com`;

  const leaderContext = await browser.newContext();
  const applicantContext = await browser.newContext();
  const leaderPage = await leaderContext.newPage();
  const applicantPage = await applicantContext.newPage();

  try {
    await register(leaderPage, leaderName, leaderEmail);
    await leaderPage.goto('/teams/create');
    await leaderPage.getByLabel(/team name/i).fill(teamName);
    await leaderPage.getByLabel(/^description$/i).fill('A team built during the end-to-end core journey test.');
    await leaderPage.getByRole('button', { name: /create team/i }).click();
    await leaderPage.waitForURL(/\/teams\/[0-9a-f]{8}-[0-9a-f]{4}-/);
    const teamUrl = leaderPage.url();

    await register(applicantPage, applicantName, applicantEmail);
    await applicantPage.goto('/teams');
    await applicantPage.getByLabel(/search teams/i).fill(teamName);
    await applicantPage.getByRole('link', { name: teamName }).click();
    await applicantPage.getByLabel(/message to the leader/i).fill('I can help with the backend.');
    await applicantPage.getByRole('button', { name: /send join request/i }).click();
    await expect(applicantPage.getByText(/join request sent to the team leader/i)).toBeVisible();

    await leaderPage.goto('/dashboard');
    await expect(leaderPage.getByText(applicantName)).toBeVisible();
    await leaderPage.getByRole('button', { name: /^accept$/i }).click();
    await expect(leaderPage.getByText(applicantName)).toBeHidden();

    await leaderPage.goto(teamUrl);
    await expect(leaderPage.getByText(applicantName)).toBeVisible();
  } finally {
    await leaderContext.close();
    await applicantContext.close();
  }
});
