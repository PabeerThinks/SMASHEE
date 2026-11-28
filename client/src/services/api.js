import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' }
});

// Interceptor for error logging
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message = err.response?.data?.error || err.message || 'Unknown error';
    return Promise.reject(new Error(message));
  }
);

// Tournament APIs
export const createTournament = (data) => api.post('/tournaments', data);
export const getTournamentByCode = (code) => api.get(`/tournaments/${code}`);
export const getTournamentOverview = (code) => api.get(`/tournaments/${code}/overview`);

// Team APIs
export const addTeams = (code, teams) => api.post(`/tournaments/${code}/teams`, { teams });
export const getTeams = (code) => api.get(`/tournaments/${code}/teams`);

// Match APIs
export const getFixtures = (code) => api.get(`/tournaments/${code}/fixtures`);
export const getStandings = (code) => api.get(`/tournaments/${code}/standings`);
export const updateMatchResult = (code, matchId, result) =>
  api.put(`/tournaments/${code}/matches/${matchId}`, result);

export default api;
