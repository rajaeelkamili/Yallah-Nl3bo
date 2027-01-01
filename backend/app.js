const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const User = require('./models/User');
const Player = require('./models/Player');
const Match = require('./models/Match');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const texte = v => (typeof v === 'string' ? v : '');
const erreur = (status, msg) => Object.assign(new Error(msg), { status, public: true });

// Ne garde que les champs que le client a le droit d'écrire.
const choisir = (source, champs) =>
  Object.fromEntries(champs.filter(c => source?.[c] !== undefined).map(c => [c, source[c]]));

// Date et heure du Maroc, au format des matchs : ['2026-12-31', '20:00']
const maintenantAuMaroc = (instant = new Date()) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Casablanca', dateStyle: 'short', timeStyle: 'short' })
    .format(instant).split(' ');

function creerApp({ secret, origines = ['http://localhost:8081'], essaisMax = 10 }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: origines }));
  app.use(express.json());

  // Comparé quand l'email est inconnu, pour que la réponse prenne le même temps.
  const hashInconnu = bcrypt.hashSync('compte inconnu', 10);

  const auth = (req, res, next) => {
    const [type, token] = (req.headers.authorization || '').split(' ');
    if (type !== 'Bearer' || !token) throw erreur(401, 'Connexion nécessaire');
    let id;
    try {
      id = jwt.verify(token, secret, { algorithms: ['HS256'] }).id;
    } catch {
      throw erreur(401, 'Session expirée, reconnecte-toi');
    }
    req.userId = id;
    next();
  };

  const trouver = async (Modele, req) => {
    const doc = await Modele.findOne({ _id: req.params.id, proprietaire: req.userId });
    if (!doc) throw erreur(404, 'Introuvable');
    return doc;
  };

  const limiteConnexion = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: essaisMax,
    skipSuccessfulRequests: true,
    keyGenerator: req => `${ipKeyGenerator(req.ip)}|${texte(req.body?.email).trim().toLowerCase()}`,
    handler: (req, res) => res.status(429).json({ success: false, msg: 'Trop d’essais. Réessaie dans 15 minutes.' })
  });

  // === COMPTES ===
  app.post('/api/register', async (req, res) => {
    const fullname = texte(req.body?.fullname).trim();
    const email = texte(req.body?.email).trim().toLowerCase();
    const password = texte(req.body?.password);
    if (!fullname) throw erreur(400, 'Le nom est obligatoire');
    if (!EMAIL.test(email)) throw erreur(400, 'Adresse email invalide');
    if (password.length < 8) throw erreur(400, 'Le mot de passe doit avoir au moins 8 caractères');
    if (Buffer.byteLength(password) > 72) throw erreur(400, 'Le mot de passe est trop long');
    try {
      await User.create({ fullname, email, password: await bcrypt.hash(password, 10) });
    } catch (e) {
      if (e.code === 11000) throw erreur(409, 'Un compte existe déjà avec cet email');
      throw e;
    }
    res.status(201).json({ success: true });
  });

  app.post('/api/login', limiteConnexion, async (req, res) => {
    const email = texte(req.body?.email).trim().toLowerCase();
    const user = email ? await User.findOne({ email }) : null;
    const bon = await bcrypt.compare(texte(req.body?.password), user?.password || hashInconnu);
    if (!user || !bon) throw erreur(401, 'Email ou mot de passe incorrect');
    const token = jwt.sign({ id: user._id }, secret, { expiresIn: '7d' });
    res.json({ success: true, token, user: { fullname: user.fullname } });
  });

  // === JOUEURS ===
  const CHAMPS_JOUEUR = ['name', 'position', 'note', 'traits'];

  app.get('/api/players', auth, async (req, res) => {
    res.json({ success: true, players: await Player.find({ proprietaire: req.userId }) });
  });

  app.post('/api/players', auth, async (req, res) => {
    const player = await Player.create({ ...choisir(req.body, CHAMPS_JOUEUR), proprietaire: req.userId });
    res.status(201).json({ success: true, player });
  });

  app.put('/api/players/:id', auth, async (req, res) => {
    const player = await trouver(Player, req);
    player.set(choisir(req.body, CHAMPS_JOUEUR));
    await player.save();
    res.json({ success: true, player });
  });

  app.delete('/api/players/:id', auth, async (req, res) => {
    await (await trouver(Player, req)).deleteOne();
    res.json({ success: true });
  });

  // === MATCHS ===
  const CHAMPS_MATCH = ['nom', 'date', 'heure', 'terrain', 'prixTotal', 'localisation'];

  app.get('/api/matches', auth, async (req, res) => {
    const matches = await Match.find({ proprietaire: req.userId }).sort({ date: -1, heure: -1 });
    res.json({ success: true, matches });
  });

  // La feuille de match est remplie ici, avec les joueurs du compte.
  app.post('/api/matches', auth, async (req, res) => {
    const joueurs = await Player.find({ proprietaire: req.userId });
    const match = await Match.create({
      ...choisir(req.body, CHAMPS_MATCH),
      proprietaire: req.userId,
      feuilleDeMatch: joueurs.map(j => ({ joueurId: j._id, nom: j.name }))
    });
    res.status(201).json({ success: true, match });
  });

  app.put('/api/matches/:id', auth, async (req, res) => {
    const match = await trouver(Match, req);
    match.set(choisir(req.body, CHAMPS_MATCH));
    await match.save();
    res.json({ success: true, match });
  });

  app.delete('/api/matches/:id', auth, async (req, res) => {
    await (await trouver(Match, req)).deleteOne();
    res.json({ success: true });
  });

  // Ajoute à la feuille un joueur arrivé après la création du match.
  app.post('/api/matches/:id/feuille', auth, async (req, res) => {
    const match = await trouver(Match, req);
    const joueur = await Player.findOne({ _id: texte(req.body?.joueurId), proprietaire: req.userId });
    if (!joueur) throw erreur(404, 'Joueur introuvable');
    if (match.feuilleDeMatch.some(l => joueur._id.equals(l.joueurId))) throw erreur(409, 'Joueur déjà inscrit');
    match.feuilleDeMatch.push({ joueurId: joueur._id, nom: joueur.name });
    await match.save();
    res.status(201).json({ success: true, match });
  });

  // Présence et paiement d'une seule ligne : deux changements à la suite ne s'effacent pas.
  app.patch('/api/matches/:id/feuille/:ligne', auth, async (req, res) => {
    const match = await trouver(Match, req);
    const ligne = match.feuilleDeMatch.id(req.params.ligne);
    if (!ligne) throw erreur(404, 'Ligne introuvable');
    ligne.set(choisir(req.body, ['present', 'montantPaye']));
    ligne.paye = ligne.montantPaye > 0;
    await match.save();
    res.json({ success: true, ligne });
  });

  // === RÈGLES DU JEU ===
  app.get('/api/regles', auth, async (req, res) => {
    const user = await User.findById(req.userId);
    if (!user) throw erreur(401, 'Compte introuvable');
    res.json({ success: true, regles: user.regles, accepteesLe: user.reglesAccepteesLe });
  });

  app.put('/api/regles', auth, async (req, res) => {
    const user = await User.findById(req.userId);
    if (!user) throw erreur(401, 'Compte introuvable');
    if (Array.isArray(req.body?.regles)) {
      if (req.body.regles.length > 50) throw erreur(400, 'Trop de règles');
      user.regles = req.body.regles;
      user.reglesAccepteesLe = null; // des règles changées sont à relire
    }
    if (req.body?.acceptees === true) user.reglesAccepteesLe = new Date();
    await user.save();
    res.json({ success: true, regles: user.regles, accepteesLe: user.reglesAccepteesLe });
  });

  // === ACCUEIL ===
  app.get('/api/dashboard', auth, async (req, res) => {
    const [jour, heure] = maintenantAuMaroc();
    const prochainMatch = await Match.findOne({
      proprietaire: req.userId,
      $or: [{ date: { $gt: jour } }, { date: jour, heure: { $gte: heure } }]
    }).sort({ date: 1, heure: 1 });

    const [caisse] = await Match.aggregate([
      { $match: { proprietaire: new mongoose.Types.ObjectId(req.userId) } },
      { $unwind: '$feuilleDeMatch' },
      { $group: { _id: null, total: { $sum: '$feuilleDeMatch.montantPaye' } } }
    ]);
    res.json({ success: true, prochainMatch, totalCaisse: caisse?.total || 0 });
  });

  app.get('/', (req, res) => res.send('Yallah Nl3bo : serveur en marche'));

  app.use((e, req, res, next) => {
    if (res.headersSent) return next(e);
    if (e.name === 'ValidationError') {
      const premiere = Object.values(e.errors)[0];
      return res.status(400).json({ success: false, msg: premiere?.name === 'CastError' ? `Valeur invalide : ${premiere.path}` : premiere?.message });
    }
    if (e.name === 'CastError') return res.status(400).json({ success: false, msg: 'Identifiant invalide' });
    if (e.public) return res.status(e.status).json({ success: false, msg: e.message });
    if (e.status >= 400 && e.status < 500) return res.status(e.status).json({ success: false, msg: 'Requête illisible' });
    console.error(e);
    res.status(500).json({ success: false, msg: 'Erreur du serveur' });
  });

  return app;
}

module.exports = { creerApp, maintenantAuMaroc };
