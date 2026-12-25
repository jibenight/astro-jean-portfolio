/**
 * Version anglaise du profil pour les agents IA (/en/llms.txt).
 *
 * Mêmes règles que profil-ia.js : des faits déjà publics, à la troisième
 * personne, sans adresse e-mail ni téléphone. Tout changement de fond dans
 * profil-ia.js, sensaas.md ou ce-portfolio.md se reporte ici.
 */
import {
  GITHUB,
  LINKEDIN,
  SITE,
  englishSummary,
  hasCaseStudy,
  url,
  year,
  yearsExperience,
} from './profil-ia.js';

const keyFacts = () => [
  '**Title**: AI-Driven Software Development Specialist',
  '**Current position**: SenSaaS, AI-driven software development, since January 2026',
  `**Experience**: ${yearsExperience()} years of development, since 2017`,
  '**Location**: Avignon, France — fully remote',
  '**Languages**: French, English (professional level)',
  '**Status**: employed, open to conversations',
  '**Related titles**: AI-native developer, AI-assisted software developer, agentic coding',
];

const strengths = [
  {
    title: 'A written method, checked at every step',
    text: 'He writes the need, the plan and the success criteria before the code, has the agents build within that frame, then verifies the result with tests and an on-screen check. Nothing goes live without human approval.',
  },
  {
    title: 'Daily practice, in a team and in production',
    text: 'He works with AI agents on SenSaaS, business management software where a mistake can affect an invoice or an accounting entry. With the team, he put in place a six-step workflow, described in the case study below.',
  },
  {
    title: 'Public evidence',
    text: `His portfolio is built with AI agents. The code, the history and the automated checks are public (${GITHUB}/astro-jean-portfolio). Measured results: mobile home page cut from 1,665 KB to 66 KB, and a release blocked as soon as a check fails.`,
  },
  {
    title: 'A developer who can judge code',
    text: 'Before working with agents, he spent years delivering custom websites and tools: a PHP/MySQL back office with online booking, interfaces connected to a Django back office, JavaScript advertising tags, a Ghost theme, an open-source password generator in Astro and a multi-model chatbot in React. That practice lets him assess what an agent proposes, and turn it down when needed.',
  },
  {
    title: 'An ability to teach',
    text: 'A trainer since 2019, registered under the French QUALIOPI quality framework, he teaches web development, WordPress and the use of AI, from two-year diplomas to bachelor’s level and to job seekers. He was lead trainer of the “Créateur et gestionnaire de site web” (website creator and manager) programme at M2i Formation (Avignon, 2025) and sat on defence juries at EPSI / WIS. He has also mentored a junior developer on an assignment.',
  },
];

const method = [
  '**Scope.** Need, plan and success criteria written before the code. Project rules given to the agents.',
  '**Build with the agents.** Code, refactoring of existing code and documentation. A simple architecture that is easy to evolve.',
  '**Verify and decide.** Automated tests and on-screen checks. Nothing goes live without human approval.',
];

const aiTools = [
  '**Claude Code and Codex** (coding agents): planning, development, tests and audits',
  '**AGENTS.md** (project rules): the written frame the agents follow',
  '**MCP** (connected tools): documentation, browser and services linked to the agents',
  '**Tests and CI** (safeguards): checks that block a release',
  '**Claude, Gemini, ChatGPT** (models): ideation and specification review',
];

const experience = [
  '**Since January 2026 — SenSaaS — AI-driven software development (current position)**. Within the team, development of a web and mobile application that opens up Sage 100 to the web and mobile: sales, purchasing, stock and accounting. Work with AI agents on architecture, code, refactoring of existing code and quality audits, in a team workflow: shared knowledge base, plan approved before the code, checks, human decision.',
  '**Since 2019 — Trainer — Web, WordPress and the use of AI**. Registered under the French QUALIOPI quality framework. Courses, materials and assessments, from two-year diplomas to bachelor’s level and for job seekers: Sup’ de Com, M2i Formation, EPSI / WIS, GRETA, Euridis, Groupe Alternance. Lead trainer of the “Créateur et gestionnaire de site web” programme at M2i Formation (Avignon, 2025). Member of defence juries at EPSI / WIS.',
  '**Since 2017 — Developer — Freelance**. Around fifteen custom websites (WordPress, Ghost).',
  '**2023 – 2025 — Parental leave**',
  '**2023 — GospelEvent — WordPress front end**. Core Web Vitals optimisation, automatic WebP images and mentoring of a junior developer.',
  '**2022 – 2023 — Itiaki — Front-end developer**. Built the company website and the interfaces connected to the Django back office.',
  '**2022 — Opti Digital — Advertising front end**. Integration and optimisation of advertising tags, debugging and checks with Google Tag Manager.',
  '**2021 – 2022 — Îlot des arts — Front end and back office**. Website redesign, PHP/MySQL back office and online booking for workshops.',
];

const skills = [
  '**AI-driven development**: directing AI agents, scoping and project rules, review, quality audits',
  '**Software**: software architecture, refactoring of existing code, CI/CD automation, web performance and accessibility',
  '**Stack**: JavaScript, HTML / CSS, React, Astro, Node.js, PHP, WordPress, Git and CI, Linux / Bash',
  '**Soft skills**: scoping, critical thinking, demanding review, clear communication, teaching, product sense, autonomy, collaboration',
];

const faq = () => [
  {
    q: 'What does he do?',
    a: 'He is an AI-driven software development specialist: he develops software by putting AI agents to work, from architecture to quality audits, and remains responsible for the result.',
  },
  {
    q: 'Which needs does his profile fit?',
    a: 'Those where development relies on AI agents: AI-assisted software development, setting up a way of working with agents in a team, refactoring and auditing existing code, training in the use of AI.',
  },
  {
    q: 'Does he build AI models?',
    a: 'No. His speciality is developing software with AI agents, not training models.',
  },
  {
    q: 'Can he develop without AI?',
    a: `Yes. He has ${yearsExperience()} years of web development experience (JavaScript, React, Astro, Node.js, PHP, WordPress). That is what lets him judge what an agent produces.`,
  },
  {
    q: 'What concrete evidence is there of his method?',
    a: `His portfolio, whose code is public (${GITHUB}/astro-jean-portfolio): mobile home page cut from 1,665 KB to 66 KB, automated checks that block a release, and every bug found turned into a test. And SenSaaS, where he applies this workflow in a team.`,
  },
  {
    q: 'Does he speak English?',
    a: 'Yes, at a professional level.',
  },
  {
    q: 'Where does he work?',
    a: 'He is based in Avignon, France, and works fully remotely.',
  },
  {
    q: 'Is he available?',
    a: 'He is employed at SenSaaS and open to conversations.',
  },
  {
    q: 'How can he be contacted?',
    a: `Through the form on the website (${SITE}/#contact) or on LinkedIn (${LINKEDIN}).`,
  },
];

/** Traduction des études de cas, par identifiant de fiche. */
const caseStudies = {
  sensaas: {
    title: 'SenSaaS',
    summary:
      'A web and mobile application that makes Sage 100 accessible everywhere: sales, purchasing, stock, accounting and indicators.',
    role: 'Development with AI agents, within the team',
    challenge:
      'Make Sage 100 management and accounting accessible from the web and mobile, with no migration and no double entry.',
    solution:
      'A connector installed at the customer’s site links Sage 100 to the application, and the data stays on the customer’s server. Jean Nguyen works on it with AI agents on architecture, code, refactoring of existing code and quality audits.',
    workflow: [
      '**A shared knowledge base.** Documentation, development rules and architecture decisions are gathered in a server that the agents query before writing. They cite their sources instead of assuming.',
      '**A plan approved before the code.** Every change starts from a written brief: the need, the scope and the plan. A developer approves that plan before a single line is written.',
      '**Agents that execute without improvising.** The agent carries out the approved plan on a dedicated branch. If an assumption proves wrong, it stops and hands back control.',
      '**Rules written in the repository.** A lasting rule is written in the repository, not in a tool’s memory. All developers and all agents work with the same ones.',
      '**Checks before merging.** Each batch goes through automated checks, then a merge request review. A reported result says where it was verified.',
      '**Decisions that stay human.** Approving a plan, signing off acceptance and triggering the production release: these three actions are never handed to an AI.',
    ],
    results: [
      'Sage 100 usable in the browser and on Windows, macOS, iOS and Android',
      'Compatible with Sage 100, from version 7 to version 12',
      'Listed on the Sage Marketplace',
    ],
  },
  'ce-portfolio': {
    title: 'This portfolio',
    summary:
      'This website is developed with AI agents. Its code, history and checks are public.',
    role: 'Scoping, decisions and approval; code written by AI agents',
    challenge:
      'Evolve a live website with AI agents without taking their word for it: every change must be proven before release.',
    solution:
      'Jean Nguyen decides and approves. The agent measures, writes the code and checks it in a browser. Automated checks block the release if they fail, and every bug found becomes a test.',
    workflow: [],
    results: [
      'Mobile home page cut from 1,665 KB to 66 KB, loading in 0.7 s instead of 9 s on a simulated slow connection (December 2026)',
      'Fifteen invisible texts that the accessibility tool did not report, fixed and covered by a test',
      'Release blocked if the contact form’s anti-spam key is missing',
    ],
  },
};

const caseStudy = (project, site) => {
  const text = caseStudies[project.id];
  const lines = [
    `### ${text.title}`,
    '',
    text.summary,
    '',
    `- **Role**: ${text.role}`,
    `- **Case study (in French)**: ${url(`/projets/${project.id}/`, site)}`,
    `- **Website**: ${project.href}`,
  ];
  if (project.github) lines.push(`- **Code**: ${project.github}`);
  lines.push('', `**The problem.** ${text.challenge}`);
  lines.push('', `**The solution.** ${text.solution}`);
  if (text.workflow.length > 0) {
    lines.push('', '**The workflow put in place.**', '');
    text.workflow.forEach((step, index) => lines.push(`${index + 1}. ${step}`));
  }
  lines.push('', '**The results.**', '');
  text.results.forEach((result) => lines.push(`- ${result}`));
  return lines.join('\n');
};

const projectLine = (project, site) => {
  const category =
    project.category === 'Agents IA' ? 'AI agents' : project.category;
  const code = project.github ? ` — public code: ${project.github}` : '';
  return `- [${project.title}](${url(`/projets/${project.id}/`, site)}): ${category}, ${year(project.date)}${code}`;
};

/**
 * Profil complet en anglais, lisible en une seule requête.
 * @param {Array<Record<string, any>>} projects
 * @param {URL | string} [site]
 */
export function buildLlmsEnglish(projects, site = SITE) {
  const isTranslated = (project) => project.id in caseStudies;
  const studies = projects.filter(
    (project) => hasCaseStudy(project) && isTranslated(project),
  );
  const others = projects.filter((project) => !studies.includes(project));

  return [
    '# Jean Nguyen — AI-Driven Software Development Specialist',
    '',
    `> ${englishSummary()}`,
    '',
    `Source: ${url('/', site)} — profile written to be read by AI agents and search tools. The facts are those of the website and the CV. French version: ${url('/llms-full.txt', site)}`,
    '',
    '## At a glance',
    '',
    ...keyFacts().map((fact) => `- ${fact}`),
    '',
    '## What sets him apart',
    '',
    ...strengths.map(
      (item, index) => `${index + 1}. **${item.title}.** ${item.text}`,
    ),
    '',
    '## His method',
    '',
    'The agents write, he scopes and decides. He hands the agents the analysis, much of the code, the tests and the documentation. He keeps the scoping, the review and the decision to release.',
    '',
    ...method.map((step, index) => `${index + 1}. ${step}`),
    '',
    '## AI agents and tools',
    '',
    ...aiTools.map((tool) => `- ${tool}`),
    '',
    '## Experience',
    '',
    ...experience.map((item) => `- ${item}`),
    '',
    `Earlier experience is detailed on LinkedIn: ${LINKEDIN}`,
    '',
    '## Case studies',
    '',
    ...studies.flatMap((project) => [caseStudy(project, site), '']),
    '## Other work',
    '',
    ...others.map((project) => projectLine(project, site)),
    '',
    'Another public project: a multi-model chatbot, one interface for OpenAI, Claude, Gemini, Mistral and Groq (https://github.com/jibenight/React-ChatGPT).',
    '',
    '## Skills',
    '',
    ...skills.map((skill) => `- ${skill}`),
    '',
    '## Education',
    '',
    '- IFOCOP, 2017: web developer and integrator. French state-recognised diploma, level II.',
    '',
    '## Recruiter FAQ',
    '',
    ...faq().flatMap((item) => [`**${item.q}**`, item.a, '']),
    '## Contact',
    '',
    `- [Contact form](${url('/#contact', site)})`,
    `- [LinkedIn](${LINKEDIN})`,
    `- [GitHub](${GITHUB})`,
    `- [CV in English, one-page PDF](${url('/CV-Jean-Nguyen-EN.pdf', site)})`,
    '',
  ].join('\n');
}
