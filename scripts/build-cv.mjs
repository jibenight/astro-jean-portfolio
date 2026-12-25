// Génère les deux CV : public/CV-Jean-Nguyen.pdf à partir de scripts/cv/cv.html
// et public/CV-Jean-Nguyen-EN.pdf à partir de scripts/cv/cv.en.html.
// Usage : npm run cv
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const versions = [
  { source: './cv/cv.html', output: '../public/CV-Jean-Nguyen.pdf' },
  { source: './cv/cv.en.html', output: '../public/CV-Jean-Nguyen-EN.pdf' },
];

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const version of versions) {
    const output = fileURLToPath(new URL(version.output, import.meta.url));
    await page.goto(new URL(version.source, import.meta.url).href, {
      waitUntil: 'load',
    });
    await page.pdf({
      path: output,
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
    });
    console.log(`✓ CV généré : ${output}`);
  }
} finally {
  await browser.close();
}
