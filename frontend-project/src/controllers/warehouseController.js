import axios from "axios";

const base = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const setAuthHeader = () => {
  const token = localStorage.getItem("token");
  axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
};

export const fetchWarehouses = async () => {
  setAuthHeader();
  const res = await axios.get(`${base}/warehouses`);
  return res.data;
};

export const createWarehouse = async (data) => {
  setAuthHeader();
  const res = await axios.post(`${base}/warehouses`, data);
  return res.data;
};

export const updateWarehouse = async (id, data) => {
  setAuthHeader();
  const res = await axios.put(`${base}/warehouses/${id}`, data);
  return res.data;
};

export const deleteWarehouse = async (id) => {
  setAuthHeader();
  const res = await axios.delete(`${base}/warehouses/${id}`);
  return res.data;
};
