const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  fullname: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  // Règles du jeu écrites par l'organisateur ; null tant qu'il garde celles de l'application
  regles: {
    type: [{ _id: false, id: String, titre: { type: String, required: true }, texte: { type: String, required: true } }],
    default: null
  },
  reglesAccepteesLe: { type: Date, default: null }
});

module.exports = mongoose.model('User', userSchema);
