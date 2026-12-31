// Petit remplaçant de MongoDB pour les tests, sans installation : il parle le protocole
// de MongoDB et ne connaît que les commandes utilisées par ce projet.
// Sur GitHub, les mêmes tests tournent sur un vrai MongoDB (TEST_MONGODB_URI).
const net = require('net');
const { BSON } = require('mongoose').mongo;

const simple = v => (v?._bsontype ? v.toString() : v instanceof Date ? +v : v);
const lire = (doc, chemin) => chemin.split('.').reduce((o, k) => o?.[k], doc);
const OPERATEURS = {
  $gt: (x, a) => x > a,
  $gte: (x, a) => x >= a,
  $exists: (x, a) => (x !== undefined) === a
};

function correspond(doc, filtre = {}) {
  return Object.entries(filtre).every(([cle, v]) => {
    if (cle === '$or') return v.some(f => correspond(doc, f));
    const x = lire(doc, cle);
    if (v && typeof v === 'object' && !v._bsontype && !(v instanceof Date)) {
      return Object.entries(v).every(([op, a]) => {
        if (!OPERATEURS[op]) throw new Error(`opérateur ${op} absent du remplaçant`);
        return OPERATEURS[op](x, a);
      });
    }
    return simple(x) === simple(v);
  });
}

function trier(liste, ordre = {}) {
  return [...liste].sort((a, b) => {
    for (const [cle, sens] of Object.entries(ordre)) {
      if (a[cle] !== b[cle]) return a[cle] < b[cle] ? -sens : sens;
    }
    return 0;
  });
}

function modifier(doc, changement) {
  for (const [op, champs] of Object.entries(changement)) {
    for (const [chemin, v] of Object.entries(champs)) {
      const cles = chemin.split('.');
      const fin = cles.pop();
      const cible = cles.reduce((o, k) => o[k], doc);
      if (op === '$set') cible[fin] = v;
      else if (op === '$inc') cible[fin] = (cible[fin] || 0) + v;
      else if (op === '$push') cible[fin].push(...(v.$each || [v]));
      else throw new Error(`opérateur ${op} absent du remplaçant`);
    }
  }
}

const COMMANDES = {
  insert(base, c) {
    const col = (base[c.insert] ??= []);
    for (const d of c.documents) {
      if (c.insert === 'users' && col.some(u => u.email === d.email)) {
        return { n: 0, writeErrors: [{ index: 0, code: 11000, errmsg: 'E11000 duplicate key' }] };
      }
      col.push(d);
    }
    return { n: c.documents.length };
  },
  find(base, c) {
    const r = trier((base[c.find] || []).filter(d => correspond(d, c.filter)), c.sort);
    return { cursor: { firstBatch: c.limit ? r.slice(0, Math.abs(c.limit)) : r, id: BSON.Long.ZERO, ns: `t.${c.find}` } };
  },
  update(base, c) {
    let n = 0;
    for (const { q, u, multi } of c.updates) {
      const trouves = (base[c.update] || []).filter(d => correspond(d, q));
      for (const d of multi ? trouves : trouves.slice(0, 1)) { modifier(d, u); n++; }
    }
    return { n, nModified: n };
  },
  delete(base, c) {
    const col = base[c.delete] || [];
    const i = col.findIndex(d => correspond(d, c.deletes[0].q));
    if (i >= 0) col.splice(i, 1);
    return { n: i >= 0 ? 1 : 0 };
  },
  aggregate(base, c) {
    let r = base[c.aggregate] || [];
    for (const etape of c.pipeline) {
      if (etape.$match) r = r.filter(d => correspond(d, etape.$match));
      else if (etape.$unwind) {
        const champ = etape.$unwind.slice(1);
        r = r.flatMap(d => d[champ].map(v => ({ ...d, [champ]: v })));
      } else if (etape.$group) {
        const champ = etape.$group.total.$sum.slice(1);
        r = r.length ? [{ _id: null, total: r.reduce((s, d) => s + lire(d, champ), 0) }] : [];
      }
    }
    return { cursor: { firstBatch: r, id: BSON.Long.ZERO, ns: `t.${c.aggregate}` } };
  },
  dropDatabase(base) {
    for (const k of Object.keys(base)) delete base[k];
    return {};
  }
};

const BONJOUR = () => ({
  ismaster: true, isWritablePrimary: true, maxBsonObjectSize: 16777216, maxMessageSizeBytes: 48000000,
  maxWriteBatchSize: 100000, localTime: new Date(), minWireVersion: 0, maxWireVersion: 21, readOnly: false
});

function executer(base, commande) {
  const nom = Object.keys(COMMANDES).find(k => k in commande);
  try {
    if (nom) return { ...COMMANDES[nom](base, commande), ok: 1 };
    return { ...(commande.hello || commande.ismaster || commande.isMaster ? BONJOUR() : {}), ok: 1 };
  } catch (e) {
    return { ok: 0, code: 59, errmsg: e.message };
  }
}

function lireMessage(m) {
  const doc = p => BSON.deserialize(m.subarray(p, p + m.readInt32LE(p)));
  if (m.readInt32LE(12) === 2004) return doc(m.indexOf(0, 20) + 9);
  let commande = {};
  for (let p = 20; p < m.length;) {
    if (m[p++] === 0) {
      commande = { ...commande, ...doc(p) };
      p += m.readInt32LE(p);
    } else {
      const fin = p + m.readInt32LE(p);
      const zero = m.indexOf(0, p + 4);
      const liste = (commande[m.toString('utf8', p + 4, zero)] = []);
      for (p = zero + 1; p < fin; p += m.readInt32LE(p)) liste.push(doc(p));
    }
  }
  return commande;
}

function repondre(m, reponse) {
  const ancien = m.readInt32LE(12) === 2004;
  const corps = Buffer.from(BSON.serialize(reponse, { ignoreUndefined: true }));
  const tete = Buffer.alloc(ancien ? 36 : 21);
  tete.writeInt32LE(tete.length + corps.length, 0);
  tete.writeInt32LE(m.readInt32LE(4), 8);
  tete.writeInt32LE(ancien ? 1 : 2013, 12);
  if (ancien) tete.writeInt32LE(1, 32);
  return Buffer.concat([tete, corps]);
}

function demarrer(port = 0) {
  const base = {};
  const serveur = net.createServer(prise => {
    let recu = Buffer.alloc(0);
    prise.on('error', () => {});
    prise.on('data', bloc => {
      recu = Buffer.concat([recu, bloc]);
      while (recu.length >= 16 && recu.length >= recu.readInt32LE(0)) {
        const m = recu.subarray(0, recu.readInt32LE(0));
        recu = recu.subarray(m.length);
        prise.write(repondre(m, executer(base, lireMessage(m))));
      }
    });
  });
  return new Promise(ok => serveur.listen(port, '127.0.0.1', () => ok({
    uri: `mongodb://127.0.0.1:${serveur.address().port}/t`,
    fermer: () => serveur.close()
  })));
}

module.exports = { demarrer };
