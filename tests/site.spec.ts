import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('navigue entre les panneaux et respecte l’historique', async ({
  page,
}) => {
  await page.goto('/');

  await expect(
    page.getByRole('heading', {
      level: 1,
      name: /Je développe des logiciels avec des agents IA/,
    }),
  ).toBeVisible();
  await expect(page).toHaveTitle(
    'Jean Nguyen — Spécialiste du développement par IA',
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    /spécialiste du développement par IA/,
  );
  await expect(
    page.getByRole('button', { name: 'À propos de moi' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Voir mes projets' }).click();

  await expect(page.locator('#portfolio-wrapper')).toHaveAttribute(
    'aria-hidden',
    'false',
  );
  await expect(page).toHaveURL(/#portfolio$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('#home-wrapper')).toHaveAttribute(
    'aria-hidden',
    'false',
  );
});

test('laisse le glissement des panneaux aller à son terme', async ({
  page,
}) => {
  await page.goto('/');

  // L'animation du bouton de fermeture finit avant celle du panneau et ne doit
  // pas l'interrompre.
  const stillSliding = await page.evaluate(
    () =>
      new Promise<boolean>((resolve) => {
        const panel = document.getElementById('about-wrapper')!;
        panel.querySelector('.close')!.addEventListener('animationend', () => {
          window.setTimeout(
            () => resolve(panel.className.includes('slide-in')),
            0,
          );
        });
        document
          .querySelector<HTMLElement>('.nav-item[data-target="about"]')!
          .click();
      }),
  );
  expect(stillSliding).toBe(true);
  await expect(page.locator('#about-wrapper')).toHaveClass('panel active');

  // Une fermeture en plein glissement ne doit pas laisser de panneau affiché.
  await page.keyboard.press('Escape');
  await expect(page.locator('#home-wrapper')).toHaveClass('panel active');
  await page.evaluate(() => {
    document
      .querySelector<HTMLElement>('.nav-item[data-target="skills"]')!
      .click();
    window.setTimeout(
      () =>
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })),
      150,
    );
  });
  await expect(page.locator('#skills-wrapper')).toHaveClass('panel hidden');
  await expect(page.locator('#home-wrapper')).toHaveClass('panel active');
});

test('ne charge les ressources lourdes que lorsqu’elles servent', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.route('https://challenges.cloudflare.com/**', (route) =>
    route.abort(),
  );
  const hasVideo = () => requests.some((url) => url.includes('.mp4'));

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(hasVideo()).toBe(false);
  expect(requests.some((url) => url.includes('turnstile'))).toBe(false);

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/?desktop', { waitUntil: 'load' });
  await expect.poll(hasVideo).toBe(true);
});

test('affiche le menu hamburger sur mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const menuButton = page.getByRole('button', { name: 'Ouvrir le menu' });
  await expect(menuButton).toBeVisible();
  await expect(page.locator('.bg-video')).toBeHidden();
  // Le voile est fondu dans le fond : la photo reste la dernière couche.
  await expect(page.locator('#home')).toHaveCSS(
    'background-position',
    /20% 50%$/,
  );
  await menuButton.click();
  await expect(page.getByRole('button', { name: 'Portfolio' })).toBeVisible();
});

test('garde tout l’accueil accessible sur un téléphone', async ({ page }) => {
  const home = page.locator('#home');
  const cvLink = home.getByRole('link', { name: 'Télécharger mon CV' });
  const immersiveLink = home.getByRole('link', { name: 'Version immersive' });
  const lastMarker = home.locator('.kpis span').last();

  // Hauteur réellement visible sur un iPhone, barres du navigateur comprises.
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/');
  await expect(cvLink).toBeInViewport({ ratio: 1 });
  await expect(immersiveLink).toBeInViewport({ ratio: 1 });
  await expect(
    home.getByRole('link', { name: 'CV in English' }),
  ).toBeInViewport({ ratio: 1 });
  await expect(lastMarker).toBeInViewport({ ratio: 1 });

  // Avec une police plus large que celle d’un iPhone (Android, Linux), le
  // texte prend plus de lignes : l’accueil doit encore tenir sans défiler.
  await page.addStyleTag({
    content: '#home * { font-family: Verdana, sans-serif !important; }',
  });
  await expect(lastMarker).toBeInViewport({ ratio: 1 });
  await page.reload();

  // Sur un écran plus petit, l’accueil défile au lieu de couper son contenu.
  await page.setViewportSize({ width: 320, height: 568 });
  await lastMarker.scrollIntoViewIfNeeded();
  await expect(lastMarker).toBeInViewport({ ratio: 1 });
  expect(await home.evaluate((el) => el.scrollWidth > el.clientWidth + 1)).toBe(
    false,
  );

  // En paysage, les libellés du menu ne recouvrent plus le contenu.
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(
    page.getByRole('button', { name: 'Ouvrir le menu' }),
  ).toBeVisible();
  await expect(page.locator('#header-wrapper nav')).toBeHidden();
  await cvLink.scrollIntoViewIfNeeded();
  await expect(cvLink).toBeInViewport({ ratio: 1 });
});

test('ne déborde pas sur un petit téléphone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });

  for (const id of ['about', 'skills', 'portfolio', 'contact']) {
    await page.goto(`/#${id}`);
    const section = page.locator(`#${id}`);
    await expect(section).toBeVisible();
    expect(
      await section.evaluate((el) => el.scrollWidth > el.clientWidth + 1),
      `débordement horizontal dans #${id}`,
    ).toBe(false);
  }

  // Champs à 16 px au minimum, sinon iOS zoome à la saisie.
  await expect(page.locator('#contact input[name="email"]')).toHaveCSS(
    'font-size',
    '16px',
  );
});

test('présente le workflow sur l’étude de cas SenSaaS', async ({ page }) => {
  await page.goto('/projets/sensaas/');
  const workflow = page.locator('.workflow');
  await expect(
    workflow.getByRole('heading', {
      level: 2,
      name: 'Le workflow mis en place',
    }),
  ).toBeVisible();
  await expect(workflow.getByRole('listitem')).toHaveCount(6);
  await expect(
    workflow.getByRole('heading', { name: 'Un plan validé avant le code' }),
  ).toBeVisible();

  // Une étude de cas sans workflow n’affiche pas la section.
  await page.goto('/projets/get-password/');
  await expect(page.locator('.workflow')).toHaveCount(0);
});

test('rend une étude de cas et le sitemap', async ({ page, request }) => {
  await page.goto('/projets/get-password/');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Get-Password' }),
  ).toBeVisible();

  const heroImage = page.locator('.hero-image');
  const heroRatios = await heroImage.evaluate((image) => {
    const element = image as HTMLImageElement;
    const bounds = element.getBoundingClientRect();

    return {
      natural: element.naturalWidth / element.naturalHeight,
      rendered: bounds.width / bounds.height,
    };
  });
  expect(heroRatios.natural).toBeCloseTo(4 / 3, 1);
  expect(heroRatios.rendered).toBeCloseTo(heroRatios.natural, 2);

  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBeTruthy();
  await expect(sitemap.text()).resolves.toContain('/projets/get-password/');
});

test('expose le profil en Markdown pour les agents IA', async ({
  page,
  request,
}) => {
  const index = await request.get('/llms.txt');
  expect(index.ok()).toBeTruthy();
  expect(index.headers()['content-type']).toContain('text/plain');
  const indexText = await index.text();
  expect(indexText).toMatch(
    /^# Jean Nguyen — Spécialiste du développement par IA\n/,
  );
  expect(indexText).toContain('https://jean-nguyen.dev/llms-full.txt');
  expect(indexText).toContain('https://jean-nguyen.dev/projets/sensaas/');

  const full = await request.get('/llms-full.txt');
  expect(full.ok()).toBeTruthy();
  const fullText = await full.text();
  expect(fullText).toContain('## Questions fréquentes d’un recruteur');
  expect(fullText).toContain('Un plan validé avant le code');
  expect(fullText).toContain('## English summary');

  const english = await request.get('/en/llms.txt');
  expect(english.ok()).toBeTruthy();
  const englishText = await english.text();
  expect(englishText).toMatch(
    /^# Jean Nguyen — AI-Driven Software Development Specialist\n/,
  );
  expect(englishText).toContain('A plan approved before the code');
  expect(indexText).toContain('https://jean-nguyen.dev/en/llms.txt');
  // Les deux langues décrivent les mêmes projets, étapes et résultats.
  const structure = (text: string) => ({
    projets: new Set(text.match(/\/(?:projets|projects)\/[\w-]+\//g)).size,
    etudes: text.match(/^### /gm)?.length,
    etapes: text.match(/^\d+\. \*\*/gm)?.length,
    puces: text.match(/^- /gm)?.length,
    questions: text.match(/^\*\*[^*]+\?\*\*$/gm)?.length,
  });
  const frenchStructure = structure(fullText);
  // La liste de contacts française cite les deux CV, l’anglaise un seul.
  expect(structure(englishText)).toEqual({
    ...frenchStructure,
    puces: (frenchStructure.puces ?? 0) - 1,
  });

  for (const text of [indexText, fullText, englishText]) {
    // Le positionnement et la règle de contact valent aussi pour les machines.
    expect(text).not.toMatch(/développeur web/i);
    expect(text).not.toMatch(/[\w.-]+@[\w-]+\.[a-z]{2,}/i);
    expect(text).not.toMatch(/(?:\+33|\b0)\s?[1-9](?:[\s.]?\d{2}){4}/);
  }

  // Chaque page annonce le profil aux agents, et les données structurées
  // décrivent la même personne.
  await page.goto('/');
  await expect(
    page.locator('link[rel="alternate"][type="text/markdown"]'),
  ).toHaveAttribute('href', '/llms-full.txt');
  const person = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ??
      '{}',
  );
  expect(person.jobTitle).toBe('Spécialiste du développement par IA');
  expect(person.worksFor.name).toBe('SenSaaS');
  expect(person.sameAs).toContain('https://www.linkedin.com/in/nguyen-jean/');

  const robots = await request.get('/robots.txt');
  await expect(robots.text()).resolves.toContain('/llms.txt');
});

test('présente SenSaaS en tête du portfolio', async ({ page }) => {
  await page.goto('/#portfolio');

  const featured = page.locator('.featured-project');
  await expect(featured).toHaveCount(4);
  // Les projets menés avec des agents IA précèdent les autres.
  await expect(featured.locator('h4')).toHaveText([
    'SenSaaS',
    'Ce portfolio',
    'get-password',
    'Tuktuk World Tour',
  ]);
  await expect(
    featured.first().getByRole('heading', { level: 4, name: 'SenSaaS' }),
  ).toBeVisible();
  await featured
    .first()
    .getByRole('link', { name: /Voir l’étude de cas/ })
    .click();

  await expect(page).toHaveURL(/\/projets\/sensaas\/$/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'SenSaaS' }),
  ).toBeVisible();
  // Aucune technologie n'est renseignée : la section vide ne s'affiche pas.
  await expect(page.locator('.tech-list')).toHaveCount(0);
});

test('garde le portfolio ouvert sur un lien interne', async ({ page }) => {
  await page.goto('/#portfolio');
  const panel = page.locator('#portfolio-wrapper');
  await expect(panel).toHaveClass('panel active');

  await page.getByRole('link', { name: /Découvrir les projets/ }).click();
  await expect(page).toHaveURL(/#selected-work$/);
  await expect(page.locator('#selected-work-title')).toBeInViewport();
  await expect(panel).toHaveClass('panel active');
  await expect(page.locator('#home-wrapper')).toHaveClass('panel hidden');

  // Le lien direct ouvre aussi le portfolio, au bon endroit.
  await page.goto('/design-system/');
  await page.goto('/#selected-work');
  await expect(panel).toHaveClass('panel active');
  await expect(page.locator('#selected-work-title')).toBeInViewport();
});

test('fait apparaître les contenus sans jamais les laisser masqués', async ({
  page,
}) => {
  await page.goto('/#skills');
  const revealed = page.locator('#skills [data-reveal]').first();
  await expect(revealed).toHaveClass(/is-in/);
  await expect(revealed).toHaveCSS('opacity', '1');

  // Avec moins d’animations, rien n’est masqué en attendant le défilement.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/projets/sensaas/');
  const blocks = page.locator('[data-reveal]');
  expect(await blocks.count()).toBeGreaterThan(0);
  for (const block of await blocks.all()) {
    await expect(block).not.toHaveClass(/liquid-reveal/);
    await expect(block).toHaveCSS('opacity', '1');
  }
});

test('propose le CV en téléchargement', async ({ page, request }) => {
  // Le bouton existe sur l’accueil et dans le panneau « À propos ».
  for (const [url, section] of [
    ['/', '#home'],
    ['/#about', '#about'],
  ]) {
    await page.goto(url);
    const link = page
      .locator(section)
      .getByRole('link', { name: 'Télécharger mon CV' });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', '/CV-Jean-Nguyen.pdf');

    const english = page
      .locator(section)
      .getByRole('link', { name: 'CV in English' });
    await expect(english).toBeVisible();
    await expect(english).toHaveAttribute('href', '/CV-Jean-Nguyen-EN.pdf');
    await expect(english).toHaveAttribute('lang', 'en');
  }

  for (const file of ['/CV-Jean-Nguyen.pdf', '/CV-Jean-Nguyen-EN.pdf']) {
    const cv = await request.get(file);
    expect(cv.ok()).toBeTruthy();
    expect(cv.headers()['content-type']).toContain('application/pdf');
  }
});

test('filtre le portfolio et conserve son accessibilité', async ({ page }) => {
  await page.goto('/#portfolio');

  await expect(
    page.getByRole('heading', {
      level: 2,
      name: /Des agents IA, au service de vrais produits/,
    }),
  ).toBeVisible();

  const featuredImage = page.locator('.featured-visual img').first();
  // L’image est chargée à la demande, et le filtre la masque ensuite : sans
  // cette attente, sa taille peut encore valoir zéro.
  await featuredImage.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      featuredImage.evaluate(
        (image) => (image as HTMLImageElement).naturalWidth,
      ),
    )
    .toBeGreaterThan(0);
  const wordpressFilter = page.getByRole('button', {
    name: 'WordPress',
    exact: true,
  });
  await wordpressFilter.click();
  await expect(wordpressFilter).toHaveAttribute('aria-pressed', 'true');

  const visibleProjects = page.locator(
    '#portfolio [data-project-card]:visible',
  );
  expect(await visibleProjects.count()).toBeGreaterThan(0);
  await expect
    .poll(() =>
      visibleProjects.evaluateAll((projects) =>
        projects.every(
          (project) => project.getAttribute('data-category') === 'WordPress',
        ),
      ),
    )
    .toBe(true);

  const featuredMedia = await featuredImage.evaluate((image) => {
    const element = image as HTMLImageElement;

    return {
      naturalRatio: element.naturalWidth / element.naturalHeight,
      objectFit: getComputedStyle(element).objectFit,
    };
  });
  expect(featuredMedia.naturalRatio).toBeCloseTo(4 / 3, 1);
  expect(featuredMedia.objectFit).toBe('cover');

  const results = await new AxeBuilder({ page })
    .include('#portfolio')
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();
  const severeViolations = results.violations.filter(({ impact }) =>
    ['critical', 'serious'].includes(impact ?? ''),
  );

  expect(severeViolations).toEqual([]);
});

test('harmonise les panneaux éditoriaux sans régression accessible', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });

  const panels = [
    { id: 'about', heading: /Des agents IA, une décision humaine/ },
    { id: 'skills', heading: /Faire travailler l’IA, c’est un métier/ },
    { id: 'contact', heading: /Parlons de votre prochain projet/ },
  ];

  for (const panel of panels) {
    await page.goto(`/#${panel.id}`);

    const section = page.locator(`#${panel.id}`);
    await expect(page.locator(`#${panel.id}-wrapper`)).toHaveAttribute(
      'aria-hidden',
      'false',
    );
    await expect(
      page.getByRole('heading', { level: 2, name: panel.heading }),
    ).toBeVisible();

    const hasHorizontalOverflow = await section.evaluate(
      (element) => element.scrollWidth > element.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);

    const results = await new AxeBuilder({ page })
      .include(`#${panel.id}`)
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    const severeViolations = results.violations.filter(({ impact }) =>
      ['critical', 'serious'].includes(impact ?? ''),
    );

    expect(severeViolations).toEqual([]);
  }
});

test('garde les textes des cartes de compétences lisibles', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#skills');
  await expect(page.locator('#skills-wrapper')).toHaveAttribute(
    'aria-hidden',
    'false',
  );

  // axe ne signale pas un texte de la même couleur que son fond.
  const cards = page.locator('#skills .skills-grid .card');
  await expect(cards).toHaveCount(4);
  const unreadable = await cards.evaluateAll((elements) =>
    elements.flatMap((card) => {
      const background = getComputedStyle(card).backgroundColor;
      return [...card.querySelectorAll('h3, strong, .pill-info span')]
        .filter((text) => getComputedStyle(text).color === background)
        .map((text) => text.textContent?.trim());
    }),
  );
  expect(unreadable).toEqual([]);
});

test('documente le design system et ses composants', async ({ page }) => {
  await page.goto('/design-system/');

  await expect(
    page.getByRole('heading', {
      level: 1,
      name: /Clair par défaut. Expressif quand il faut./,
    }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    'noindex, nofollow',
  );
  await expect(page.locator('.color-card')).toHaveCount(11);
  await expect(
    page.getByRole('button', { name: /Action principale/ }),
  ).toBeVisible();

  await page.locator('.color-card').first().click();
  await expect(page.locator('.copy-status')).not.toBeEmpty();

  const results = await new AxeBuilder({ page })
    .include('.design-system')
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();
  const severeViolations = results.violations.filter(({ impact }) =>
    ['critical', 'serious'].includes(impact ?? ''),
  );

  expect(severeViolations).toEqual([]);
});

test('propose une version immersive sans alourdir le site', async ({
  page,
}) => {
  // La bibliothèque 3D ne doit être chargée que sur la page immersive.
  const scripts: string[] = [];
  page.on('response', (response) => {
    if (response.request().resourceType() === 'script') {
      scripts.push(response.url());
    }
  });
  await page.goto('/');
  await expect(page.locator('#home h1')).toBeVisible();
  expect(scripts.filter((url) => /three|univers/.test(url))).toEqual([]);

  // L’accueil mène à la version immersive.
  await expect(
    page.locator('#home').getByRole('link', { name: 'Version immersive 3D' }),
  ).toHaveAttribute('href', '/univers/');

  await page.goto('/univers/');
  const univers = page.locator('#univers');
  await expect(
    page.getByRole('heading', { name: 'Je dirige des agents IA.' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Aller à l’essentiel' }),
  ).toHaveAttribute('href', '/');
  await expect(univers).toHaveAttribute('data-webgl', /on|off/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    /noindex/,
  );

  // Le parcours passe par quatre étapes ; chacune renvoie vers sa rubrique.
  // Sans 3D, les quatre cartes sont affichées l’une sous l’autre.
  const immersive = (await univers.getAttribute('data-webgl')) === 'on';
  const stages = [
    {
      key: 'about',
      step: 'À propos',
      link: 'Lire mon parcours',
      href: '/#about',
    },
    {
      key: 'portfolio',
      step: 'Portfolio',
      link: 'Voir tous les projets',
      href: '/#portfolio',
    },
    {
      key: 'skills',
      step: 'Compétences',
      link: 'Voir mes compétences',
      href: '/#skills',
    },
    {
      key: 'contact',
      step: 'Contact',
      link: 'Présenter mon projet',
      href: '/#contact',
    },
  ];

  for (const stage of stages) {
    if (immersive) {
      // Au clavier : en développement, la barre d’outils d’Astro recouvre
      // les pastilles et intercepte le clic.
      await page.getByRole('button', { name: stage.step, exact: true }).focus();
      await page.keyboard.press('Enter');
      await expect(univers).toHaveAttribute('data-stage', stage.key);
    }
    const link = page.getByRole('link', { name: stage.link });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', stage.href);

    // L’étape « Portfolio » cite les projets à la une.
    if (stage.key === 'portfolio') {
      await expect(page.getByRole('link', { name: 'SenSaaS' })).toHaveAttribute(
        'href',
        '/projets/sensaas/',
      );
    }
  }

  // Le bas de la page correspond à la dernière étape.
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  if (immersive) {
    await expect(univers).toHaveAttribute('data-stage', 'contact');
  }
});

test('revient à la version immersive en fermant une rubrique ouverte depuis elle', async ({
  page,
}) => {
  // Sans le fondu entre pages : Chromium sans écran cesse de produire des
  // images après lui, et les clics attendraient sans fin.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/univers/');
  const univers = page.locator('#univers');
  await expect(univers).toHaveAttribute('data-webgl', /on|off/);
  const immersive = (await univers.getAttribute('data-webgl')) === 'on';

  if (immersive) {
    await page
      .getByRole('button', { name: 'Compétences', exact: true })
      .focus();
    await page.keyboard.press('Enter');
    await expect(univers).toHaveAttribute('data-stage', 'skills');
  }
  await page.getByRole('link', { name: 'Voir mes compétences' }).click();
  await expect(page).toHaveURL(/\/#skills$/);
  const skills = page.locator('#skills-wrapper');
  await expect(skills).toHaveClass(/active/);

  // Fermer la rubrique ramène à l’étape quittée, pas à l’accueil classique.
  await skills.getByRole('button', { name: 'Fermer la section' }).click();
  await expect(page).toHaveURL(/\/univers\/$/);
  if (immersive) {
    await expect(page.locator('#univers')).toHaveAttribute(
      'data-stage',
      'skills',
    );
  } else {
    await expect(page.locator('[data-card="skills"]')).toBeInViewport();
  }

  // Arrivé par « Aller à l’essentiel », le visiteur reste sur le site
  // classique quand il ferme une rubrique.
  await page.getByRole('link', { name: 'Aller à l’essentiel' }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.locator('#home [data-target="contact"]').click();
  await expect(page.locator('#contact-wrapper')).toHaveClass(/active/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#home-wrapper')).toHaveClass(/active/);
  await expect(page).toHaveURL(/\/$/);
});

test('ne présente aucune violation d’accessibilité grave', async ({ page }) => {
  await page.goto('/');
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();
  const severeViolations = results.violations.filter(({ impact }) =>
    ['critical', 'serious'].includes(impact ?? ''),
  );

  expect(severeViolations).toEqual([]);
});

test('propose le site en anglais, page par page', async ({ page, request }) => {
  // Sans le fondu entre pages : voir AGENTS.md, « Headless Chromium ».
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('.lang-corner').getByRole('link', { name: 'EN' }).click();
  await expect(page).toHaveURL(/\/en\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle(
    'Jean Nguyen — AI-Driven Software Development Specialist',
  );
  await expect(
    page.getByRole('heading', { level: 1, name: /I build software/ }),
  ).toBeVisible();
  await expect(
    page.locator('#home').getByRole('link', { name: 'Download my CV' }),
  ).toHaveAttribute('href', '/CV-Jean-Nguyen-EN.pdf');
  await expect(
    page.locator('link[rel="alternate"][type="text/markdown"]'),
  ).toHaveAttribute('href', '/en/llms.txt');

  // La navigation et les titres suivent la langue.
  await page.getByRole('button', { name: 'About me' }).click();
  await expect(page).toHaveTitle('About — Jean Nguyen');
  await expect(
    page.getByRole('button', { name: 'Close this section' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).toHaveTitle(
    'Jean Nguyen — AI-Driven Software Development Specialist',
  );

  // Le filtre et l’étude de cas restent en anglais.
  await page.goto('/en/#portfolio');
  await page.getByRole('button', { name: 'AI agents', exact: true }).click();
  await expect(page.locator('.filter-status')).toHaveText('2 projects shown');
  await page
    .getByRole('link', { name: /View the case study/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/en\/projects\/sensaas\/$/);
  await expect(
    page.getByRole('heading', { name: 'A plan approved before the code' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Back to the portfolio' }),
  ).toHaveAttribute('href', '/en/#portfolio');

  // Le sélecteur mène à la même étude de cas dans l’autre langue.
  await page.getByRole('link', { name: 'FR — Version française' }).click();
  await expect(page).toHaveURL(/\/projets\/sensaas\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');

  // Chaque page annonce aux moteurs de recherche ses deux versions.
  for (const [french, english] of [
    ['/', '/en/'],
    ['/projets/sensaas/', '/en/projects/sensaas/'],
  ]) {
    for (const url of [french, english]) {
      await page.goto(url);
      const alternate = (language: string) =>
        page.locator(`link[rel="alternate"][hreflang="${language}"]`);
      await expect(alternate('fr')).toHaveAttribute(
        'href',
        `https://jean-nguyen.dev${french}`,
      );
      await expect(alternate('en')).toHaveAttribute(
        'href',
        `https://jean-nguyen.dev${english}`,
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `https://jean-nguyen.dev${url}`,
      );
    }
  }
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('https://jean-nguyen.dev/en/</loc>');
  expect(sitemap).toContain('/en/projects/sensaas/');
});

test('tient en anglais sur un téléphone, sans défaut d’accessibilité', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/en/');
  const home = page.locator('#home');
  await expect(
    home.getByRole('link', { name: 'Version française' }),
  ).toBeInViewport({ ratio: 1 });
  await expect(home.locator('.kpis span').last()).toBeInViewport({ ratio: 1 });

  // Le menu propose aussi le choix de la langue.
  await page.getByRole('button', { name: 'Open the menu' }).click();
  await expect(
    page.locator('.lang-menu').getByRole('link', { name: /Version française/ }),
  ).toBeVisible();

  for (const id of ['home', 'about', 'skills', 'portfolio', 'contact']) {
    await page.goto('/design-system/');
    await page.goto(id === 'home' ? '/en/' : `/en/#${id}`);
    const section = page.locator(`#${id}`);
    await expect(section).toBeVisible();
    expect(
      await section.evaluate((el) => el.scrollWidth > el.clientWidth + 1),
      `débordement horizontal dans #${id}`,
    ).toBe(false);
    // Aucun texte français oublié : ces mots n’existent pas en anglais.
    const text = (await section.innerText()).replace(
      /Version française|CV en français|Îlot des arts/gi,
      '',
    );
    expect(text).not.toMatch(
      /(?<![\p{L}’])(?:avec|les|des|une|pour|dans|projets|développement)(?!\p{L})/iu,
    );

    const results = await new AxeBuilder({ page })
      .include(`#${id}`)
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    expect(
      results.violations.filter(({ impact }) =>
        ['critical', 'serious'].includes(impact ?? ''),
      ),
    ).toEqual([]);
  }
});

test('envoie le formulaire anglais et traduit les erreurs', async ({
  page,
}) => {
  await page.route('https://challenges.cloudflare.com/**', (route) =>
    route.abort(),
  );
  // Aucun message ne part : l’API est simulée.
  let status = 429;
  let sent: Record<string, string> = {};
  await page.route('**/api/contact', (route) => {
    if (route.request().method() === 'POST') {
      sent = route.request().postDataJSON();
    }
    return route.fulfill({
      status,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': '*',
      },
      json: status === 200 ? { status: 'ok' } : { error: 'Erreur française.' },
    });
  });

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/#contact');
  await page.getByLabel('Full name').fill('Test Person');
  await page.locator('#contact input[name="email"]').fill('test@example.com');
  await page.getByLabel('Project type').selectOption('Web application');
  await page.locator('#contact textarea').fill('A short test message.');
  const send = page.getByRole('button', { name: 'Send the message' });

  const result = page.getByRole('dialog');
  await send.click();
  await expect(result).toContainText('Message not sent');
  await expect(result).toContainText(
    'Too many messages sent. Please try again in a minute.',
  );
  await result.getByRole('button', { name: 'Close' }).click();
  // L’API n’accepte que les types de projet en français.
  expect(sent.projectType).toBe('Application web');

  status = 200;
  await send.click();
  await expect(result).toContainText('Message sent, thank you!');
});

test('montre le résultat de l’envoi à l’écran, sans remonter la page', async ({
  page,
}) => {
  await page.route('https://challenges.cloudflare.com/**', (route) =>
    route.abort(),
  );
  // Aucun message ne part : l’API est simulée.
  let reachable = false;
  await page.route('**/api/contact', (route) =>
    reachable
      ? route.fulfill({
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': '*',
          },
          json: { status: 'ok' },
        })
      : route.abort(),
  );

  await page.setViewportSize({ width: 390, height: 664 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#contact');
  await page.getByLabel('Nom complet').fill('Test Personne');
  await page.locator('#contact input[name="email"]').fill('test@example.com');
  await page.getByLabel('Type de projet').selectOption('Refonte');
  const message = page.locator('#contact textarea');
  await message.fill('Un court message de test.');
  const send = page.getByRole('button', { name: 'Envoyer le message' });
  const result = page.getByRole('dialog');

  // Échec : la raison est en français et le texte saisi est conservé.
  await send.click();
  await expect(result).toBeInViewport({ ratio: 1 });
  await expect(result).toContainText('Message non envoyé');
  await expect(result).toContainText('Impossible d’envoyer le message');
  await page.keyboard.press('Escape');
  await expect(result).toBeHidden();
  // Échap ferme la fenêtre, pas la rubrique, et rend la main au bouton.
  await expect(page.locator('#contact-wrapper')).toHaveClass(/active/);
  await expect(send).toBeFocused();
  await expect(message).toHaveValue('Un court message de test.');

  reachable = true;
  await send.click();
  await expect(result).toBeInViewport({ ratio: 1 });
  await expect(result).toContainText('Message envoyé, merci !');
  const results = await new AxeBuilder({ page })
    .include('#contact-result')
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();
  expect(results.violations).toEqual([]);
  await result.getByRole('button', { name: 'Fermer' }).click();
  await expect(result).toBeHidden();
  await expect(message).toHaveValue('');
});
