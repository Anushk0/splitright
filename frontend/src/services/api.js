import axios from 'axios';

const API_BASE = "http://localhost:8080";

const api = axios.create({
  baseURL: `${API_BASE}/api`
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('splitright_token');
    
    // Explicitly check for validity to prevent "Bearer null" or "Bearer undefined"
    if (token && token !== 'null' && token !== 'undefined') {
      config.headers['Authorization'] = `Bearer ${token}`;
    } else {
      // Optional: Clear malformed token from storage
      if (token === 'null' || token === 'undefined') {
        localStorage.removeItem('splitright_token');
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // If we get a 401, it means our token is expired or invalid
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('splitright_token');
      localStorage.removeItem('splitright_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const registerUser = (name, email, password) => 
  api.post('/auth/register', { name, email, password });

export const loginUser = (email, password) => 
  api.post('/auth/login', { email, password });

// Group endpoints
export const createGroup = (name, createdBy) => 
  api.post('/groups', { name, createdBy });

export const addMember = (groupId, userId) => 
  api.post(`/groups/${groupId}/members`, { userId });

export const getGroupMembers = (groupId) => 
  api.get(`/groups/${groupId}/members`);

export const getGroup = (groupId) => 
  api.get(`/groups/${groupId}`);

// Expense endpoints
export const addExpense = (groupId, paidBy, amount, description, memberIds) => 
  api.post('/expenses', { groupId, paidBy, amount, description, memberIds });

export const getGroupExpenses = (groupId) => 
  api.get(`/expenses/group/${groupId}`);

export const deleteExpense = (expenseId) =>
  api.delete(`/expenses/${expenseId}`);

// Settlement endpoints
export const getGroupSettlements = (groupId) => 
  api.get(`/settlements/group/${groupId}`);

export const getGroupSettlementHistory = (groupId) => 
  api.get(`/settlements/group/${groupId}/history`);

export const markSettlementPaid = (settlementId) => 
  api.put(`/settlements/${settlementId}/pay`);

export default api;
