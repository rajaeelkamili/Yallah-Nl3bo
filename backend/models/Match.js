const mongoose = require('mongoose');

function dateReelle(texte) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texte)) return false;
  const d = new Date(`${texte}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(texte);
}

const matchSchema = new mongoose.Schema({
  proprietaire: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  nom: { type: String, default: 'Match du Jour', maxlength: 80 },
  date: { type: String, required: true, validate: { validator: dateReelle, message: 'Date invalide (AAAA-MM-JJ)' } },
  heure: { type: String, required: true, match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Heure invalide (HH:MM)'] },
  terrain: { type: String, default: 'City Foot Casablanca', maxlength: 120 },
  prixTotal: { type: Number, default: 300, min: 0, max: 100000, required: true },

  localisation: {
    adresse: { type: String, default: '' },
    latitude: { type: Number, default: null, min: -90, max: 90 },
    longitude: { type: Number, default: null, min: -180, max: 180 }
  },

  feuilleDeMatch: [{
    joueurId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
    nom: { type: String, default: '' }, // gardé pour les comptes si le joueur est supprimé ensuite
    present: { type: Boolean, default: true },
    paye: { type: Boolean, default: false },
    montantPaye: { type: Number, default: 0, min: 0, max: 100000, required: true }
  }],

  creeLe: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Match', matchSchema);
