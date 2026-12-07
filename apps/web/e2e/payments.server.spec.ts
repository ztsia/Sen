import { expect, test, type Page } from '@playwright/test';
import { ownerSql } from './server.setup';

// Payments against the API and sen_test (B09, done-when 5): Wei Ming's preview seed books two payments from
// Touch 'n Go's notifications (their wordings are the fixture templates, seedTemplates), and sets one notification
// aside as skipped (it has no amount). Payments shows what was booked; a payment says what its bank said; Skipped
// lists what Sen set aside.

test.afterEach(() => ownerSql('truncate auth_rate_limit'));

async function signIn(page: Page) {
  await page.goto('/s/sign-in');
  await page.getByLabel('Your email').fill('weiming@example.com');
  await page.getByRole('button', { name: 'Send the code' }).click();
  await page.getByLabel('6-digit code').fill('123456');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).not.toHaveURL(/sign-in/, { timeout: 15_000 });
}

test('Payments lists what the notifications booked, a payment says what its bank said, and Skipped lists what Sen set aside', async ({
  page,
}) => {
  await signIn(page);

  // the two payments the seed's notifications booked, and no others: the list is the server's, not the scenario's
  await page.goto('/s/payments');
  await expect(page.getByText('2 payments', { exact: true })).toBeVisible({ timeout: 15_000 });
  // a name the bank sent in capitals is shown in title case (readableName)
  const paid = page.getByRole('button', { name: /aina binti rahim.*RM 25\.00/i });
  const received = page.getByRole('button', { name: /aina binti rahim.*plus RM 40\.00/i });
  await expect(paid).toBeVisible();
  await expect(received).toBeVisible();

  // a payment opens: what the bank said, with the notification's own words
  await paid.click();
  await expect(page).toHaveURL(/\/s\/txn\?id=/);
  await expect(page.getByText('What the bank said', { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('You have successfully transferred RM 25.00 to AINA BINTI RAHIM.')).toBeVisible();
  await expect(page.getByText("From TNG eWallet's notification")).toBeVisible();

  // back to the list, which still has both
  await page.goBack();
  await expect(page).toHaveURL(/\/s\/payments/);
  await expect(paid).toBeVisible();
  await expect(received).toBeVisible();

  // Skipped: the notification with no amount, which no template read
  await page.goto('/s/skipped');
  await expect(page.getByText('Security alert', { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Your eWallet PIN was changed. If this wasn’t you, call us.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'This was a payment' }).first()).toBeVisible();
});
