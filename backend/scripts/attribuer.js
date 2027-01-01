// Donne à un compte les joueurs et matchs créés avant la séparation des comptes.
// Usage : npm run attribuer -- email@exemple.com
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Player = require('../models/Player');
const Match = require('../models/Match');

async function attribuer(email) {
  const user = await User.findOne({ email: String(email).trim().toLowerCase() });
  if (!user) throw new Error(`Aucun compte avec l'email ${email}`);
  const sans = { proprietaire: { $exists: false } };
  const don = { $set: { proprietaire: user._id } };
  const joueurs = await Player.updateMany(sans, don);
  const matchs = await Match.updateMany(sans, don);
  return { joueurs: joueurs.modifiedCount, matchs: matchs.modifiedCount };
}

if (require.main === module) {
  mongoose.connect(process.env.MONGODB_URI)
    .then(() => attribuer(process.argv[2]))
    .then(r => console.log(`${r.joueurs} joueurs et ${r.matchs} matchs attribués`))
    .catch(e => { console.error(e.message); process.exitCode = 1; })
    .finally(() => mongoose.disconnect());
}

module.exports = { attribuer };
