const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { creerApp, maintenantAuMaroc } = require('../app');
const { attribuer } = require('../scripts/attribuer');

const secret = 'secret-de-test-'.repeat(3);
let serveur, base, memoire, A, B;

async function appel(methode, chemin, corps, jeton) {
  const r = await fetch(base + chemin, {
    method: methode,
    headers: { 'content-type': 'application/json', ...(jeton && { authorization: `Bearer ${jeton}` }) },
    body: corps === undefined ? undefined : typeof corps === 'string' ? corps : JSON.stringify(corps)
  });
  return { status: r.status, ...(await r.json()) };
}

async function compte(nom) {
  const email = `${nom}@essai.test`;
  assert.equal((await appel('POST', '/register', { fullname: nom, email, password: `essai-${nom}-1` })).status, 201);
  return (await appel('POST', '/login', { email, password: `essai-${nom}-1` })).token;
}
const joueur = async (jeton, corps) => (await appel('POST', '/players', corps, jeton)).player;
const match = async (jeton, corps) =>
  (await appel('POST', '/matches', { date: '2099-01-10', heure: '20:00', ...corps }, jeton)).match;

before(async () => {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) ({ uri, ...memoire } = await require('./mongo-en-memoire').demarrer());
  await mongoose.connect(uri);
  await mongoose.connection.dropDatabase();
  await mongoose.model('User').createIndexes();
  serveur = creerApp({ secret, essaisMax: 5 }).listen(0, '127.0.0.1');
  await new Promise(ok => serveur.once('listening', ok));
  base = `http://127.0.0.1:${serveur.address().port}/api`;
  [A, B] = [await compte('amal'), await compte('badr')];
});

after(async () => {
  serveur.closeAllConnections();
  serveur.close();
  await mongoose.disconnect();
  memoire?.fermer();
});

test("un compte ne voit ni ne change les données d'un autre", async () => {
  const j = await joueur(A, { name: 'Yassine' });
  const m = await match(A);
  const deB = await joueur(B, { name: 'Joueur de B' });
  const ligne = m.feuilleDeMatch[0]._id;

  assert.deepEqual((await appel('GET', '/players', undefined, B)).players.map(p => p.name), ['Joueur de B']);
  assert.deepEqual((await appel('GET', '/matches', undefined, B)).matches, []);
  const refus = [
    ['PUT', `/players/${j._id}`, { name: 'pris' }], ['DELETE', `/players/${j._id}`],
    ['PUT', `/matches/${m._id}`, { terrain: 'pris' }], ['DELETE', `/matches/${m._id}`],
    ['PATCH', `/matches/${m._id}/feuille/${ligne}`, { montantPaye: 5 }],
    ['POST', `/matches/${m._id}/feuille`, { joueurId: deB._id }]
  ];
  for (const [methode, chemin, corps] of refus) {
    assert.equal((await appel(methode, chemin, corps, B)).status, 404, `${methode} ${chemin}`);
  }
  // A ne peut pas inscrire un joueur de B, ni donner ou prendre une donnée par le corps de la requête
  assert.equal((await appel('POST', `/matches/${m._id}/feuille`, { joueurId: deB._id }, A)).status, 404);
  const vole = await appel('PUT', `/players/${j._id}`, { proprietaire: deB.proprietaire, name: 'Yassine B.' }, A);
  assert.equal(vole.player.proprietaire, j.proprietaire);
  assert.equal((await appel('GET', '/matches', undefined, A)).matches.length, 1);
});

test('sans jeton valable, tout est refusé', async () => {
  const faux = jwt.sign({ id: new mongoose.Types.ObjectId() }, 'un-autre-secret');
  const vieux = jwt.sign({ id: new mongoose.Types.ObjectId() }, secret, { expiresIn: -1 });
  for (const jeton of [undefined, 'abc', faux, vieux]) {
    for (const chemin of ['/players', '/matches', '/dashboard', '/regles']) {
      assert.equal((await appel('GET', chemin, undefined, jeton)).status, 401);
    }
  }
});

test("l'inscription refuse les données incomplètes et les doublons", async () => {
  const bon = { fullname: 'Test', email: 'test@essai.test', password: 'assez-long' };
  for (const faux of [{ email: 'pasunemail' }, { email: { $ne: null } }, { password: 'court' }, { password: undefined },
    { password: 'x'.repeat(73) }, { fullname: ' ' }]) {
    assert.equal((await appel('POST', '/register', { ...bon, ...faux })).status, 400, JSON.stringify(faux));
  }
  assert.equal((await appel('POST', '/register', bon)).status, 201);
  assert.equal((await appel('POST', '/register', { ...bon, email: ' TEST@essai.test' })).status, 409);
  assert.equal((await appel('POST', '/login', { ...bon, email: 'Test@Essai.test ' })).status, 200);
});

test('on ne se connecte pas sans connaître son email', async () => {
  for (const email of [{ $ne: null }, { $gt: '' }, undefined, ['amal@essai.test']]) {
    assert.equal((await appel('POST', '/login', { email, password: 'essai-amal-1' })).status, 401);
  }
});

test('trop de mots de passe faux bloquent ce compte, pas les autres', async () => {
  const essai = password => appel('POST', '/login', { email: 'badr@essai.test', password });
  for (let i = 0; i < 5; i++) assert.equal((await essai('non')).status, 401);
  assert.equal((await essai('essai-badr-1')).status, 429);
  assert.equal((await appel('POST', '/login', { email: 'amal@essai.test', password: 'essai-amal-1' })).status, 200);
});

test('la note reste un entier de 1 à 5, à la création et après', async () => {
  const j = await joueur(A, { name: 'Omar', note: 4 });
  for (const note of [0, 6, 99, 2.5, null, 'abc']) {
    assert.equal((await appel('POST', '/players', { name: 'X', note }, A)).status, 400, `création ${note}`);
    assert.equal((await appel('PUT', `/players/${j._id}`, { note }, A)).status, 400, `modification ${note}`);
  }
  assert.equal((await appel('PUT', `/players/${j._id}`, { position: 'MILIEU' }, A)).status, 400);
  assert.equal((await appel('PUT', `/players/${j._id}`, { note: 5 }, A)).player.note, 5);
});

test('la position du terrain est gardée, changée puis retirée', async () => {
  const jeton = await compte('carte');
  const m = await match(jeton, { localisation: { latitude: 33.25, longitude: -8.5 } });
  const relu = async () => (await appel('GET', '/matches', undefined, jeton)).matches[0].localisation;
  assert.deepEqual(await relu(), { adresse: '', latitude: 33.25, longitude: -8.5 });
  await appel('PUT', `/matches/${m._id}`, { terrain: 'Autre' }, jeton);
  assert.equal((await relu()).latitude, 33.25);
  await appel('PUT', `/matches/${m._id}`, { localisation: { latitude: null, longitude: null } }, jeton);
  assert.equal((await relu()).latitude, null);
});

test('dates, heures et prix impossibles sont refusés', async () => {
  for (const faux of [{ date: 'demain' }, { date: '2027-02-30' }, { heure: '99:00' }, { prixTotal: -50 },
    { localisation: { latitude: 200, longitude: 0 } }]) {
    const r = await appel('POST', '/matches', { date: '2099-01-10', heure: '20:00', ...faux }, A);
    assert.equal(r.status, 400, JSON.stringify(faux));
  }
});

test("l'accueil montre le vrai prochain match et la caisse du compte", async () => {
  const jeton = await compte('driss');
  assert.equal((await appel('GET', '/dashboard', undefined, jeton)).prochainMatch, null);
  await joueur(jeton, { name: 'Ali' });
  await match(jeton, { date: '2020-01-01' });
  await match(jeton, { date: '2099-03-01' });
  const m = await match(jeton, { date: '2099-02-01', heure: '21:00' });
  await match(jeton, { date: '2099-02-01', heure: '22:00' });
  await appel('PATCH', `/matches/${m._id}/feuille/${m.feuilleDeMatch[0]._id}`, { montantPaye: 40 }, jeton);
  const r = await appel('GET', '/dashboard', undefined, jeton);
  assert.equal(r.prochainMatch._id, m._id);
  assert.equal(r.totalCaisse, 40);
});

test("l'heure du match est celle du Maroc", () => {
  // Le Maroc est à UTC+1 hors ramadan : le 10 juin à 23 h 30 UTC, on est déjà le 11.
  const [jour, heure] = maintenantAuMaroc(new Date('2026-06-10T23:30:00Z'));
  assert.equal(jour, '2026-06-11');
  assert.match(heure, /^\d{2}:30$/);
});

test('présences et paiements : chaque ligne à part, montants corrects', async () => {
  const jeton = await compte('equipe');
  const [x, y] = [await joueur(jeton, { name: 'X' }), await joueur(jeton, { name: 'Y' })];
  const m = await match(jeton);
  const lignes = m.feuilleDeMatch;
  assert.deepEqual(lignes.map(l => l.nom), ['X', 'Y']);
  await Promise.all([
    appel('PATCH', `/matches/${m._id}/feuille/${lignes[0]._id}`, { montantPaye: 30 }, jeton),
    appel('PATCH', `/matches/${m._id}/feuille/${lignes[1]._id}`, { present: false }, jeton)
  ]);
  assert.equal((await appel('PATCH', `/matches/${m._id}/feuille/${lignes[0]._id}`, { montantPaye: -5 }, jeton)).status, 400);
  await appel('DELETE', `/players/${x._id}`, undefined, jeton);
  const z = await joueur(jeton, { name: 'Z' });
  assert.equal((await appel('POST', `/matches/${m._id}/feuille`, { joueurId: z._id }, jeton)).status, 201);
  assert.equal((await appel('POST', `/matches/${m._id}/feuille`, { joueurId: y._id }, jeton)).status, 409);
  const relu = (await appel('GET', '/matches', undefined, jeton)).matches[0].feuilleDeMatch;
  assert.deepEqual(relu.map(l => [l.nom, l.present, l.paye, l.montantPaye]),
    [['X', true, true, 30], ['Y', false, false, 0], ['Z', true, false, 0]]);
});

test('les règles et leur acceptation sont enregistrées', async () => {
  assert.equal((await appel('GET', '/regles', undefined, A)).regles, null);
  assert.ok((await appel('PUT', '/regles', { acceptees: true }, A)).accepteesLe);
  const regles = [{ id: '1', titre: 'Fair-play', texte: 'Respect' }];
  const r = await appel('PUT', '/regles', { regles }, A);
  assert.equal(r.accepteesLe, null);
  assert.deepEqual((await appel('GET', '/regles', undefined, A)).regles, regles);
});

test('les demandes illisibles donnent 400, sans détail interne', async () => {
  for (const [methode, chemin, corps] of [['DELETE', '/players/abc'], ['POST', '/players', '{'], ['POST', '/matches', undefined]]) {
    const r = await appel(methode, chemin, corps, A);
    assert.equal(r.status, 400);
    assert.ok(r.msg && !/node_modules|Error/.test(r.msg));
  }
});

test('les anciennes données sans propriétaire vont au compte choisi', async () => {
  await mongoose.model('Player').collection.insertOne({ name: 'Ancien', note: 3, position: 'ATT' });
  await assert.rejects(attribuer('personne@essai.test'));
  assert.deepEqual(await attribuer('Badr@essai.test'), { joueurs: 1, matchs: 0 });
  assert.ok((await appel('GET', '/players', undefined, B)).players.some(p => p.name === 'Ancien'));
});
