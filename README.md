# Portfolio de Jean Nguyen

Site personnel de Jean Nguyen, spécialiste du développement par IA.
En ligne sur <https://jean-nguyen.dev>.

Le site est développé avec des agents IA, sous le contrôle de Jean : ce dépôt
est donc écrit pour être repris aussi bien par une personne que par un agent.

## Reprendre le projet

**Agent IA : lisez [`AGENTS.md`](AGENTS.md) avant toute modification.** C’est la
référence unique des règles du projet. `CLAUDE.md` ne fait que l’importer.

Les cinq règles à connaître avant de toucher au code :

1. **Un push sur `main` met le site en ligne.** Cloudflare publie `main`
   automatiquement. Aucun commit sur `main`, aucun push et aucun déploiement
   sans l’accord explicite de Jean, à chaque fois.
2. **Le design appartient à Jean.** Panneaux plein écran, vidéo d’accueil et
   animations « liquid glass » sont à conserver. Pas de refonte sans demande.
3. **Chaque texte existe en français et en anglais**, côte à côte dans le même
   composant : `t('français', 'English')`.
4. **Le dépôt est public.** Aucun secret, et aucune information interne sur un
   employeur ou un client : seulement ce que leur site public affiche déjà.
5. **Un changement n’est terminé qu’une fois vérifié** : `npm run validate`,
   puis `npm run test:e2e` pour tout ce qui touche à l’interface.

### Méthode de travail

1. Récupérer `main` (`git fetch`) : l’administration du site y écrit aussi.
2. Créer une branche locale et y faire le changement.
3. Lancer les contrôles, puis regarder le résultat sur
   <http://localhost:4321>, sur ordinateur et en taille téléphone.
4. Commiter sur la branche, puis montrer le résultat à Jean.
5. Sur son accord seulement : fusionner dans `main` et pousser.
6. Après le push, vérifier la publication Cloudflare, les contrôles GitHub
   (`quality` et `browser`), puis le site en ligne.

### Où intervenir

| Pour changer…                             | Fichier                                              |
| ----------------------------------------- | ---------------------------------------------------- |
| Le texte d’un écran                       | `src/components/<Écran>.astro`                       |
| Un projet du portfolio                    | `src/content/portfolio/<projet>.md` (anglais : `en`) |
| Les champs d’un projet                    | `src/content.config.ts` + `public/admin/config.yml`  |
| L’ordre et les catégories des projets     | `src/lib/portfolio.js`, `Portfolio.astro`            |
| La page d’un projet                       | `src/components/CaseStudy.astro`                     |
| La navigation entre panneaux              | `src/components/Site.astro` (script en bas de page)  |
| Le choix de la langue                     | `src/lib/i18n.js`, `LanguageSwitch.astro`            |
| Le menu et le bouton de menu              | `src/components/Header.astro`                        |
| Les couleurs, espacements, typographies   | `src/styles/tokens.css`                              |
| Les boutons, badges, classes `.ui-*`      | `src/styles/primitives.css`, `src/components/ui/`    |
| Les animations                            | `src/styles/liquid.css`, `Layout.astro`              |
| Le titre, la description, les données SEO | `src/layouts/Layout.astro`                           |
| Le CV (français, anglais)                 | `scripts/cv/`, puis `npm run cv`                     |
| Le profil lu par les agents IA            | `src/lib/profil-ia.js`, `profil-ia-en.js`            |
| Le formulaire de contact                  | `Contact.astro`, `src/lib/contact.js`                |
| L’envoi des messages en production        | `worker/index.js`, `wrangler.jsonc`                  |
| Les règles du projet                      | `AGENTS.md`                                          |

## Technologies

- **Astro 7**, en génération statique, avec CSS et JavaScript natifs (aucun
  framework d’interface ni bibliothèque CSS)
- **Cloudflare Workers** en production : fichiers statiques, redirection de
  `www` et API de contact dans un seul Worker
- **Resend** pour l’envoi des e-mails, **Turnstile** contre le spam
- **Express + Nodemailer** pour l’API de contact en développement
- **Sveltia CMS** pour administrer les projets depuis `/admin/`
- **Playwright + axe**, ESLint, Prettier et Astro Check pour la qualité

## Démarrage

Node.js 22.23.4 ou plus récent. La version utilisée par GitHub Actions et
Cloudflare est fixée dans `.node-version`.

```sh
npm ci
cp .env.example .env   # puis renseigner les valeurs
npm run dev            # http://localhost:4321
```

Pour tester le formulaire de contact en local, lancer aussi `npm run api` dans
un second terminal.

## Commandes

| Commande                   | Rôle                                                         |
| -------------------------- | ------------------------------------------------------------ |
| `npm run dev`              | Serveur de développement Astro                               |
| `npm run api`              | API de contact Express, port 3001 (demande `.env`)           |
| `npm run dev:cloudflare`   | Build, puis Worker Cloudflare en local (demande `.dev.vars`) |
| `npm run build`            | Génère le site dans `dist/`                                  |
| `npm run validate`         | Tous les contrôles sauf les tests navigateur                 |
| `npm run test:e2e`         | Tests navigateur et accessibilité                            |
| `npm run format`           | Met en forme les fichiers avec Prettier                      |
| `npm run cv`               | Régénère les deux CV (français et anglais)                   |
| `npm run check:cloudflare` | Vérifie la configuration du Worker, sans déployer            |

`npm run validate` enchaîne : contrôle Astro et TypeScript, ESLint, Prettier,
tests de l’API et du Worker, build, puis simulation de déploiement Cloudflare.

## Organisation du code

```text
src/
  pages/
    index.astro            Page principale
    projets/[slug].astro   Une page par projet
    en/                    Les mêmes pages en anglais, et le profil pour les IA
    design-system.astro    Référence vivante des composants et des animations
    univers.astro          Version immersive en 3D
    llms.txt.ts, llms-full.txt.ts   Profil en Markdown pour les agents IA
    mentions-legales.astro, 404.astro, sitemap.xml.ts
  components/
    Home, About, Portfolio, Skills, Contact   Un fichier par écran
    Site.astro             Page principale et navigation entre panneaux
    CaseStudy.astro        Page d’un projet
    LanguageSwitch.astro   Choix de la langue
    Header.astro           Navigation et menu mobile
    Close.astro            Bouton de fermeture d’un panneau
    CallPopup.astro        Fenêtre de contact rapide
    ui/                    Button, Badge, PanelHeading
  layouts/Layout.astro     Styles globaux, SEO, transitions des panneaux
  styles/                  tokens.css, primitives.css, liquid.css
  content/portfolio/       Un fichier Markdown par projet
  lib/
    contact.js             Validation et contenu des e-mails (partagé)
    portfolio.js           Chargement, tri et catégories des projets
    i18n.js                Langue de la page, textes et adresses
worker/index.js            Worker Cloudflare (production)
server.js                  API Express (développement et secours)
scripts/                   Génération du CV, garde-fou Turnstile
tests/                     Tests de l’API, du Worker et du site
public/admin/              Sveltia CMS
docs/                      Guide de déploiement Cloudflare
```

### La page principale

L’accueil et les quatre écrans (À propos, Portfolio, Compétences, Contact) sont
des panneaux plein écran dans une seule page. Un seul est visible à la fois.

- Tout élément portant `data-target="<écran>"` ouvre cet écran.
- `window.closeSection(id)` le referme.
- L’adresse suit l’écran ouvert (`/#portfolio`), avec l’historique du
  navigateur, la touche Échap et la gestion du focus.
- Sur ordinateur, les panneaux glissent dans quatre directions. Sur téléphone,
  un menu remplace la navigation et les panneaux glissent verticalement.

### Les animations

Le mouvement « liquid glass » est commun à tout le site : rebonds, surfaces en
verre, apparitions au défilement. Il est documenté dans la page
`/design-system/#mouvement`.

- `data-reveal` fait apparaître un élément au défilement.
- `data-liquid` ajoute un halo qui suit le pointeur.
- Toute animation est désactivée si le visiteur demande moins de mouvement.

## Contenu du portfolio

Chaque projet est un fichier Markdown dans `src/content/portfolio/`. Une page
`/projets/<nom>/` est générée pour chacun.

L’interface d’administration **Sveltia CMS** est disponible sur `/admin/` :

- **En local** : lancer `npm run dev`, ouvrir
  <http://localhost:4321/admin/index.html> dans un navigateur Chromium, choisir
  « Work with Local Repository » et sélectionner la racine du dépôt.
- **En production** : connexion par GitHub, protégée par Cloudflare Access. Les
  modifications sont commitées directement sur `main`, donc publiées.

Les images sont dans `src/assets/images/images_portfolio/`. Un projet y fait
référence par `/images/portfolio/<fichier>`.

## CV

`scripts/cv/cv.html` (français) et `scripts/cv/cv.en.html` (anglais) sont les
sources des deux CV ; tout changement de fond se reporte dans les deux. Après
modification, lancer `npm run cv` et commiter les PDF régénérés. Chaque CV tient
sur une page A4, n’affiche pas d’adresse postale et doit rester cohérent avec
l’écran « À propos ».

## Profil pour les agents IA

`/llms.txt` (sommaire) et `/llms-full.txt` (profil complet) présentent le
profil en Markdown, pour les agents IA et les outils de recherche qu’utilisent
les recruteurs. Le texte est dans `src/lib/profil-ia.js` ; les études de cas
viennent des fiches du portfolio. `/en/llms.txt` est la version anglaise, dans
`src/lib/profil-ia-en.js`. Le profil ne contient que des faits vérifiables, à la
troisième personne, sans adresse e-mail ni téléphone, et doit rester cohérent
avec l’écran « À propos » et le CV.

## Formulaire de contact

Deux serveurs exposent la même route `POST /api/contact` et partagent leurs
règles dans `src/lib/contact.js`. Leur comportement doit rester identique.

- **Worker Cloudflare** (`worker/index.js`) : production, envoi par Resend.
- **Express** (`server.js`) : développement et solution de secours, envoi SMTP.

## Tests

- `tests/api.test.js` : API Express (validation, CORS, anti-spam)
- `tests/contact.test.js`, `tests/worker.test.js` : règles partagées et Worker
- `tests/site.spec.ts` : parcours dans le navigateur, textes, mobile,
  accessibilité

Les tests du site vérifient des textes en français : les mettre à jour quand un
texte change. Un défaut corrigé doit être couvert par un test.

## Déploiement

Le dépôt est relié à **Cloudflare Workers Builds** : chaque push sur `main`
lance les contrôles puis publie le site. Si un contrôle échoue, rien n’est
publié et la version en ligne reste en place.

Les tests navigateur tournent dans GitHub Actions (`quality` et `browser`) à
chaque push et à chaque pull request. Ils ne bloquent pas la publication.

Pour un déploiement manuel, utiliser uniquement `npm run deploy:cloudflare` :
la commande refuse de publier un site construit sans clé Turnstile, ce qui
rendrait le formulaire inutilisable.

Réglages, première installation et retour arrière :
[docs/deploiement-cloudflare.md](docs/deploiement-cloudflare.md).

## Variables d’environnement

| Fichier     | Modèle              | Contenu                                           |
| ----------- | ------------------- | ------------------------------------------------- |
| `.env`      | `.env.example`      | SMTP, CORS, port de l’API, clé publique Turnstile |
| `.dev.vars` | `.dev.vars.example` | Secrets du Worker en local                        |

`PUBLIC_TURNSTILE_SITE_KEY` est lue au moment du build. Les secrets de
production sont enregistrés dans Cloudflare. Aucun secret ne va dans Git.

## Outils pour les agents IA

- `AGENTS.md` : règles du projet, lues par la plupart des agents de code
- `CLAUDE.md` : importe `AGENTS.md` pour Claude Code
- `.mcp.json` : accès à la documentation officielle d’Astro
- `.claude/settings.json` : les contrôles sont autorisés d’office ; un push ou
  un déploiement demande toujours une confirmation
