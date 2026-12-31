import { test } from 'node:test';
import assert from 'node:assert/strict';
import { equipesAuHasard, equipesEquilibrees, cotisation, presentsAuMatch } from '../src/equipes.js';
import { jourLocal, heureLocale, versDate, matchsAVenir } from '../src/dates.js';

// Tirage répétable
function suite(graine) {
  return () => ((graine = (graine * 1103515245 + 12345) % 2147483648) / 2147483648);
}
const joueurs = (notes, postes = []) => notes.map((note, id) => ({ id, note, position: postes[id] || 'ATT' }));
const somme = e => e.reduce((s, j) => s + j.note, 0);
const gardiens = e => e.filter(j => j.position === 'GK').length;

// Meilleur écart possible, en essayant tous les partages
function meilleurEcart(liste) {
  const taille = Math.ceil(liste.length / 2);
  const total = somme(liste);
  let meilleur = [Infinity, Infinity];
  for (let m = 0; m < 1 << liste.length; m++) {
    const a = liste.filter((_, i) => (m >> i) & 1);
    if (a.length !== taille) continue;
    const e = [Math.abs(gardiens(liste) - 2 * gardiens(a)), Math.abs(total - 2 * somme(a))];
    if (e[0] < meilleur[0] || (e[0] === meilleur[0] && e[1] < meilleur[1])) meilleur = e;
  }
  return meilleur;
}

test('Mizan trouve le meilleur partage possible sur 200 groupes', () => {
  const h = suite(7);
  for (let k = 0; k < 200; k++) {
    const n = 2 + Math.floor(h() * 10);
    const liste = joueurs(Array.from({ length: n }, () => 1 + Math.floor(h() * 5)),
      Array.from({ length: n }, () => ['GK', 'DEF', 'ATT'][Math.floor(h() * 3)]));
    const [a, b] = equipesEquilibrees(liste, h);
    assert.equal(a.length - b.length, n % 2);
    assert.deepEqual([...a, ...b].map(j => j.id).sort((x, y) => x - y), liste.map(j => j.id));
    assert.deepEqual([Math.abs(gardiens(a) - gardiens(b)), Math.abs(somme(a) - somme(b))], meilleurEcart(liste));
  }
});

test("l'ancien défaut (1 contre 5) a disparu", () => {
  const [a, b] = equipesEquilibrees(joueurs([5, 1, 1, 1, 1, 1]));
  assert.deepEqual([a.length, b.length], [3, 3]);
});

test('deux gardiens et quatre défenseurs sont partagés', () => {
  const [a] = equipesEquilibrees(joueurs(Array(10).fill(3), ['GK', 'GK', 'DEF', 'DEF', 'DEF', 'DEF']));
  assert.equal(gardiens(a), 1);
  assert.equal(a.filter(j => j.position === 'DEF').length, 2);
});

test('30 joueurs sont répartis en moins de deux secondes', () => {
  const h = suite(3);
  const debut = performance.now();
  equipesEquilibrees(joueurs(Array.from({ length: 30 }, () => 1 + Math.floor(h() * 5)),
    Array.from({ length: 30 }, () => ['GK', 'DEF', 'ATT'][Math.floor(h() * 3)])), h);
  assert.ok(performance.now() - debut < 2000);
});

test('Zher garde tout le monde et change à chaque tirage', () => {
  const liste = joueurs(Array(9).fill(3));
  const h = suite(1);
  const tirages = new Set();
  for (let k = 0; k < 20; k++) {
    const [a, b] = equipesAuHasard(liste, h);
    assert.deepEqual([a.length, b.length], [5, 4]);
    assert.equal(new Set([...a, ...b]).size, 9);
    tirages.add(a.map(j => j.id).sort().join());
  }
  assert.ok(tirages.size > 5);
});

test('la cotisation couvre le prix du terrain', () => {
  assert.equal(cotisation(300, 10), 30);
  assert.equal(cotisation(310, 7), 45);
  assert.equal(cotisation(300, 0), 0);
});

test('seuls les présents au match sont répartis', () => {
  const match = { feuilleDeMatch: [{ joueurId: 0, present: true }, { joueurId: 1, present: false }, { joueurId: 9, present: true }] };
  assert.deepEqual(presentsAuMatch(match, joueurs([3, 4, 5])).map(j => j.id), [0]);
});

test('les dates restent celles du téléphone', () => {
  const d = new Date(2027, 0, 5, 0, 30);
  assert.equal(jourLocal(d), '2027-01-05');
  assert.equal(heureLocale(d), '00:30');
  assert.equal(versDate('2027-01-05', '00:30').getTime(), d.getTime());
  const matchs = [{ date: '2027-02-01', heure: '20:00' }, { date: '2027-01-04', heure: '20:00' }, { date: '2027-01-05', heure: '09:00' }];
  assert.deepEqual(matchsAVenir(matchs, d).map(m => m.date), ['2027-01-05', '2027-02-01']);
});
