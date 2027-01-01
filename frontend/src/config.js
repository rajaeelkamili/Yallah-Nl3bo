import Constants from 'expo-constants';

// Pendant le développement, le serveur tourne sur le même ordinateur qu'Expo :
// son adresse est reprise toute seule. Sinon, la donner dans EXPO_PUBLIC_API_URL.
const ordinateur = Constants.expoConfig?.hostUri?.split(':')[0] || 'localhost';

export const SERVER_IP = process.env.EXPO_PUBLIC_API_URL || `http://${ordinateur}:3000`;

export default SERVER_IP;
