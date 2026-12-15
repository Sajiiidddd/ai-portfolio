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
  await expect(page.getByRole('navigation', { name: 'Decks' }).locator('p').first()).not.toContainText('0/11');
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

test('spare parts are counted on the map, and remembered next time', async ({ page }) => {
  await page.goto('/rocket');
  const spares = page.locator('nav.map .spares'); // the map is inert until you are aboard
  await expect(spares).toContainText('0/10');
  await page.evaluate(() => localStorage.setItem('ship-log', JSON.stringify({ visits: 1, drops: 0, lastDrops: 0, pets: 0, parts: ['zenius', 'f1'] })));
  await page.reload();
  await expect(spares).toContainText('2/10');
});

test('the crew remember a visitor who comes back', async ({ page, context }) => {
  await page.goto('/rocket');
  await page.evaluate(() => localStorage.setItem('ship-log', JSON.stringify({ visits: 1, drops: 2, lastDrops: 0, pets: 0, parts: ['zenius'] })));
  const again = await context.newPage(); // a new tab is a new visit
  await again.goto('/rocket');
  await again.evaluate(() => scrollTo(0, innerHeight * 1.6 + 4));
  await expect(again.locator('p.sr[aria-live]')).toContainText('dropped him twice', { timeout: 15_000 });
  await expect(again.locator('p.sr[aria-live]')).toContainText('Nine parts', { timeout: 15_000 });
});

test('a visitor can sign the crew’s logbook', async ({ page }) => {
  const d = await deck(page, 'offduty'), book = d.locator('.logbook');
  await book.scrollIntoViewIfNeeded();
  await book.getByLabel('Your name').fill('Test pilot');
  await book.getByLabel('Leave a line before you go').fill('Smooth ride, great coffee.');
  await book.getByRole('button', { name: 'Sign the logbook' }).click();
  await expect(book.getByRole('status')).toContainText('Signed');
  await expect(book.locator('.entries')).toContainText('Test pilot Smooth ride, great coffee.');
  const list = await (await page.request.get('/api/guestbook')).json();
  expect(list[0]).toMatchObject({ name: 'Test pilot', text: 'Smooth ride, great coffee.' });
  expect((await page.request.post('/api/guestbook', { data: { text: 'x'.repeat(141) } })).status()).toBe(400);
});

test('the short version is one click away, and so is the way back', async ({ page }) => {
  await page.goto('/rocket');
  await page.getByRole('link', { name: 'In a hurry? Read this' }).click();
  await expect(page).toHaveURL(/\/brief$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('I take AI from an empty repo to production');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Contact', exact: true }).click();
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
  for (const title of [/show their sources/, /Which ones differ/, /I built one/, /lap by lap/, /paints the feeling/, /Every shirt like it/, /with the sound off/, /One of them wins/, /all in one place/, /Where it all began/, /A paper on stage/, /Where I/, /I write about/, /Got something to ship/, /After hours/]) {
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

test('a project’s story moves on a step as the page goes by, and any step can be picked', async ({ page }) => {
  await page.goto('/brief');
  const tale = page.locator('#samiksha .tale'), steps = tale.getByRole('button');
  await expect(steps).toHaveText(['In short', 'Where it started', 'What I built', 'How it works', 'What came out']);
  await steps.nth(3).click(); await expect(tale).toHaveAttribute('data-ch', '3'); await expect(steps.nth(3)).toHaveAttribute('aria-current', 'step');
  await page.evaluate(() => scrollBy(0, -innerHeight * 0.7)); await expect(tale).not.toHaveAttribute('data-ch', '3');
});

test('picking a tool shows the projects that used it, each a click from its story', async ({ page }) => {
  await page.goto('/brief');
  const word = page.locator('.fuel').getByRole('button', { name: 'MCP', exact: true }); await word.scrollIntoViewIfNeeded(); await word.click();
  const d = page.getByRole('dialog', { name: 'The toolkit' }), proof = d.locator('.proof-of'); await expect(proof).toContainText('MCP in my projects');
  await expect(proof.getByRole('button')).toHaveText([/Zendesk MCP Server/, /MCP Deep Researcher/]);
  await proof.getByRole('button', { name: /MCP Deep Researcher/ }).click(); const s = page.getByRole('dialog', { name: 'MCP Deep Researcher' }); await expect(s).toBeVisible();
  await expect(s.getByRole('link', { name: 'Read the paper' })).toHaveAttribute('href', /drive\.google\.com/);
});

test('the research scene leads to the paper and the patent, and the chapter bar jumps to it', async ({ page }) => {
  await page.goto('/brief');
  await page.getByRole('navigation', { name: 'Chapters' }).getByRole('link', { name: 'Research' }).click(); await expect(page).toHaveURL(/#research$/);
  const r = page.locator('#research'); await expect(r.getByRole('link', { name: 'Read the paper' })).toHaveAttribute('href', /drive\.google\.com/);
  await r.getByRole('button', { name: 'About the patent' }).click(); await expect(page.getByRole('dialog', { name: 'SAMIKSHA' })).toBeVisible();
});

test('Kaju stays quiet until the sound goes on, and then she sounds like a cat, never a reading voice', async ({ page }) => {
  test.slow(); // her set is one of the last to be built, and slow on a machine with no graphics card
  await page.addInitScript(() => { const w = window as unknown as { heard: number; read: string[] }; w.heard = 0; w.read = []; const make = BaseAudioContext.prototype.createOscillator; BaseAudioContext.prototype.createOscillator = function () { w.heard++; return make.call(this); }; speechSynthesis.speak = (u) => { w.read.push(u.text); }; });
  await page.goto('/brief'); const r = page.locator('#research'); await r.scrollIntoViewIfNeeded(); const heard = () => page.evaluate(() => (window as unknown as { heard: number; read: string[] }).heard), read = () => page.evaluate(() => (window as unknown as { heard: number; read: string[] }).read);
  await r.getByRole('button', { name: 'pet Kaju' }).click(); await page.waitForTimeout(300); expect(await heard()).toBe(0);
  await r.getByRole('button', { name: 'Turn the sound on' }).click(); await expect(r.getByRole('button', { name: 'Turn the sound off' })).toBeVisible(); await expect.poll(heard).toBeGreaterThan(0);
  const before = await heard(); await expect.poll(async () => { await r.getByRole('button', { name: 'pet Kaju' }).click(); await page.waitForTimeout(400); return heard(); }, { timeout: 75_000 }).toBeGreaterThan(before); /* once her set has been built, a stroke purrs */
  expect(await read()).toEqual([]); // and nothing of hers is read out
  await expect(page.locator('#after').getByRole('button', { name: 'Turn the sound off' })).toBeAttached(); // one switch for the whole page
});

test('the last scene lists the latest writing and the contact form', async ({ page }) => {
  await page.goto('/brief');
  const writing = page.locator('#writing'); await writing.scrollIntoViewIfNeeded();
  await expect(writing.getByRole('link', { name: 'All posts' })).toHaveAttribute('href', '/blogs');
  for (const a of await writing.locator('.posts a').all()) await expect(a).toHaveAttribute('href', /^\/blogs\/[\w-]+$/);
  for (const q of await writing.locator('.posts q').all()) expect((await q.textContent())?.length).toBeGreaterThan(20); // each post shows the line it opens with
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
