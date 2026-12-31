const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  proprietaire: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 60 },
  position: { type: String, default: 'ATT', enum: ['GK', 'DEF', 'ATT'] },
  note: {
    type: Number, default: 3, min: 1, max: 5, required: true,
    validate: { validator: Number.isInteger, message: 'La note doit être un nombre entier de 1 à 5' }
  },
  traits: { type: String, default: '', maxlength: 120 }
});

module.exports = mongoose.model('Player', playerSchema);
