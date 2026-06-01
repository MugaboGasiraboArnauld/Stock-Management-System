import React, { useState, useEffect } from "react";
import { fetchTransactions, createTransaction, updateTransaction, deleteTransaction } from "../../controllers/transactionController";
import { fetchProducts } from "../../controllers/productController";
import { fetchWarehouses } from "../../controllers/warehouseController";
import { initTransactionForm, TRANSACTION_TYPES } from "../../models/transactionModel";

const Transaction = () => {
  const [transactions, setTransactions] = useState([]);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [openModal, setOpenModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [form, setForm] = useState(initTransactionForm);
  const [editForm, setEditForm] = useState(initTransactionForm);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [initialEditForm, setInitialEditForm] = useState(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  useEffect(() => { loadData(); }, []);

  const showNotification = (message, type = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const loadData = async () => {
    try {
      setTransactions(await fetchTransactions());
      setProducts(await fetchProducts());
      setWarehouses(await fetchWarehouses());
    } catch (err) { showNotification("Failed to load data!", "error"); }
  };

  const getProductName = (code) => {
    const p = products.find((x) => x.productCode === code);
    return p ? `${p.productCode} - ${p.productName}` : code;
  };

  const getProductNameOnly = (code) => {
    const p = products.find((x) => x.productCode === code);
    return p ? p.productName : code;
  };

  const getWarehouseName = (code) => {
    const w = warehouses.find((x) => x.warehouseCode === code);
    return w ? `${w.warehouseCode} - ${w.warehouseName}` : code;
  };

  const filteredTransactions = transactions.filter((t) => {
    const productName = getProductNameOnly(t.productCode).toLowerCase();
    const matchSearch = !search || productName.includes(search.toLowerCase()) || t.productCode.toLowerCase().includes(search.toLowerCase());
    const matchType = !typeFilter || t.transactionType === typeFilter;
    return matchSearch && matchType;
  });

  const stockIn = filteredTransactions.filter((t) => t.transactionType === "Stock In").reduce((s, t) => s + Number(t.quantityMoved || 0), 0);
  const stockOut = filteredTransactions.filter((t) => t.transactionType === "Stock Out").reduce((s, t) => s + Number(t.quantityMoved || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await createTransaction(form);
      setForm(initTransactionForm);
      setOpenModal(false);
      loadData();
      showNotification("Transaction created successfully!");
    } catch (error) {
      showNotification(error.response?.data?.message || "Failed to create transaction!", "error");
    } finally { setLoading(false); }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    try {
      await updateTransaction(editId, editForm);
      setEditForm(initTransactionForm);
      setEditId(null);
      setEditModal(false);
      loadData();
      showNotification("Transaction updated successfully!");
    } catch (error) {
      showNotification(error.response?.data?.message || "Failed to update transaction!", "error");
    } finally { setEditLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this transaction?")) return;
    try { await deleteTransaction(id); loadData(); showNotification("Transaction deleted successfully!"); }
    catch (error) { showNotification(error.response?.data?.message || "Failed to delete transaction!", "error"); }
  };

  const openEditModal = (tx) => {
    const formData = {
      productCode: tx.productCode,
      warehouseCode: tx.warehouseCode,
      transactionDate: tx.transactionDate ? tx.transactionDate.split("T")[0] : "",
      quantityMoved: tx.quantityMoved,
      transactionType: tx.transactionType,
    };
    setEditForm(formData);
    setInitialEditForm(JSON.stringify(formData));
    setEditId(tx._id);
    setEditModal(true);
  };

  const handleCloseEditModal = () => {
    if (initialEditForm && JSON.stringify(editForm) !== initialEditForm) {
      if (!window.confirm("Discard unsaved changes?")) return;
    }
    setEditModal(false);
  };

  const renderFormFields = (data, setData) => (
    <>
      <select className="input-field" value={data.productCode} onChange={(e) => setData({ ...data, productCode: e.target.value })} required>
        <option value="">Select Product</option>
        {products.map((p) => <option key={p.productCode} value={p.productCode}>{p.productCode} - {p.productName}</option>)}
      </select>
      <select className="input-field" value={data.warehouseCode} onChange={(e) => setData({ ...data, warehouseCode: e.target.value })} required>
        <option value="">Select Warehouse</option>
        {warehouses.map((w) => <option key={w.warehouseCode} value={w.warehouseCode}>{w.warehouseCode} - {w.warehouseName}</option>)}
      </select>
      <div className="form-row">
        <input className="input-field" type="date" value={data.transactionDate} onChange={(e) => setData({ ...data, transactionDate: e.target.value })} required />
        <input className="input-field" placeholder="Quantity Moved" type="number" min="1" value={data.quantityMoved} onChange={(e) => setData({ ...data, quantityMoved: e.target.value })} required />
      </div>
      <select className="input-field" value={data.transactionType} onChange={(e) => setData({ ...data, transactionType: e.target.value })} required>
        <option value="">Transaction Type</option>
        {TRANSACTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
      </select>
    </>
  );

  return (
    <div className="bg-page p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {notification && (
          <div className="mb-4 p-3 rounded-lg text-sm font-medium flex items-center justify-between" style={{ background: notification.type === "error" ? "#fee2e2" : "#dcfce7", color: notification.type === "error" ? "#991b1b" : "#166534" }}>
            <span>{notification.message}</span>
            <button className="font-bold ml-4" style={{ background: "none", border: "none", cursor: "pointer", color: "inherit" }} onClick={() => setNotification(null)}>✕</button>
          </div>
        )}

        <div className="page-header animate-fade-in">
          <div>
            <h1>Stock Transactions</h1>
            <p>{transactions.length} transaction{transactions.length !== 1 ? "s" : ""} recorded</p>
          </div>
          <button onClick={() => setOpenModal(true)} className="btn">+ New Transaction</button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: "Total Transactions", value: transactions.length },
            { label: "Stock In (filtered)", value: `${stockIn} units` },
            { label: "Stock Out (filtered)", value: `${stockOut} units` },
            { label: "Net Movement", value: `${stockIn - stockOut >= 0 ? "+" : ""}${(stockIn - stockOut).toLocaleString()}` },
          ].map((stat, i) => (
            <div key={i} className="dashboard-card">
              <p className="stat-label">{stat.label}</p>
              <p className="stat-value" style={{ fontSize: "1.2rem" }}>{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
            <h2 className="text-lg font-bold text-content">Transactions</h2>
            <div className="filter-bar">
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 10, top: 8, fontSize: "0.85rem", color: "var(--text2)" }}>🔍</span>
                <input className="search-input" placeholder="Search by product..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 240 }} />
              </div>
              <select className="input-field" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={{ width: "auto", minWidth: 130 }}>
                <option value="">All Types</option>
                {TRANSACTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div className="table-container">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: "2px solid var(--border)" }}>
                  <th className="text-left py-3 px-4 font-semibold text-content">Product</th>
                  <th className="text-left py-3 px-4 font-semibold text-content">Warehouse</th>
                  <th className="text-left py-3 px-4 font-semibold text-content">Type</th>
                  <th className="text-right py-3 px-4 font-semibold text-content">Qty</th>
                  <th className="text-right py-3 px-4 font-semibold text-content">Date</th>
                  <th className="text-center py-3 px-4 font-semibold text-content">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.length === 0 ? (
                  <tr><td colSpan="6" className="text-center py-8 text-muted">{transactions.length === 0 ? "No transactions recorded yet." : "No transactions match your search."}</td></tr>
                ) : (
                  filteredTransactions.map((tx, index) => (
                    <tr key={tx._id} className="animate-slide-up" style={{ animationDelay: `${index * 0.03}s`, borderBottom: "1px solid var(--border)" }}>
                      <td className="py-3 px-4 font-medium text-content">{getProductName(tx.productCode)}</td>
                      <td className="py-3 px-4 text-content">{getWarehouseName(tx.warehouseCode)}</td>
                      <td className="py-3 px-4">
                        <span className={tx.transactionType === "Stock In" ? "badge-success" : "badge-danger"}>{tx.transactionType}</span>
                      </td>
                      <td className="py-3 px-4 text-right text-content font-medium">{tx.quantityMoved}</td>
                      <td className="py-3 px-4 text-right text-content text-sm">{tx.transactionDate ? new Date(tx.transactionDate).toLocaleDateString() : ""}</td>
                      <td className="py-3 px-4">
                        <div className="flex gap-2 justify-center">
                          <button onClick={() => openEditModal(tx)} className="btn">Edit</button>
                          <button onClick={() => handleDelete(tx._id)} className="btn-danger">Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {openModal && (
        <div className="overlay animate-fade-in" onClick={() => setOpenModal(false)}>
          <div className="modal animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="modal-title mb-0">New Transaction</h3>
              <button onClick={() => setOpenModal(false)} className="btn">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              {renderFormFields(form, setForm)}
              <button type="submit" className="btn" disabled={loading} style={{ width: "100%" }}>{loading ? "Processing..." : "Add Transaction"}</button>
            </form>
          </div>
        </div>
      )}

      {editModal && (
        <div className="overlay animate-fade-in" onClick={handleCloseEditModal}>
          <div className="modal animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="modal-title mb-0">Edit Transaction</h3>
              <button onClick={handleCloseEditModal} className="btn">✕</button>
            </div>
            <form onSubmit={handleEdit} className="space-y-3">
              {renderFormFields(editForm, setEditForm)}
              <button type="submit" className="btn" disabled={editLoading} style={{ width: "100%" }}>{editLoading ? "Processing..." : "Update Transaction"}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Transaction;
