// Génère public/CV-Jean-Nguyen.pdf à partir de scripts/cv/cv.html.
// Usage : npm run cv
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const source = new URL('./cv/cv.html', import.meta.url);
const output = fileURLToPath(
  new URL('../public/CV-Jean-Nguyen.pdf', import.meta.url),
);

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(source.href, { waitUntil: 'load' });
  await page.pdf({
    path: output,
    format: 'A4',
    printBackground: true,
    preferCSSPageSize: true,
  });
  console.log(`✓ CV généré : ${output}`);
} finally {
  await browser.close();
}
