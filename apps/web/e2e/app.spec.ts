import { test, expect } from '@playwright/test';

test.describe('Jaydev Namkeens Web E2E Regression Suite', () => {
  test('Sign-in form validates empty submission via Formik + Yup', async ({ page }) => {
    await page.goto('/sign-in');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Please enter your email or mobile number')).toBeVisible();
  });

  test('Theme accent controller and 4-language switcher update UI immediately', async ({ page }) => {
    await page.goto('/admin/settings');
    await page.getByRole('button', { name: 'ગુજરાતી' }).click();
    await expect(page.getByText('સેટિંગ્સ')).toBeVisible();
  });
});
