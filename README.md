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

- 🔐 **Authentification** — Inscription / connexion sécurisée avec JWT
- 🏠 **Accueil** — Vue d'ensemble des matchs disponibles
- ⚽ **Gestion de matchs** — Création, rejoindre et suivre un match en temps réel
- 👕 **Vestiaire** — Gestion des équipes et des joueurs
- 🎯 **Techkila** — Formation tactique des équipes
- 📋 **Conditions** — Règles du jeu et conditions de participation
- 🗺️ **Carte** — Localisation des terrains avec react-native-maps
- 🔊 **Ambiance** — Sons et animations football (Lottie, expo-av)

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
│   ├── models/
│   │   ├── Match.js
│   │   └── Player.js
│   ├── server.js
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
    │   └── config.js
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
# Éditer .env avec vos valeurs

# Lancer le serveur
node server.js
# ou avec nodemon :
npx nodemon server.js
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
JWT_SECRET=your_super_secret_key_here
PORT=3000
```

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

## 👩‍💻 Auteure

**Rajae El Kamili**  
[GitHub](https://github.com/rajaeelkamili) · [LinkedIn](https://linkedin.com/in/rajae-elkamili)

---

## 📄 Licence

Ce projet est sous licence MIT — voir le fichier [LICENSE](LICENSE) pour plus de détails.