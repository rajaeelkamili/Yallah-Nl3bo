require('dotenv').config();
const mongoose = require('mongoose');
const { creerApp } = require('./app');

const { MONGODB_URI, JWT_SECRET = '', PORT = 3000, CORS_ORIGIN } = process.env;

if (!MONGODB_URI) {
  console.error('MONGODB_URI manque dans backend/.env');
  process.exit(1);
}
if (JWT_SECRET.length < 32) {
  console.error('JWT_SECRET doit avoir au moins 32 caractères. Pour en créer un : npm run secret');
  process.exit(1);
}

mongoose.connect(MONGODB_URI)
  .then(() => {
    const app = creerApp({ secret: JWT_SECRET, origines: CORS_ORIGIN?.split(',') });
    app.listen(PORT, '0.0.0.0', () => console.log(`Yallah Nl3bo : serveur prêt sur le port ${PORT}`));
  })
  .catch(err => {
    console.error('Connexion à MongoDB impossible :', err.message);
    process.exit(1);
  });
