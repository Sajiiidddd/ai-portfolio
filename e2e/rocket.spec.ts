import { test, expect, type Page } from '@playwright/test';

test.use({ viewport: { width: 1440, height: 900 } });
const deck = async (page: Page, id: string) => { await page.goto('/rocket'); const d = page.locator(`#${id}`); await d.scrollIntoViewIfNeeded(); return d; };

test('Zenius answers, and sending a searcher to sleep changes the sources', async ({ page }) => {
  const d = await deck(page, 'zenius');
  await d.getByRole('button', { name: /cat on board/ }).click();
  await expect(d.locator('.refs')).toContainText('The cat form', { timeout: 25_000 });
  await d.getByRole('button', { name: /^Rooty/ }).click();
  await expect(d.locator('.refs')).toContainText('Allergies on board', { timeout: 25_000 });
});

test('SAMIKSHA updates when a part is swapped', async ({ page }) => {
  const d = await deck(page, 'samiksha');
  await expect(d).toContainText('2 of 9 parts differ');
  const before = await d.locator('.answer').innerText();
  await d.getByRole('button', { name: 'Swap a random part' }).click();
  await expect(d.locator('.answer')).not.toHaveText(before);
});

test('you can climb in, walk Sajid to a machine with the keys, and use it', async ({ page }) => {
  await page.goto('/rocket');
  await page.getByRole('button', { name: 'Climb in' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome aboard' })).toBeInViewport({ timeout: 15_000 });
  await page.waitForTimeout(4500); // the zoom finishes and he steps out of the lift
  await page.keyboard.down('ArrowLeft');
  await expect(async () => { await page.keyboard.press('e'); await expect(page.getByRole('dialog', { name: 'Ask the crew' })).toBeVisible({ timeout: 100 }); }).toPass({ timeout: 15_000, intervals: [60] });
  await page.keyboard.up('ArrowLeft');
});

test('a deck wakes up when you reach it, and the map counts it', async ({ page }) => {
  const d = await deck(page, 'samiksha');
  await expect(d).toHaveClass(/ on/, { timeout: 10_000 });
  await expect(page.getByRole('navigation', { name: 'Decks' }).locator('p')).not.toContainText('0/11');
});

test('the off-duty deck works: coffee, the bike, the rig', async ({ page }) => {
  const d = await deck(page, 'offduty'), a = d.locator('.answer');
  await expect(d).toHaveClass(/ on/, { timeout: 10_000 });
  await d.getByRole('button', { name: 'Make a coffee' }).click();
  await expect(a).toContainText('Brew makes a coffee', { timeout: 15_000 });
  await d.getByRole('button', { name: 'Take the bike out' }).click();
  await expect(a).toContainText('Royal Enfield', { timeout: 15_000 });
  await d.getByRole('button', { name: 'Boot the rig' }).click();
  await expect(a).toContainText('The rig boots', { timeout: 15_000 });
});

test('the short version is one click away, and so is the way back', async ({ page }) => {
  await page.goto('/rocket');
  await page.getByRole('link', { name: 'In a hurry? Read this' }).click();
  await expect(page).toHaveURL(/\/brief$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('I take AI from an empty repo to production');
  await page.getByRole('link', { name: 'Contact', exact: true }).click();
  await page.getByRole('link', { name: 'Board the ship' }).click();
  await expect(page.getByRole('button', { name: 'Climb in' })).toBeVisible();
  await page.goBack(); // also after jumping to a section, which the browser keeps in its history
  await expect(page.getByRole('heading', { name: 'Got something to ship?' })).toBeAttached();
  await expect(page.locator('.film')).toBeVisible();
});

test('the short version lights its sets, and holds still when asked to', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/brief');
  await expect(page.locator('.film')).toHaveClass(/lit|flat/, { timeout: 30_000 });
  for (const title of [/show their sources/, /Which ones differ/, /I built one/, /lap by lap/, /paints the feeling/, /Every shirt like it/, /with the sound off/, /One of them wins/, /all in one place/, /Where it all began/, /Where I/, /I write about/, /Got something to ship/]) {
    const h = page.getByRole('heading', { name: title }); await h.scrollIntoViewIfNeeded(); await expect(h).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('each project opens its full story, with the proof, and closes again', async ({ page }) => {
  await page.goto('/brief');
  const more = page.locator('[data-set="7"]').getByRole('button', { name: 'The full story' }); await more.scrollIntoViewIfNeeded(); await more.click();
  const d = page.getByRole('dialog', { name: 'LipNet' }); await expect(d).toBeVisible();
  await expect(d.getByLabel('The proof').getByText('1,001', { exact: true })).toBeVisible(); await expect(d.getByRole('button', { name: 'Close' })).toBeFocused();
  await page.keyboard.press('Escape'); await expect(d).toBeHidden();
});

test('a project with no set of its own still has its story, and the stories lead on to each other', async ({ page }) => {
  await page.goto('/brief');
  const link = page.getByRole('button', { name: 'Sentiment Analysis' }); await link.scrollIntoViewIfNeeded(); await link.click();
  await expect(page.getByRole('dialog', { name: 'Sentiment Analysis' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Other projects' }).getByRole('button', { name: /Next/ }).click();
  await expect(page.getByRole('dialog', { name: 'MedLink' })).toBeVisible(); await expect(page.getByRole('button', { name: 'Close' })).toBeFocused();
});

test('every word in the toolkit opens the whole toolkit, with that word picked out and the certificates', async ({ page }) => {
  await page.goto('/brief');
  const word = page.locator('.fuel').getByRole('button', { name: 'Postgres', exact: true }); await word.scrollIntoViewIfNeeded(); await word.click();
  const d = page.getByRole('dialog', { name: 'The toolkit' }); await expect(d).toBeVisible();
  await expect(d.locator('.on')).toHaveText(['PostgreSQL']); await expect(d.getByRole('region', { name: 'Certificates' }).getByRole('link')).toHaveCount(13);
  await page.keyboard.press('Escape'); await expect(d).toBeHidden(); await expect(word).toBeFocused();
});

test('the last scene lists the latest writing and the contact form', async ({ page }) => {
  await page.goto('/brief');
  const writing = page.locator('#writing'); await writing.scrollIntoViewIfNeeded();
  await expect(writing.getByRole('link', { name: 'All posts' })).toHaveAttribute('href', '/blogs');
  for (const a of await writing.locator('.posts a').all()) await expect(a).toHaveAttribute('href', /^\/blogs\/[\w-]+$/);
  await expect(page.locator('#contact').getByRole('link', { name: 'Contact form' })).toHaveAttribute('href', '/contact');
});

test('the arcade machine can be played', async ({ page }) => {
  const d = await deck(page, 'fun');
  await d.getByRole('button', { name: 'Play it' }).click();
  await expect(d.locator('.score')).toContainText('Score');
});

test('the ship launches and comes home', async ({ page }) => {
  const d = await deck(page, 'contact');
  await d.getByRole('button', { name: 'Launch the ship' }).click();
  await d.getByRole('button', { name: 'Bring her home' }).click({ timeout: 40_000 });
  await expect(d.getByRole('button', { name: 'Launch the ship' })).toBeEnabled();
});

test('chat answers a question', async ({ page }) => {
  await page.route('**/api/ask', (r) => r.fulfill({ json: { answer: 'A test answer.' } }));
  await page.goto('/rocket');
  await page.getByRole('button', { name: 'Ask the crew', exact: true }).click();
  await page.getByLabel('Your question').fill('What is patented?');
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(page.getByText('A test answer.')).toBeVisible();
});

test('nothing sticks out sideways on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  for (const path of ['/rocket', '/brief']) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
  }
});

test('every page has a Rocket tab that opens the rocket', async ({ page }) => {
  for (const path of ['/', '/projects', '/blogs', '/toolkit', '/contact', '/recommendations']) {
    await page.goto(path);
    await expect(page.getByRole('link', { name: 'Rocket', exact: true }).first(), path).toHaveAttribute('href', '/rocket');
  }
  await page.getByRole('link', { name: 'Rocket', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Climb in' })).toBeVisible();
});
