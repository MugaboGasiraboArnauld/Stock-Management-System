import axios from "axios";

const base = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const setAuthHeader = () => {
  const token = localStorage.getItem("token");
  axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
};

export const fetchProducts = async () => {
  setAuthHeader();
  const res = await axios.get(`${base}/products`);
  return res.data;
};

export const createProduct = async (data) => {
  setAuthHeader();
  const res = await axios.post(`${base}/products`, data);
  return res.data;
};

export const updateProduct = async (id, data) => {
  setAuthHeader();
  const res = await axios.put(`${base}/products/${id}`, data);
  return res.data;
};

export const deleteProduct = async (id) => {
  setAuthHeader();
  const res = await axios.delete(`${base}/products/${id}`);
  return res.data;
};
