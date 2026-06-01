import axios from "axios";

const base = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const setAuthHeader = () => {
  const token = localStorage.getItem("token");
  axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
};

export const fetchTransactions = async () => {
  setAuthHeader();
  const res = await axios.get(`${base}/transactions`);
  return res.data;
};

export const createTransaction = async (data) => {
  setAuthHeader();
  const res = await axios.post(`${base}/transactions`, data);
  return res.data;
};

export const updateTransaction = async (id, data) => {
  setAuthHeader();
  const res = await axios.put(`${base}/transactions/${id}`, data);
  return res.data;
};

export const deleteTransaction = async (id) => {
  setAuthHeader();
  const res = await axios.delete(`${base}/transactions/${id}`);
  return res.data;
};
