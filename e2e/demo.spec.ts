import { test, expect, Page } from '@playwright/test';

const PASSWORD = 'Demo1234!';
const ADMIN_EMAIL = 'aisha.rahman@hackmatch.dev';
const PRIYA_EMAIL = 'priya.menon@example.com';
const MARCUS_EMAIL = 'marcus.lee@example.com';

async function login(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel(/email address/i).fill(email);
  await page.getByLabel(/^password$/i).fill(PASSWORD);
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.waitForURL('**/dashboard');
}

test('demo user can log in and log out', async ({ page }) => {
  await login(page, ADMIN_EMAIL);
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.getByRole('button', { name: /aisha/i }).click();
  await page.getByRole('button', { name: /log out/i }).click();
  await expect(page.getByRole('link', { name: /sign in/i })).toBeVisible();
  await expect(page).not.toHaveURL(/\/dashboard/);
});

test('visitor can browse hackathons and open a detail page', async ({ page }) => {
  await page.goto('/hackathons');
  await expect(page.getByRole('heading', { name: 'Browse Hackathons' })).toBeVisible();

  await page.getByRole('link', { name: 'NovaHack 2027' }).first().click();
  await page.waitForURL(/\/hackathons\/.+/);
  await expect(page.getByRole('heading', { name: 'NovaHack 2027' })).toBeVisible();
});

test('member can post a project idea', async ({ page }) => {
  const title = `E2E Idea ${Date.now()}`;

  await login(page, PRIYA_EMAIL);
  await page.goto('/ideas');
  await page.getByRole('button', { name: /pitch project brief/i }).click();

  await page.getByLabel(/project title/i).fill(title);
  await page.getByLabel(/brief description/i).fill('An automated end-to-end test idea with a realistic description.');
  await page.getByRole('button', { name: /post brief/i }).click();

  await expect(page.getByText(title)).toBeVisible();
});

test('member can create a team and land on its detail page', async ({ page }) => {
  const teamName = `E2E Crew ${Date.now()}`;

  await login(page, MARCUS_EMAIL);
  await page.goto('/teams/create');
  await page.getByLabel(/team name/i).fill(teamName);
  await page.getByLabel(/team description/i).fill('A team created by the automated end-to-end suite for validation.');
  await page.getByRole('button', { name: /create team/i }).click();

  await page.waitForURL(/\/teams\/.+/);
  await expect(page.getByRole('heading', { name: teamName })).toBeVisible();
});
