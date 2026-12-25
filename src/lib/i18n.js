/**
 * Les deux langues du site. Le français est à la racine, l’anglais sous /en/.
 *
 * Les composants sont communs : chaque texte est écrit dans les deux langues,
 * côte à côte, avec t('français', 'English'). La langue vient de l’adresse.
 */

/** @param {URL} url */
export const isEnglish = (url) => /^\/en(\/|$)/.test(url.pathname);

/** @param {string} id */
export const projectPaths = (id) => ({
  fr: `/projets/${id}/`,
  en: `/en/projects/${id}/`,
});

export const homePaths = { fr: '/', en: '/en/' };

/** @param {URL} url */
export function useLocale(url) {
  const en = isEnglish(url);
  /** @type {'fr' | 'en'} */
  const locale = en ? 'en' : 'fr';

  return {
    en,
    locale,
    /**
     * @param {string} french
     * @param {string} english
     */
    t: (french, english) => (en ? english : french),
    home: homePaths[locale],
    /** @param {string} id */
    projectPath: (id) => projectPaths(id)[locale],
    /** @param {string} category Valeur de la fiche, toujours en français. */
    categoryLabel: (category) =>
      en && category === 'Agents IA' ? 'AI agents' : category,
  };
}
