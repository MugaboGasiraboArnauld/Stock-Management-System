import React, { useState, useEffect } from "react";
import { fetchDashboardData } from "../../controllers/dashboardController";
import { createProduct } from "../../controllers/productController";
import { createWarehouse } from "../../controllers/warehouseController";
import { createTransaction } from "../../controllers/transactionController";
import { CATEGORIES, initProductForm } from "../../models/productModel";
import { initWarehouseForm } from "../../models/warehouseModel";
import { initTransactionForm, TRANSACTION_TYPES } from "../../models/transactionModel";
import Modal from "../components/Modal";

const LOCATIONS = ["Kigali", "Kicukiro", "Nyarugenge", "Gasabo", "Huye", "Rubavu", "Musanze", "Muhanga", "Other"];
const LOW_STOCK_THRESHOLD = 10;

const Dashboard = () => {
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [showProdModal, setShowProdModal] = useState(false);
  const [showWhModal, setShowWhModal] = useState(false);
  const [showTxModal, setShowTxModal] = useState(false);
  const [prodForm, setProdForm] = useState(initProductForm);
  const [whForm, setWhForm] = useState(initWarehouseForm);
  const [txForm, setTxForm] = useState(initTransactionForm);
  const [stockTab, setStockTab] = useState("all");

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const data = await fetchDashboardData();
      setProducts(data.products);
      setWarehouses(data.warehouses);
      setTransactions(data.transactions);
    } catch (err) { console.error(err); }
  };

  const totalStock = products.reduce((sum, p) => sum + Number(p.quantityInStock || 0), 0);
  const totalValue = products.reduce((sum, p) => sum + (Number(p.quantityInStock || 0) * Number(p.unitPrice || 0)), 0);
  const lowStockProducts = products.filter((p) => Number(p.quantityInStock) <= LOW_STOCK_THRESHOLD && Number(p.quantityInStock) > 0);
  const outOfStockProducts = products.filter((p) => Number(p.quantityInStock) === 0);
  const avgPrice = totalStock > 0 ? Math.round(totalValue / totalStock) : 0;

  const categorySummary = CATEGORIES.map((cat) => {
    const catProducts = products.filter((p) => p.category === cat);
    const catTotal = catProducts.reduce((sum, p) => sum + Number(p.quantityInStock || 0), 0);
    const catValue = catProducts.reduce((sum, p) => sum + (Number(p.quantityInStock || 0) * Number(p.unitPrice || 0)), 0);
    return { category: cat, count: catProducts.length, totalStock: catTotal, totalValue: catValue };
  }).filter((c) => c.count > 0);

  const latestTransactions = [...transactions].slice(0, 5);
  const maxQty = Math.max(...products.map((x) => Number(x.quantityInStock)), 1);

  const getProductName = (code) => {
    const p = products.find((x) => x.productCode === code);
    return p ? p.productName : code;
  };

  const getWarehouseName = (code) => {
    const w = warehouses.find((x) => x.warehouseCode === code);
    return w ? w.warehouseName : code;
  };

  const stockQtyColor = (qty) => {
    if (qty === 0) return "#ef4444";
    if (qty <= LOW_STOCK_THRESHOLD) return "#f59e0b";
    return "#22c55e";
  };

  const handleAddProd = async (e) => {
    e.preventDefault();
    try {
      await createProduct(prodForm);
      setProdForm(initProductForm);
      setShowProdModal(false);
      loadData();
    } catch (error) {
      if (error.response?.status === 409) {
        alert(error.response.data.message || "Product code already exists.");
      } else { console.error(error); }
    }
  };

  const handleAddWh = async (e) => {
    e.preventDefault();
    try {
      await createWarehouse(whForm);
      setWhForm(initWarehouseForm);
      setShowWhModal(false);
      loadData();
    } catch (error) {
      if (error.response?.status === 409) {
        alert(error.response.data.message || "Warehouse code already exists.");
      } else { console.error(error); }
    }
  };

  const handleAddTx = async (e) => {
    e.preventDefault();
    try {
      await createTransaction(txForm);
      setTxForm(initTransactionForm);
      setShowTxModal(false);
      loadData();
    } catch (error) {
      alert(error.response?.data?.message || "Transaction failed!");
      console.error(error);
    }
  };

  const stockView = stockTab === "low" ? lowStockProducts : stockTab === "out" ? outOfStockProducts : products;

  return (
    <div className="bg-page p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="page-header animate-fade-in">
          <div>
            <h1>Dashboard</h1>
            <p>Welcome back, {user.name || "User"} &mdash; here is your stock overview</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowTxModal(true)} className="btn">+ New Transaction</button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="dashboard-card interactive" onClick={() => { setProdForm({ ...initProductForm, productCode: `PRD-${Date.now()}` }); setShowProdModal(true); }} style={{ cursor: "pointer" }}>
            <p className="stat-label">Total Products</p>
            <p className="stat-value">{products.length}</p>
            {lowStockProducts.length > 0 && <p className="text-xs" style={{ color: "var(--text2)", marginTop: 4 }}>{lowStockProducts.length} low in stock</p>}
          </div>
          <div className="dashboard-card interactive" onClick={() => setShowWhModal(true)} style={{ cursor: "pointer" }}>
            <p className="stat-label">Warehouses</p>
            <p className="stat-value">{warehouses.length}</p>
          </div>
          <div className="dashboard-card">
            <p className="stat-label">Stock Value</p>
            <p className="stat-value">{totalValue.toLocaleString()} <span style={{ fontSize: "0.7rem", fontWeight: 600, color: "var(--text2)" }}>RWF</span></p>
          </div>
          <div className="dashboard-card">
            <p className="stat-label">Transactions</p>
            <p className="stat-value">{transactions.length}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          <div className="dashboard-card">
            <div className="section-title">Stock Overview by Category</div>
            {categorySummary.length === 0 ? (
              <div className="empty-state"><p>No products yet</p></div>
            ) : (
              <div className="space-y-4">
                {categorySummary.map((cat, i) => {
                  const pct = totalStock > 0 ? Math.round((cat.totalStock / totalStock) * 100) : 0;
                  return (
                    <div key={cat.category}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-semibold text-content">{cat.category}</span>
                        <span className="text-xs font-medium text-muted">{cat.totalStock.toLocaleString()} units</span>
                      </div>
                      <div className="stock-bar mb-1">
                        <div className="stock-bar-fill" style={{ width: `${pct}%`, background: `hsl(${i * 45}, 70%, 55%)` }} />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted">{cat.count} product{cat.count > 1 ? "s" : ""}</span>
                        <span className="text-xs font-medium text-muted">{cat.totalValue.toLocaleString()} RWF</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="dashboard-card">
            <div className="section-title">Quick Summary</div>
            {products.length === 0 ? (
              <div className="empty-state"><p>No products yet</p></div>
            ) : (
              <div className="space-y-2">
                {[
                  { label: "Total Items in Stock", value: `${totalStock.toLocaleString()} units` },
                  { label: "Total Stock Value", value: `${totalValue.toLocaleString()} RWF` },
                  { label: "Average Price / Item", value: `${avgPrice.toLocaleString()} RWF` },
                  { label: "Warehouses", value: warehouses.length },
                  ...(lowStockProducts.length > 0 ? [{ label: "Low Stock Items", value: lowStockProducts.length }] : []),
                  ...(outOfStockProducts.length > 0 ? [{ label: "Out of Stock", value: outOfStockProducts.length }] : []),
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg" style={{ background: "var(--bg3)" }}>
                    <span className="text-sm font-medium text-content">{item.label}</span>
                    <span className="text-sm font-bold text-content">{String(item.value)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {products.length > 0 && (
          <div className="dashboard-card mb-6">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
              <div className="section-title mb-0">Product Stock Levels</div>
              <div className="filter-tabs">
                {["all", "low", "out"].map((tab) => (
                  <button key={tab} className={`filter-tab ${stockTab === tab ? "active" : ""}`} onClick={() => setStockTab(tab)}>
                    {tab === "all" ? "All" : tab === "low" ? "Low Stock" : "Out of Stock"}
                  </button>
                ))}
              </div>
            </div>
            {stockView.length === 0 ? (
              <div className="empty-state"><p>No products in this view</p></div>
            ) : (
              <div className="table-container">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <th className="text-left py-3 px-3 font-semibold text-content">Product</th>
                      <th className="text-left py-3 px-3 font-semibold text-content">Category</th>
                      <th className="text-left py-3 px-3 font-semibold text-content">Stock</th>
                      <th className="text-left py-3 px-3 font-semibold text-content">Quantity</th>
                      <th className="text-right py-3 px-3 font-semibold text-content">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockView.map((p, i) => {
                      const qty = Number(p.quantityInStock);
                      const barPct = Math.min(Math.round((qty / maxQty) * 100), 100);
                      return (
                        <tr key={p._id} className="animate-slide-up" style={{ animationDelay: `${i * 0.03}s`, borderBottom: "1px solid var(--border)" }}>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full" style={{ background: stockQtyColor(qty) }} />
                              <span className="font-medium text-content">{p.productName}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-content">{p.category}</td>
                          <td className="py-3 px-3">
                            <div className="stock-bar" style={{ width: 80 }}>
                              <div className="stock-bar-fill" style={{ width: `${barPct}%`, background: stockQtyColor(qty) }} />
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            {qty === 0 ? <span className="badge-danger">Out</span> : qty <= LOW_STOCK_THRESHOLD ? <span className="badge-warning">{qty}</span> : <span className="badge-success">{qty}</span>}
                          </td>
                          <td className="py-3 px-3 text-right text-content font-medium">{(qty * Number(p.unitPrice)).toLocaleString()} RWF</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-4">
            <div className="section-title mb-0">Recent Transactions</div>
          </div>
          {latestTransactions.length === 0 ? (
            <div className="empty-state"><p>No transactions yet. Click "+ New Transaction" above to add one!</p></div>
          ) : (
            <div className="table-container">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border)" }}>
                    <th className="text-left py-3 px-3 font-semibold text-content">Product</th>
                    <th className="text-left py-3 px-3 font-semibold text-content">Warehouse</th>
                    <th className="text-left py-3 px-3 font-semibold text-content">Type</th>
                    <th className="text-right py-3 px-3 font-semibold text-content">Qty</th>
                    <th className="text-right py-3 px-3 font-semibold text-content">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {latestTransactions.map((t, i) => (
                    <tr key={t._id} className="animate-slide-up" style={{ animationDelay: `${i * 0.05}s`, borderBottom: "1px solid var(--border)" }}>
                      <td className="py-3 px-3 font-medium text-content">{getProductName(t.productCode)}</td>
                      <td className="py-3 px-3 text-content">{getWarehouseName(t.warehouseCode)}</td>
                      <td className="py-3 px-3">
                        <span className={t.transactionType === "Stock In" ? "badge-success" : "badge-danger"}>{t.transactionType}</span>
                      </td>
                      <td className="py-3 px-3 text-right text-content">{t.quantityMoved}</td>
                      <td className="py-3 px-3 text-right text-content">{t.transactionDate ? new Date(t.transactionDate).toLocaleDateString() : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal show={showProdModal} onClose={() => setShowProdModal(false)} title="Quick Add Product">
        <form onSubmit={handleAddProd} className="space-y-3">
          <div className="form-row">
            <input className="input-field" placeholder="Product Code" value={prodForm.productCode} onChange={(e) => setProdForm({ ...prodForm, productCode: e.target.value })} required />
            <select className="input-field" value={prodForm.category} onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })} required>
              <option value="">Category</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <input className="input-field" placeholder="Product Name" value={prodForm.productName} onChange={(e) => setProdForm({ ...prodForm, productName: e.target.value })} required />
          <div className="form-row">
            <input className="input-field" placeholder="Quantity" type="number" min="0" value={prodForm.quantityInStock} onChange={(e) => setProdForm({ ...prodForm, quantityInStock: e.target.value })} required />
            <input className="input-field" placeholder="Unit Price (RWF)" type="number" min="0" value={prodForm.unitPrice} onChange={(e) => setProdForm({ ...prodForm, unitPrice: e.target.value })} required />
          </div>
          <input className="input-field" placeholder="Supplier Name" value={prodForm.supplierName} onChange={(e) => setProdForm({ ...prodForm, supplierName: e.target.value })} required />
          <input className="input-field" type="date" value={prodForm.dateReceived} onChange={(e) => setProdForm({ ...prodForm, dateReceived: e.target.value })} required />
          <button type="submit" className="btn" style={{ width: "100%" }}>Add Product</button>
        </form>
      </Modal>

      <Modal show={showWhModal} onClose={() => setShowWhModal(false)} title="Quick Add Warehouse">
        <form onSubmit={handleAddWh} className="space-y-3">
          <input className="input-field" placeholder="Warehouse Code" value={whForm.warehouseCode} onChange={(e) => setWhForm({ ...whForm, warehouseCode: e.target.value })} required />
          <input className="input-field" placeholder="Warehouse Name" value={whForm.warehouseName} onChange={(e) => setWhForm({ ...whForm, warehouseName: e.target.value })} required />
          <select className="input-field" value={whForm.warehouseLocation} onChange={(e) => setWhForm({ ...whForm, warehouseLocation: e.target.value })} required>
            <option value="">Select Location</option>
            {LOCATIONS.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
          </select>
          <button type="submit" className="btn" style={{ width: "100%" }}>Add Warehouse</button>
        </form>
      </Modal>

      <Modal show={showTxModal} onClose={() => setShowTxModal(false)} title="Quick Add Transaction">
        <form onSubmit={handleAddTx} className="space-y-3">
          <select className="input-field" value={txForm.productCode} onChange={(e) => setTxForm({ ...txForm, productCode: e.target.value })} required>
            <option value="">Select Product</option>
            {products.map((p) => <option key={p.productCode} value={p.productCode}>{p.productCode} - {p.productName}</option>)}
          </select>
          <select className="input-field" value={txForm.warehouseCode} onChange={(e) => setTxForm({ ...txForm, warehouseCode: e.target.value })} required>
            <option value="">Select Warehouse</option>
            {warehouses.map((w) => <option key={w.warehouseCode} value={w.warehouseCode}>{w.warehouseCode} - {w.warehouseName}</option>)}
          </select>
          <div className="form-row">
            <input className="input-field" type="date" value={txForm.transactionDate} onChange={(e) => setTxForm({ ...txForm, transactionDate: e.target.value })} required />
            <input className="input-field" placeholder="Quantity" type="number" min="1" value={txForm.quantityMoved} onChange={(e) => setTxForm({ ...txForm, quantityMoved: e.target.value })} required />
          </div>
          <select className="input-field" value={txForm.transactionType} onChange={(e) => setTxForm({ ...txForm, transactionType: e.target.value })} required>
            <option value="">Transaction Type</option>
            {TRANSACTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <button type="submit" className="btn" style={{ width: "100%" }}>Add Transaction</button>
        </form>
      </Modal>
    </div>
  );
};

export default Dashboard;
