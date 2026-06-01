import React, { useState, useEffect } from "react";
import { fetchWarehouses, createWarehouse, updateWarehouse, deleteWarehouse } from "../../controllers/warehouseController";
import { initWarehouseForm } from "../../models/warehouseModel";

const LOCATIONS = ["Kigali", "Kicukiro", "Nyarugenge", "Gasabo", "Huye", "Rubavu", "Musanze", "Muhanga", "Nyagatare", "Rusizi", "Other"];

const Warehouse = () => {
  const [warehouses, setWarehouses] = useState([]);
  const [openModal, setOpenModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [form, setForm] = useState(initWarehouseForm);
  const [editForm, setEditForm] = useState(initWarehouseForm);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("");

  useEffect(() => { loadData(); }, []);

  const showNotification = (message, type = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const loadData = async () => {
    try { setWarehouses(await fetchWarehouses()); }
    catch (err) { showNotification("Failed to load warehouses!", "error"); }
  };

  const filteredWarehouses = warehouses.filter((w) => {
    const matchSearch = !search || w.warehouseName.toLowerCase().includes(search.toLowerCase()) || w.warehouseCode.toLowerCase().includes(search.toLowerCase());
    const matchLocation = !locationFilter || w.warehouseLocation === locationFilter;
    return matchSearch && matchLocation;
  });

  const locationCounts = {};
  warehouses.forEach((w) => { locationCounts[w.warehouseLocation] = (locationCounts[w.warehouseLocation] || 0) + 1; });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await createWarehouse(form);
      setForm(initWarehouseForm);
      setOpenModal(false);
      loadData();
      showNotification("Warehouse created successfully!");
    } catch (error) {
      showNotification(error.response?.data?.message || "Failed to create warehouse!", "error");
    } finally { setLoading(false); }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    try {
      await updateWarehouse(editId, editForm);
      setEditForm(initWarehouseForm);
      setEditId(null);
      setEditModal(false);
      loadData();
      showNotification("Warehouse updated successfully!");
    } catch (error) {
      showNotification(error.response?.data?.message || "Failed to update warehouse!", "error");
    } finally { setEditLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this warehouse?")) return;
    try { await deleteWarehouse(id); loadData(); showNotification("Warehouse deleted successfully!"); }
    catch (error) { showNotification(error.response?.data?.message || "Failed to delete warehouse!", "error"); }
  };

  const openEditModal = (wh) => {
    setEditForm({
      warehouseCode: wh.warehouseCode,
      warehouseName: wh.warehouseName,
      warehouseLocation: wh.warehouseLocation,
    });
    setEditId(wh._id);
    setEditModal(true);
  };

  const renderForm = (data, setData, submitLabel, loadingState) => (
    <form onSubmit={submitLabel === "Add Warehouse" ? handleSubmit : handleEdit} className="space-y-3">
      <input className="input-field" placeholder="Warehouse Code" value={data.warehouseCode} onChange={(e) => setData({ ...data, warehouseCode: e.target.value })} required />
      <input className="input-field" placeholder="Warehouse Name" value={data.warehouseName} onChange={(e) => setData({ ...data, warehouseName: e.target.value })} required />
      <select className="input-field" value={data.warehouseLocation} onChange={(e) => setData({ ...data, warehouseLocation: e.target.value })} required>
        <option value="">Select Location</option>
        {LOCATIONS.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
      </select>
      <button type="submit" className="btn" disabled={loadingState} style={{ width: "100%" }}>{loadingState ? "Processing..." : submitLabel}</button>
    </form>
  );

  const uniqueLocations = [...new Set(warehouses.map((w) => w.warehouseLocation))];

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
            <h1>Warehouse Management</h1>
            <p>{warehouses.length} warehouse{warehouses.length !== 1 ? "s" : ""} across {uniqueLocations.length} location{uniqueLocations.length !== 1 ? "s" : ""}</p>
          </div>
          <button onClick={() => { setForm({ ...initWarehouseForm, warehouseCode: `WH-${Date.now()}` }); setOpenModal(true); }} className="btn">+ Add Warehouse</button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: "Total Warehouses", value: warehouses.length },
            { label: "Unique Locations", value: uniqueLocations.length },
            { label: "Most Common Location", value: Object.entries(locationCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A" },
            { label: "Coverage", value: `${uniqueLocations.length} / ${LOCATIONS.length - 1} districts` },
          ].map((stat, i) => (
            <div key={i} className="dashboard-card">
              <p className="stat-label">{stat.label}</p>
              <p className="stat-value" style={{ fontSize: "1.2rem" }}>{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
            <h2 className="text-lg font-bold text-content">Warehouses</h2>
            <div className="filter-bar">
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 10, top: 8, fontSize: "0.85rem", color: "var(--text2)" }}>🔍</span>
                <input className="search-input" placeholder="Search warehouses..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 240 }} />
              </div>
              <select className="input-field" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} style={{ width: "auto", minWidth: 130 }}>
                <option value="">All Locations</option>
                {LOCATIONS.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
              </select>
            </div>
          </div>
          <div className="table-container">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: "2px solid var(--border)" }}>
                  <th className="text-left py-3 px-4 font-semibold text-content">Code</th>
                  <th className="text-left py-3 px-4 font-semibold text-content">Warehouse Name</th>
                  <th className="text-left py-3 px-4 font-semibold text-content">Location</th>
                  <th className="text-center py-3 px-4 font-semibold text-content">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredWarehouses.length === 0 ? (
                  <tr><td colSpan="4" className="text-center py-8 text-muted">{warehouses.length === 0 ? "No warehouses created yet." : "No warehouses match your search."}</td></tr>
                ) : (
                  filteredWarehouses.map((wh, index) => (
                    <tr key={wh._id} className="animate-slide-up" style={{ animationDelay: `${index * 0.03}s`, borderBottom: "1px solid var(--border)" }}>
                      <td className="py-3 px-4 font-mono font-medium text-content">{wh.warehouseCode}</td>
                      <td className="py-3 px-4 text-content font-medium">{wh.warehouseName}</td>
                      <td className="py-3 px-4">
                        <span className="badge-success" style={{ background: "var(--bg3)", color: "var(--text)" }}>{wh.warehouseLocation}</span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-2 justify-center">
                          <button onClick={() => openEditModal(wh)} className="btn">Edit</button>
                          <button onClick={() => handleDelete(wh._id)} className="btn-danger">Delete</button>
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
              <h3 className="modal-title mb-0">Add New Warehouse</h3>
              <button onClick={() => setOpenModal(false)} className="btn">✕</button>
            </div>
            {renderForm(form, setForm, "Add Warehouse", loading)}
          </div>
        </div>
      )}

      {editModal && (
        <div className="overlay animate-fade-in" onClick={() => setEditModal(false)}>
          <div className="modal animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="modal-title mb-0">Edit Warehouse</h3>
              <button onClick={() => setEditModal(false)} className="btn">✕</button>
            </div>
            {renderForm(editForm, setEditForm, "Update Warehouse", editLoading)}
          </div>
        </div>
      )}
    </div>
  );
};

export default Warehouse;
