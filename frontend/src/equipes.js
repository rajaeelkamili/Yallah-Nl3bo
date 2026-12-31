// Formation des équipes : sans dépendance, pour pouvoir être testée seule.

export function melanger(liste, hasard = Math.random) {
  const r = [...liste];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

// Zher : tirage au sort, à un joueur près si le nombre est impair.
export function equipesAuHasard(joueurs, hasard) {
  const r = melanger(joueurs, hasard);
  const milieu = Math.ceil(r.length / 2);
  return [r.slice(0, milieu), r.slice(milieu)];
}

// Mizan : même nombre de joueurs, puis gardiens partagés, puis écart de notes
// le plus petit possible, puis défenseurs partagés.
// On garde un exemple d'équipe pour chaque (nombre, gardiens, défenseurs, total des notes) :
// tous les partages sont ainsi couverts sans les essayer un par un.
export function equipesEquilibrees(joueurs, hasard) {
  const liste = melanger(joueurs, hasard); // deux appuis peuvent donner deux équipes différentes
  const taille = Math.ceil(liste.length / 2);
  const compte = poste => liste.filter(j => j.position === poste).length;
  const [gardiens, defenseurs] = [compte('GK'), compte('DEF')];
  const total = liste.reduce((s, j) => s + j.note, 0);

  const parTaille = Array.from({ length: taille + 1 }, () => new Map());
  parTaille[0].set('0,0,0', { g: 0, d: 0, s: 0, joueur: null, avant: null });
  for (const joueur of liste) {
    for (let n = taille - 1; n >= 0; n--) {
      for (const etat of parTaille[n].values()) {
        const g = etat.g + (joueur.position === 'GK');
        const d = etat.d + (joueur.position === 'DEF');
        const s = etat.s + joueur.note;
        const cle = `${g},${d},${s}`;
        if (!parTaille[n + 1].has(cle)) parTaille[n + 1].set(cle, { g, d, s, joueur, avant: etat });
      }
    }
  }

  const ecarts = e => [Math.abs(gardiens - 2 * e.g), Math.abs(total - 2 * e.s), Math.abs(defenseurs - 2 * e.d)];
  let choix = null;
  for (const etat of parTaille[taille].values()) {
    const e = ecarts(etat);
    const i = choix ? e.findIndex((v, k) => v !== choix.e[k]) : 0;
    if (i >= 0 && (!choix || e[i] < choix.e[i])) choix = { e, etat };
  }

  const equipeA = new Set();
  for (let e = choix.etat; e.joueur; e = e.avant) equipeA.add(e.joueur);
  return [liste.filter(j => equipeA.has(j)), liste.filter(j => !equipeA.has(j))];
}

// Arrondi au dirham supérieur : la somme couvre toujours le terrain.
export const cotisation = (prixTotal, presents) => (presents > 0 ? Math.ceil(prixTotal / presents) : 0);

// Joueurs présents à un match, avec leur fiche du vestiaire.
export function presentsAuMatch(match, joueurs) {
  const presents = new Set(match.feuilleDeMatch.filter(l => l.present).map(l => l.joueurId));
  return joueurs.filter(j => presents.has(j.id));
}
