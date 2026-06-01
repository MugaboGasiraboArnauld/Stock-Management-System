import axios from "axios";

const base = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const setAuthHeader = () => {
  const token = localStorage.getItem("token");
  axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
};

export const fetchReportData = async () => {
  setAuthHeader();
  const [prodRes, txRes] = await Promise.all([
    axios.get(`${base}/reports/stock`),
    axios.get(`${base}/transactions`),
  ]);
  return { products: prodRes.data, transactions: txRes.data };
};

export const fetchPeriodTransactions = async (period) => {
  setAuthHeader();
  const res = await axios.get(`${base}/reports/transactions/${period}`);
  return res.data;
};
