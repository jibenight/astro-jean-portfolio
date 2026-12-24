// Bloque le déploiement si le formulaire de contact a été construit sans clé
// Turnstile valide : le Worker refuserait alors tous les messages.
import { readFile } from 'node:fs/promises';

const file = process.argv[2] || 'dist/index.html';

const fail = (reason) => {
  console.error(
    `\n✖ Déploiement bloqué : ${reason}\n` +
      '  Renseignez PUBLIC_TURNSTILE_SITE_KEY dans .env, puis relancez le build.\n' +
      '  Clé de site : dashboard Cloudflare > Turnstile > portfolio-contact.\n',
  );
  process.exit(1);
};

const html = await readFile(file, 'utf8').catch(() =>
  fail(`${file} est introuvable.`),
);
const siteKey = html.match(/data-sitekey="([^"]*)"/)?.[1];

if (!siteKey) fail('la clé Turnstile est absente du build.');
// Les clés de test Cloudflare commencent par 1x, 2x ou 3x.
if (!siteKey.startsWith('0x')) {
  fail('le build utilise une clé Turnstile de test ou invalide.');
}

console.log('✓ Clé Turnstile présente dans le build.');
