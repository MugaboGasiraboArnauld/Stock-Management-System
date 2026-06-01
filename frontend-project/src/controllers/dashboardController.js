import axios from "axios";

const base = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const setAuthHeader = () => {
  const token = localStorage.getItem("token");
  axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
};

export const fetchDashboardData = async () => {
  setAuthHeader();
  const [prodRes, whRes, txRes] = await Promise.all([
    axios.get(`${base}/products`),
    axios.get(`${base}/warehouses`),
    axios.get(`${base}/transactions`),
  ]);
  return { products: prodRes.data, warehouses: whRes.data, transactions: txRes.data };
};
