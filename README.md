# ⚽ Yallah Nl3bo

> Application mobile de gestion de matchs de football amateur au Maroc

![React Native](https://img.shields.io/badge/React_Native-0.81-61DAFB?style=flat&logo=react&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-54-000020?style=flat&logo=expo&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=flat&logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=flat&logo=mongodb&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=flat)

---

## 📱 Aperçu

**Yallah Nl3bo** est une application full-stack permettant aux joueurs de football amateur marocains d'organiser et gérer leurs matchs, équipes, et vestiaires facilement depuis leur téléphone.

---

## ✨ Fonctionnalités

- 🔐 **Comptes séparés** — chaque organisateur ne voit que ses joueurs, ses matchs et ses règles
- 🏠 **Accueil** — le prochain match à venir et la caisse
- ⚽ **Matchs** — présences, cotisation par joueur, montants payés et reste à payer
- 👕 **Vestiaire** — joueurs, postes et notes de 1 à 5
- 🎯 **Techkila** — équipes tirées au sort (*Zher*) ou équilibrées (*Mizan*) parmi les présents du match, à partager en image
- 📋 **Conditions** — règles du jeu modifiables et enregistrées
- 🗺️ **Position du terrain** — enregistrée avec le match, à ouvrir dans la carte ou à envoyer par WhatsApp

**Mizan** donne le même nombre de joueurs à chaque équipe, partage les gardiens, puis cherche le plus petit écart de notes possible. Les tests comparent son résultat à tous les partages possibles sur 200 groupes.

---

## 🛠️ Stack Technique

### Frontend (React Native / Expo)

| Technologie | Usage |
|---|---|
| React Native 0.81 + Expo 54 | Framework mobile |
| React Navigation (Stack + Bottom Tabs) | Navigation |
| Axios | Requêtes API |
| AsyncStorage | Stockage local (token JWT) |
| react-native-maps | Carte des terrains |
| expo-av | Sons d'ambiance |
| lottie-react-native | Animations |
| expo-linear-gradient | Dégradés UI |

### Backend (Node.js / Express)

| Technologie | Usage |
|---|---|
| Express 5 | Serveur REST API |
| MongoDB + Mongoose | Base de données |
| bcryptjs | Hachage des mots de passe |
| jsonwebtoken | Authentification JWT |
| dotenv | Variables d'environnement |

---

## 📁 Structure du projet

```
YallahNl3bo/
├── backend/
│   ├── models/             ← User, Player, Match
│   ├── scripts/attribuer.js
│   ├── test/
│   ├── app.js              ← routes de l'API
│   ├── server.js           ← démarrage
│   ├── .env.example        ← à renommer en .env
│   └── package.json
└── frontend/
    ├── src/
    │   ├── api/
    │   │   └── client.js
    │   ├── components/
    │   │   └── Loader.js
    │   ├── screens/
    │   │   ├── HomeScreen.js
    │   │   ├── LoginScreen.js
    │   │   ├── MatchScreen.js
    │   │   ├── TechkilaScreen.js
    │   │   ├── VestiaireScreen.js
    │   │   ├── ConditionsScreen.js
    │   │   └── MoroccanBackground.js
    │   ├── equipes.js      ← formation des équipes
    │   ├── dates.js
    │   └── config.js
    ├── test/
    ├── App.js
    └── package.json
```

---

## 🚀 Installation

### Prérequis

- [Node.js](https://nodejs.org/) ≥ 18
- [MongoDB](https://www.mongodb.com/) local ou Atlas
- [Expo Go](https://expo.dev/client) sur votre téléphone (ou émulateur Android/iOS)

### Backend

```bash
cd backend

# Installer les dépendances
npm install

# Configurer l'environnement
cp .env.example .env
npm run secret        # copier le résultat dans JWT_SECRET

# Lancer le serveur
npm start
# ou, avec redémarrage automatique :
npm run dev
```

### Frontend

```bash
cd frontend

# Installer les dépendances
npm install

# Lancer l'application
npx expo start
```

Puis scanner le QR code avec Expo Go, ou appuyer sur `a` pour Android / `i` pour iOS.

---

## ⚙️ Configuration

Créer un fichier `.env` dans `backend/` à partir du fichier `.env.example` :

```env
MONGODB_URI=mongodb://127.0.0.1:27017/koratime
JWT_SECRET=            # au moins 32 caractères : npm run secret
PORT=3000
```

Le serveur ne démarre pas sans secret assez long. L'application trouve seule l'adresse de l'ordinateur qui lance Expo ; pour un autre serveur, donner `EXPO_PUBLIC_API_URL=http://adresse:3000`.

**Données d'avant la séparation des comptes** : `npm run attribuer -- email@exemple.com` les donne à ce compte.

---

## ✅ Tests

```bash
cd backend && npm test     # API : comptes, connexion, matchs, paiements
cd frontend && npm test    # équipes, cotisation, dates
```

Aucune base à installer : les tests de l'API utilisent un petit remplaçant de MongoDB en mémoire. Sur GitHub, ils tournent aussi sur un vrai MongoDB.

---

## 📸 Screenshots

> ![Logo App](docs/screenshots/image-17.png)
![Register page](docs/screenshots/image.png)
![Login page](docs/screenshots/image-1.png)
![Home page](docs/screenshots/image-2.png)
![Vestiaire page](docs/screenshots/image-3.png)
![Add player](docs/screenshots/image-4.png)
![Match page](docs/screenshots/image-9.png)
![Match localisation by WhatsApp message](docs/screenshots/image-11.png)
![Match localisation Maps](docs/screenshots/image-10.png)
![New Match](docs/screenshots/image-12.png)
![Add Localisation](docs/screenshots/image-13.png)
![Techkila page](docs/screenshots/image-14.png)
![Techkila page 2](docs/screenshots/image-15.png)
![Techkila page 3](docs/screenshots/image-16.png)
![Conditions page](docs/screenshots/image-5.png)
![Conditions page 2](docs/screenshots/image-6.png)
![Add Condition](docs/screenshots/image-7.png)
![Edit Condition](docs/screenshots/image-8.png)
---

## 👩‍💻 Auteures

**Rajae Elkamili** : [GitHub](https://github.com/rajaeelkamili) · [LinkedIn](https://linkedin.com/in/rajae-elkamili)  
**Ibtissam Iraoui** : [GitHub](https://github.com/IbtissamIraoui)

---

## 📄 Licence

Ce projet est sous licence MIT — voir le fichier [LICENSE](LICENSE) pour plus de détails.