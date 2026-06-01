import React, { useState, useEffect } from "react";
import { fetchProducts, createProduct, updateProduct, deleteProduct } from "../../controllers/productController";
import { CATEGORIES, initProductForm } from "../../models/productModel";

const Product = () => {
  const [products, setProducts] = useState([]);
  const [openModal, setOpenModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [form, setForm] = useState(initProductForm);
  const [editForm, setEditForm] = useState(initProductForm);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  useEffect(() => { loadData(); }, []);

  const showNotification = (message, type = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const loadData = async () => {
    try { setProducts(await fetchProducts()); }
    catch (err) { showNotification("Failed to load products!", "error"); }
  };

  const filteredProducts = products.filter((p) => {
    const matchSearch = !search || p.productName.toLowerCase().includes(search.toLowerCase()) || p.productCode.toLowerCase().includes(search.toLowerCase());
    const matchCategory = !categoryFilter || p.category === categoryFilter;
    return matchSearch && matchCategory;
  });

  const totalValue = filteredProducts.reduce((sum, p) => sum + (Number(p.quantityInStock || 0) * Number(p.unitPrice || 0)), 0);
  const totalQty = filteredProducts.reduce((sum, p) => sum + Number(p.quantityInStock || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await createProduct(form);
      setForm(initProductForm);
      setOpenModal(false);
      loadData();
      showNotification("Product created successfully!");
    } catch (error) {
      showNotification(error.response?.data?.message || error.message || "Failed to create product!", "error");
    } finally { setLoading(false); }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    try {
      await updateProduct(editId, editForm);
      setEditForm(initProductForm);
      setEditId(null);
      setEditModal(false);
      loadData();
      showNotification("Product updated successfully!");
    } catch (error) {
      showNotification(error.response?.data?.message || "Failed to update product!", "error");
    } finally { setEditLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    try { await deleteProduct(id); loadData(); showNotification("Product deleted successfully!"); }
    catch (error) { showNotification(error.response?.data?.message || "Failed to delete product!", "error"); }
  };

  const openEditModal = (prod) => {
    setEditForm({
      productCode: prod.productCode,
      productName: prod.productName,
      category: prod.category,
      quantityInStock: prod.quantityInStock,
      unitPrice: prod.unitPrice,
      supplierName: prod.supplierName,
      dateReceived: prod.dateReceived ? prod.dateReceived.split("T")[0] : "",
    });
    setEditId(prod._id);
    setEditModal(true);
  };

  const renderForm = (data, setData, submitLabel, loadingState) => (
    <form onSubmit={submitLabel === "Add Product" ? handleSubmit : handleEdit} className="space-y-3">
      <div className="form-row">
        <input className="input-field" placeholder="Product Code" value={data.productCode} onChange={(e) => setData({ ...data, productCode: e.target.value })} required />
        <select className="input-field" value={data.category} onChange={(e) => setData({ ...data, category: e.target.value })} required>
          <option value="">Category</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <input className="input-field" placeholder="Product Name" value={data.productName} onChange={(e) => setData({ ...data, productName: e.target.value })} required />
      <div className="form-row">
        <input className="input-field" placeholder="Quantity in Stock" type="number" min="0" value={data.quantityInStock} onChange={(e) => setData({ ...data, quantityInStock: e.target.value })} required />
        <input className="input-field" placeholder="Unit Price (RWF)" type="number" min="0" value={data.unitPrice} onChange={(e) => setData({ ...data, unitPrice: e.target.value })} required />
      </div>
      <input className="input-field" placeholder="Supplier Name" value={data.supplierName} onChange={(e) => setData({ ...data, supplierName: e.target.value })} required />
      <input className="input-field" type="date" value={data.dateReceived} onChange={(e) => setData({ ...data, dateReceived: e.target.value })} required />
      <button type="submit" className="btn" disabled={loadingState} style={{ width: "100%" }}>{loadingState ? "Processing..." : submitLabel}</button>
    </form>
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
            <h1>Product Management</h1>
            <p>{products.length} product{products.length !== 1 ? "s" : ""} registered</p>
          </div>
          <button onClick={() => { setForm({ ...initProductForm, productCode: `PRD-${Date.now()}` }); setOpenModal(true); }} className="btn">+ Add Product</button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: "Total Products", value: products.length },
            { label: "Total Stock", value: `${totalQty.toLocaleString()} units` },
            { label: "Categories", value: new Set(products.map((p) => p.category)).size },
            { label: "Stock Value", value: `${totalValue.toLocaleString()} RWF` },
          ].map((stat, i) => (
            <div key={i} className="dashboard-card">
              <p className="stat-label">{stat.label}</p>
              <p className="stat-value" style={{ fontSize: "1.2rem" }}>{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
            <h2 className="text-lg font-bold text-content">Products</h2>
            <div className="filter-bar">
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 10, top: 8, fontSize: "0.85rem", color: "var(--text2)" }}>🔍</span>
                <input className="search-input" placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 240 }} />
              </div>
              <select className="input-field" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={{ width: "auto", minWidth: 130 }}>
                <option value="">All Categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="table-container">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: "2px solid var(--border)" }}>
                  <th className="text-left py-3 px-4 font-semibold text-content">Code</th>
                  <th className="text-left py-3 px-4 font-semibold text-content">Product Name</th>
                  <th className="text-left py-3 px-4 font-semibold text-content">Category</th>
                  <th className="text-right py-3 px-4 font-semibold text-content">Qty</th>
                  <th className="text-right py-3 px-4 font-semibold text-content">Price</th>
                  <th className="text-left py-3 px-4 font-semibold text-content">Supplier</th>
                  <th className="text-left py-3 px-4 font-semibold text-content">Date</th>
                  <th className="text-center py-3 px-4 font-semibold text-content">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.length === 0 ? (
                  <tr><td colSpan="8" className="text-center py-8 text-muted">{products.length === 0 ? "No products registered yet." : "No products match your search."}</td></tr>
                ) : (
                  filteredProducts.map((prod, index) => (
                    <tr key={prod._id} className="animate-slide-up" style={{ animationDelay: `${index * 0.03}s`, borderBottom: "1px solid var(--border)" }}>
                      <td className="py-3 px-4 font-mono font-medium text-content">{prod.productCode}</td>
                      <td className="py-3 px-4 text-content font-medium">{prod.productName}</td>
                      <td className="py-3 px-4"><span className="badge-success" style={{ background: "var(--bg3)", color: "var(--text)" }}>{prod.category}</span></td>
                      <td className="py-3 px-4 text-right text-content">{prod.quantityInStock}</td>
                      <td className="py-3 px-4 text-right text-content">{Number(prod.unitPrice).toLocaleString()} RWF</td>
                      <td className="py-3 px-4 text-content">{prod.supplierName}</td>
                      <td className="py-3 px-4 text-content text-sm">{prod.dateReceived ? new Date(prod.dateReceived).toLocaleDateString() : ""}</td>
                      <td className="py-3 px-4">
                        <div className="flex gap-2 justify-center">
                          <button onClick={() => openEditModal(prod)} className="btn">Edit</button>
                          <button onClick={() => handleDelete(prod._id)} className="btn-danger">Delete</button>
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
              <h3 className="modal-title mb-0">Add New Product</h3>
              <button onClick={() => setOpenModal(false)} className="btn">✕</button>
            </div>
            {renderForm(form, setForm, "Add Product", loading)}
          </div>
        </div>
      )}

      {editModal && (
        <div className="overlay animate-fade-in" onClick={() => setEditModal(false)}>
          <div className="modal animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="modal-title mb-0">Edit Product</h3>
              <button onClick={() => setEditModal(false)} className="btn">✕</button>
            </div>
            {renderForm(editForm, setEditForm, "Update Product", editLoading)}
          </div>
        </div>
      )}
    </div>
  );
};

export default Product;
