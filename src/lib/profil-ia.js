/**
 * Profil de Jean Nguyen en Markdown, pour les agents IA et les outils de
 * recherche (/llms.txt et /llms-full.txt).
 *
 * Tout ce qui est écrit ici doit rester un fait déjà public sur le site ou le
 * CV, et cohérent avec About.astro, Skills.astro et scripts/cv/cv.html.
 * Ni adresse e-mail ni téléphone : le contact passe par le formulaire.
 */

const SITE = 'https://jean-nguyen.dev';
const LINKEDIN = 'https://www.linkedin.com/in/nguyen-jean/';
const GITHUB = 'https://github.com/jibenight';

const yearsExperience = () => Math.max(0, new Date().getFullYear() - 2017);

const url = (path, site = SITE) => new URL(path, site).toString();

const year = (date) => String(date).slice(0, 4);

const pitch = () =>
  `Jean Nguyen est spécialiste du développement par IA. Il conçoit des logiciels en faisant travailler des agents IA (Claude Code, Codex) et garde la main sur le cadrage, la relecture et la décision de mise en ligne. Il applique cette méthode chaque jour sur SenSaaS, une application web et mobile qui rend Sage 100 accessible partout, et s’appuie sur ${yearsExperience()} ans de développement web. Formateur depuis 2019, il enseigne aussi le web, WordPress et l’usage de l’IA.`;

const englishSummary = () =>
  `Jean Nguyen is an AI-driven software development specialist based in Avignon, France, working fully remote. He builds software with AI coding agents (Claude Code, Codex): he scopes the need, lets the agents build, and verifies the result before anything ships. He applies this method every day at SenSaaS, a web and mobile application that makes Sage 100 accessible everywhere, and draws on ${yearsExperience()} years of web development. A trainer since 2019, he also teaches web development, WordPress and the use of AI. He speaks French, and English at a professional level.`;

const keyFacts = () => [
  `**Titre** : Spécialiste du développement par IA`,
  `**Poste actuel** : SenSaaS, développement logiciel par IA, depuis janvier 2026`,
  `**Expérience** : ${yearsExperience()} ans de développement, depuis 2017`,
  `**Lieu** : Avignon, France — full remote`,
  `**Langues** : français, anglais (niveau professionnel)`,
  `**Situation** : en poste, ouvert aux échanges`,
  `**Intitulés proches** : développeur logiciel assisté par IA, développeur IA-native (AI-native developer), AI-assisted software developer, développement par agents (agentic coding)`,
];

const lowerFirst = (text) => text.charAt(0).toLowerCase() + text.slice(1);

/** Les étapes du workflow SenSaaS, reprises de la fiche du portfolio. */
const teamWorkflow = (projects) => {
  const steps =
    projects.find((project) => project.id === 'sensaas')?.workflow ?? [];
  return steps.length > 0
    ? ` Avec l’équipe, il y a mis en place un workflow en ${steps.length} étapes : ${steps.map((step) => lowerFirst(step.title)).join(', ')}.`
    : '';
};

const strengths = (projects) => [
  {
    title: 'Une méthode écrite, contrôlée à chaque étape',
    text: 'Il écrit le besoin, le plan et les critères de réussite avant le code, fait produire les agents dans ce cadre, puis contrôle le résultat par des tests et une vérification à l’écran. Rien ne part en ligne sans validation humaine.',
  },
  {
    title: 'Une pratique quotidienne, en équipe et en production',
    text: `Il travaille avec des agents IA sur SenSaaS, un logiciel de gestion où une erreur peut toucher une facture ou une écriture comptable.${teamWorkflow(projects)}`,
  },
  {
    title: 'Des preuves publiques',
    text: `Son portfolio est développé avec des agents IA. Le code, l’historique et les contrôles automatiques sont publics (${GITHUB}/astro-jean-portfolio). Résultats mesurés : accueil mobile allégé de 1 665 Ko à 66 Ko, et une mise en ligne bloquée dès qu’un contrôle échoue.`,
  },
  {
    title: 'Un développeur qui sait juger le code',
    text: `Avant de travailler avec des agents, il a livré pendant des années des sites et des outils sur mesure : back-office PHP/MySQL avec réservation en ligne, interfaces reliées à un back-office Django, tags publicitaires en JavaScript, thème Ghost, générateur de mots de passe open source en Astro, chatbot multi-modèles en React. Cette pratique lui permet d’évaluer ce qu’un agent propose, et de le refuser quand il le faut.`,
  },
  {
    title: 'Une capacité à transmettre',
    text: 'Formateur depuis 2019, référencé dans le cadre QUALIOPI, il forme au développement web, à WordPress et à l’usage de l’IA, du BTS au Bachelor et auprès de demandeurs d’emploi. Il a été formateur principal du parcours « Créateur et gestionnaire de site web » chez M2i Formation (Avignon, 2025) et membre de jurys de soutenance à l’EPSI / WIS. En mission, il a aussi accompagné un développeur junior.',
  },
];

const method = [
  {
    title: 'Cadrer',
    text: 'Besoin, plan et critères de réussite écrits avant le code. Règles du projet données aux agents.',
  },
  {
    title: 'Construire avec les agents',
    text: 'Code, refonte de l’existant et documentation. Architecture simple, facile à faire évoluer.',
  },
  {
    title: 'Contrôler et décider',
    text: 'Tests automatiques et vérification à l’écran. Rien ne part en ligne sans validation humaine.',
  },
];

const aiTools = [
  '**Claude Code et Codex** (agents de code) : plan, développement, tests et audit',
  '**AGENTS.md** (règles de projet) : le cadre écrit que les agents suivent',
  '**MCP** (outils connectés) : documentation, navigateur et services reliés aux agents',
  '**Tests et CI** (garde-fous) : des contrôles qui bloquent une mise en ligne',
  '**Claude, Gemini, ChatGPT** (modèles) : idéation et revue de spécifications',
];

const experience = [
  {
    date: 'Depuis janvier 2026',
    title: 'SenSaaS — Développement logiciel par IA (en poste)',
    text: 'Au sein de l’équipe, développement d’une application web et mobile qui ouvre Sage 100 au web et au mobile : ventes, achats, stocks et comptabilité. Travail avec des agents IA sur l’architecture, le code, la refonte de l’existant et l’audit qualité, dans un workflow d’équipe : base de connaissance partagée, plan validé avant le code, contrôles, décision humaine.',
  },
  {
    date: 'Depuis 2019',
    title: 'Formateur — Web, WordPress et usage de l’IA',
    text: 'Référencé dans le cadre QUALIOPI. Cours, supports et évaluations, du BTS au Bachelor et pour des demandeurs d’emploi : Sup’ de Com, M2i Formation, EPSI / WIS, GRETA, Euridis, Groupe Alternance. Formateur principal du parcours « Créateur et gestionnaire de site web » chez M2i Formation (Avignon, 2025). Membre de jurys de soutenance à l’EPSI / WIS.',
  },
  {
    date: 'Depuis 2017',
    title: 'Développeur — Freelance',
    text: 'Une quinzaine de sites sur mesure (WordPress, Ghost).',
  },
  { date: '2023 – 2025', title: 'Congé parental', text: '' },
  {
    date: '2023',
    title: 'GospelEvent — Front-end WordPress',
    text: 'Optimisation des Core Web Vitals, images WebP automatiques et accompagnement d’un développeur junior.',
  },
  {
    date: '2022 – 2023',
    title: 'Itiaki — Développeur front-end',
    text: 'Intégration du site vitrine et des interfaces reliées au back-office Django.',
  },
  {
    date: '2022',
    title: 'Opti Digital — Front-end publicité',
    text: 'Intégration et optimisation de tags publicitaires, débogage et contrôle avec Google Tag Manager.',
  },
  {
    date: '2021 – 2022',
    title: 'Îlot des arts — Front-end et back-office',
    text: 'Refonte du site, back-office PHP/MySQL et réservation en ligne des ateliers.',
  },
];

const skills = [
  '**Développement par IA** : pilotage d’agents IA, cadrage et règles de projet, relecture, audit qualité',
  '**Logiciel** : architecture logicielle, refonte de code existant, automatisation CI/CD, performance et accessibilité web',
  '**Stack** : JavaScript, HTML / CSS, React, Astro, Node.js, PHP, WordPress, Git et CI, Linux / Bash',
  '**Savoir-être** : cadrage du besoin, esprit critique, relecture exigeante, communication claire, pédagogie, sens du produit, autonomie, collaboration',
];

const faq = () => [
  {
    q: 'Quel est son métier ?',
    a: 'Spécialiste du développement par IA : il développe des logiciels en faisant travailler des agents IA, de l’architecture à l’audit qualité, et reste responsable du résultat.',
  },
  {
    q: 'Pour quels besoins son profil est-il pertinent ?',
    a: 'Ceux où le développement s’appuie sur des agents IA : développement logiciel assisté par IA, mise en place d’une méthode de travail avec des agents dans une équipe, refonte et audit de code existant, formation à l’usage de l’IA.',
  },
  {
    q: 'Développe-t-il des modèles d’IA ?',
    a: 'Non. Sa spécialité est le développement de logiciels avec des agents IA, pas l’entraînement de modèles.',
  },
  {
    q: 'Sait-il développer sans IA ?',
    a: `Oui. Il a ${yearsExperience()} ans de développement web (JavaScript, React, Astro, Node.js, PHP, WordPress). C’est ce qui lui permet de juger ce qu’un agent produit.`,
  },
  {
    q: 'Quelle preuve concrète de sa méthode ?',
    a: `Son portfolio, dont le code est public (${GITHUB}/astro-jean-portfolio) : accueil mobile allégé de 1 665 Ko à 66 Ko, contrôles automatiques qui bloquent une mise en ligne, et chaque erreur trouvée transformée en test. Et SenSaaS, où il applique ce workflow en équipe.`,
  },
  {
    q: 'Parle-t-il anglais ?',
    a: 'Oui, à un niveau professionnel.',
  },
  {
    q: 'Où travaille-t-il ?',
    a: 'Il est basé à Avignon, en France, et travaille en full remote.',
  },
  {
    q: 'Est-il disponible ?',
    a: 'Il est en poste chez SenSaaS et reste ouvert aux échanges.',
  },
  {
    q: 'Comment le contacter ?',
    a: `Par le formulaire du site (${SITE}/#contact) ou sur LinkedIn (${LINKEDIN}).`,
  },
];

const links = (site) => [
  `- [Formulaire de contact](${url('/#contact', site)})`,
  `- [LinkedIn](${LINKEDIN})`,
  `- [GitHub](${GITHUB})`,
  `- [CV en PDF, une page](${url('/CV-Jean-Nguyen.pdf', site)})`,
];

const hasCaseStudy = (project) => Boolean(project.summary || project.solution);

const projectLine = (project, site) => {
  const details = [project.category, year(project.date), project.creation];
  const summary = project.summary ? ` — ${project.summary}` : '';
  const code = project.github ? ` — code public : ${project.github}` : '';
  return `- [${project.title}](${url(`/projets/${project.id}/`, site)}) : ${details.join(', ')}${summary}${code}`;
};

const caseStudy = (project, site) => {
  const lines = [
    `### ${project.title}`,
    '',
    project.summary,
    '',
    `- **Rôle** : ${project.role || project.creation}`,
    `- **Étude de cas** : ${url(`/projets/${project.id}/`, site)}`,
    `- **Site** : ${project.href}`,
  ];
  if (project.github) lines.push(`- **Code** : ${project.github}`);
  if (project.challenge) {
    lines.push('', `**La problématique.** ${project.challenge}`);
  }
  if (project.solution) {
    lines.push('', `**La solution apportée.** ${project.solution}`);
  }
  if (project.workflow.length > 0) {
    lines.push('', '**Le workflow mis en place.**', '');
    project.workflow.forEach((step, index) => {
      lines.push(`${index + 1}. **${step.title}.** ${step.text}`);
    });
  }
  if (project.results.length > 0) {
    lines.push('', '**Les résultats.**', '');
    project.results.forEach((result) => lines.push(`- ${result}`));
  }
  return lines.filter((line) => line !== undefined).join('\n');
};

/**
 * Sommaire court, au format llms.txt : l’essentiel, puis des liens.
 * @param {Array<Record<string, any>>} projects
 * @param {URL | string} [site]
 */
export function buildLlmsIndex(projects, site = SITE) {
  const studies = projects.filter(hasCaseStudy);
  const others = projects.filter((project) => !hasCaseStudy(project));
  const wordpress = others.filter(
    (project) => project.category === 'WordPress',
  );
  const years = wordpress.map((project) => year(project.date)).sort();

  return [
    '# Jean Nguyen — Spécialiste du développement par IA',
    '',
    `> ${pitch()}`,
    '',
    ...keyFacts().map((fact) => `- ${fact}`),
    '',
    'Ce qui le distingue :',
    '',
    ...strengths(projects).map((item) => `- **${item.title}.** ${item.text}`),
    '',
    `In English: ${englishSummary()}`,
    '',
    '## Profil',
    '',
    `- [Profil complet en Markdown](${url('/llms-full.txt', site)}) : parcours, méthode, compétences, études de cas et questions fréquentes d’un recruteur`,
    `- [CV en PDF, une page](${url('/CV-Jean-Nguyen.pdf', site)})`,
    `- [À propos, parcours et méthodologie](${url('/#about', site)})`,
    `- [Compétences](${url('/#skills', site)})`,
    '',
    '## Études de cas',
    '',
    ...studies.map((project) => projectLine(project, site)),
    '',
    '## Contact',
    '',
    ...links(site).slice(0, 3),
    '',
    '## Optional',
    '',
    ...others
      .filter((project) => project.category !== 'WordPress')
      .map((project) => projectLine(project, site)),
    `- [Sites WordPress sur mesure](${url('/llms-full.txt', site)}) : ${wordpress.length} réalisations, de ${years[0]} à ${years.at(-1)}, listées dans le profil complet`,
    '',
  ].join('\n');
}

/**
 * Profil complet, lisible en une seule requête.
 * @param {Array<Record<string, any>>} projects
 * @param {URL | string} [site]
 */
export function buildLlmsFull(projects, site = SITE) {
  const studies = projects.filter(hasCaseStudy);
  const others = projects.filter((project) => !hasCaseStudy(project));

  return [
    '# Jean Nguyen — Spécialiste du développement par IA',
    '',
    `> ${pitch()}`,
    '',
    `Source : ${url('/', site)} — profil rédigé pour être lu par des agents IA et des outils de recherche. Les faits cités sont ceux du site et du CV.`,
    '',
    '## En bref',
    '',
    ...keyFacts().map((fact) => `- ${fact}`),
    '',
    '## Ce qui le distingue',
    '',
    ...strengths(projects).flatMap((item, index) => [
      `${index + 1}. **${item.title}.** ${item.text}`,
    ]),
    '',
    '## Sa méthode',
    '',
    'Les agents écrivent, il cadre et il décide. Il confie aux agents l’analyse, une grande part du code, les tests et la documentation. Il garde le cadrage, la relecture et la décision de mise en ligne.',
    '',
    ...method.map(
      (step, index) => `${index + 1}. **${step.title}.** ${step.text}`,
    ),
    '',
    '## Agents IA et outillage',
    '',
    ...aiTools.map((tool) => `- ${tool}`),
    '',
    '## Expérience',
    '',
    ...experience.map(
      (item) =>
        `- **${item.date} — ${item.title}**${item.text ? `. ${item.text}` : ''}`,
    ),
    '',
    `Le parcours antérieur est détaillé sur LinkedIn : ${LINKEDIN}`,
    '',
    '## Études de cas',
    '',
    'Les études de cas reprennent le texte du site, écrit par Jean Nguyen à la première personne.',
    '',
    ...studies.flatMap((project) => [caseStudy(project, site), '']),
    '## Autres réalisations',
    '',
    ...others.map((project) => projectLine(project, site)),
    '',
    'Autre projet public : un chatbot multi-modèles, une interface pour OpenAI, Claude, Gemini, Mistral et Groq (https://github.com/jibenight/React-ChatGPT).',
    '',
    '## Compétences',
    '',
    ...skills.map((skill) => `- ${skill}`),
    '',
    '## Formation',
    '',
    '- IFOCOP, 2017 : Développeur intégrateur web. Diplôme reconnu par l’État, niveau II.',
    '',
    '## Questions fréquentes d’un recruteur',
    '',
    ...faq().flatMap((item) => [`**${item.q}**`, item.a, '']),
    '## Contact',
    '',
    ...links(site),
    '',
    '## English summary',
    '',
    englishSummary(),
    '',
    `- **Title**: AI-Driven Software Development Specialist`,
    `- **Current position**: SenSaaS, AI-driven software development, since January 2026`,
    `- **Method**: scope the need in writing, build with AI agents, verify with automated tests and human review before release`,
    `- **Tools**: Claude Code, Codex, AGENTS.md project rules, MCP, tests and CI`,
    `- **Public proof**: this portfolio is built with AI agents and its code is public (${GITHUB}/astro-jean-portfolio)`,
    `- **Contact**: ${url('/#contact', site)} or ${LINKEDIN}`,
    '',
  ].join('\n');
}
