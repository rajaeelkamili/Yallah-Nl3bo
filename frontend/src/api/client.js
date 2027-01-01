import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SERVER_IP } from '../config';

const client = axios.create({ baseURL: SERVER_IP, timeout: 10000 });

client.interceptors.request.use(async config => {
  const token = await AsyncStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Appelé quand la session n'est plus valable : l'application revient à la connexion.
let sessionFinie = () => {};
export const surSessionFinie = fonction => { sessionFinie = fonction; };

client.interceptors.response.use(reponse => reponse, async erreur => {
  if (erreur.response?.status === 401 && erreur.config?.headers?.Authorization) {
    await AsyncStorage.removeItem('token');
    sessionFinie();
  }
  return Promise.reject(erreur);
});

export const messageErreur = (erreur, defaut) => erreur?.response?.data?.msg || defaut;

export default client;
