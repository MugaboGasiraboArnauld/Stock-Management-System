import React, { useState, useEffect } from "react";
import { CSVLink } from "react-csv";
import { fetchReportData, fetchPeriodTransactions } from "../../controllers/reportController";

const Reports = () => {
  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [filterType, setFilterType] = useState("");
  const [period, setPeriod] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const data = await fetchReportData();
      setProducts(data.products);
      setTransactions(data.transactions);
    } catch (err) { console.error("Failed to load report data!"); }
  };

  const loadPeriodData = async (p) => {
    if (p === "all") { loadData(); return; }
    try {
      const tx = await fetchPeriodTransactions(p);
      setTransactions(tx);
    } catch (err) { console.error("Failed to load period data!"); }
  };

  const handlePeriodChange = (p) => {
    setPeriod(p);
    loadPeriodData(p);
  };

  const getProductName = (code) => {
    const p = products.find((x) => x.productCode === code);
    return p ? p.productName : code;
  };

  const filteredTransactions = transactions.filter((t) => {
    if (filterType && t.transactionType !== filterType) return false;
    if (search) {
      const name = getProductName(t.productCode).toLowerCase();
      if (!name.includes(search.toLowerCase())) return false;
    }
    return true;
  });

  const totalStockIn = filteredTransactions
    .filter((t) => t.transactionType === "Stock In")
    .reduce((sum, t) => sum + Number(t.quantityMoved || 0), 0);

  const totalStockOut = filteredTransactions
    .filter((t) => t.transactionType === "Stock Out")
    .reduce((sum, t) => sum + Number(t.quantityMoved || 0), 0);

  const csvHeaders = [
    { label: "Product Code", key: "productCode" },
    { label: "Product Name", key: "productName" },
    { label: "Transaction Type", key: "transactionType" },
    { label: "Quantity Moved", key: "quantityMoved" },
    { label: "Transaction Date", key: "transactionDate" },
  ];

  const csvData = filteredTransactions.map((t) => ({
    productCode: t.productCode,
    productName: getProductName(t.productCode),
    transactionType: t.transactionType,
    quantityMoved: t.quantityMoved,
    transactionDate: t.transactionDate ? new Date(t.transactionDate).toLocaleDateString() : "",
  }));

  return (
    <div className="bg-page p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="page-header animate-fade-in">
          <div>
            <h1>Stock Reports</h1>
            <p>View and export stock movement reports</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => window.print()} className="btn">Print</button>
            {filteredTransactions.length > 0 && (
              <CSVLink data={csvData} headers={csvHeaders} filename="stock_report.csv" className="btn">Download CSV</CSVLink>
            )}
          </div>
        </div>

        <div className="card mb-6">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label className="block text-xs font-semibold text-content mb-1">Period</label>
              <select className="input-field" value={period} onChange={(e) => handlePeriodChange(e.target.value)} style={{ width: "auto", minWidth: 140 }}>
                <option value="all">All Time</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-content mb-1">Type</label>
              <select className="input-field" value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ width: "auto", minWidth: 140 }}>
                <option value="">All Types</option>
                <option value="Stock In">Stock In</option>
                <option value="Stock Out">Stock Out</option>
              </select>
            </div>
            <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
              <span style={{ position: "absolute", left: 10, top: 26, fontSize: "0.85rem", color: "var(--text2)", zIndex: 1 }}>🔍</span>
              <input className="search-input" placeholder="Search by product..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: "100%", paddingTop: 22, paddingBottom: 6 }} />
              <label className="block text-xs font-semibold text-content mb-1" style={{ position: "absolute", left: 36, top: 6, fontSize: "0.65rem" }}>Product</label>
            </div>
            <div>
              <label className="block text-xs font-semibold text-content mb-1">&nbsp;</label>
              <button className="btn" onClick={() => { setFilterType(""); setPeriod("all"); setSearch(""); loadData(); }}>Clear</button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: "Filtered Records", value: filteredTransactions.length },
            { label: "Total Stock In", value: `${totalStockIn.toLocaleString()} units` },
            { label: "Total Stock Out", value: `${totalStockOut.toLocaleString()} units` },
            { label: "Available Products", value: products.length },
          ].map((stat, i) => (
            <div key={i} className="dashboard-card">
              <p className="stat-label">{stat.label}</p>
              <p className="stat-value" style={{ fontSize: "1.2rem" }}>{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="card mb-6">
          <div className="section-title">Available Stock Report</div>
          {products.length === 0 ? (
            <div className="empty-state"><p>No products in stock</p></div>
          ) : (
            <div className="table-container">
              <table className="w-full">
                <thead>
                  <tr style={{ borderBottom: "2px solid var(--border)" }}>
                    <th className="text-left py-3 px-4 font-semibold text-content">Code</th>
                    <th className="text-left py-3 px-4 font-semibold text-content">Product Name</th>
                    <th className="text-left py-3 px-4 font-semibold text-content">Category</th>
                    <th className="text-right py-3 px-4 font-semibold text-content">Qty</th>
                    <th className="text-right py-3 px-4 font-semibold text-content">Unit Price</th>
                    <th className="text-right py-3 px-4 font-semibold text-content">Total Value</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p, index) => (
                    <tr key={p._id} className="animate-slide-up" style={{ animationDelay: `${index * 0.02}s`, borderBottom: "1px solid var(--border)" }}>
                      <td className="py-3 px-4 font-mono font-medium text-content">{p.productCode}</td>
                      <td className="py-3 px-4 text-content font-medium">{p.productName}</td>
                      <td className="py-3 px-4 text-content">{p.category}</td>
                      <td className="py-3 px-4 text-right text-content">{p.quantityInStock}</td>
                      <td className="py-3 px-4 text-right text-content">{Number(p.unitPrice).toLocaleString()} RWF</td>
                      <td className="py-3 px-4 text-right font-semibold text-content">{(Number(p.quantityInStock) * Number(p.unitPrice)).toLocaleString()} RWF</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-content">
              Stock Movement Report
              {period !== "all" && <span className="text-sm font-normal text-muted ml-2">({period})</span>}
            </h2>
          </div>
          <div className="table-container">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: "2px solid var(--border)" }}>
                  <th className="text-left py-3 px-4 font-semibold text-content">Product</th>
                  <th className="text-left py-3 px-4 font-semibold text-content">Type</th>
                  <th className="text-right py-3 px-4 font-semibold text-content">Qty Moved</th>
                  <th className="text-right py-3 px-4 font-semibold text-content">Date</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.length === 0 ? (
                  <tr><td colSpan="4" className="text-center py-8 text-muted">No records match the selected filters.</td></tr>
                ) : (
                  filteredTransactions.map((t, index) => (
                    <tr key={t._id} className="animate-slide-up" style={{ animationDelay: `${index * 0.02}s`, borderBottom: "1px solid var(--border)" }}>
                      <td className="py-3 px-4 font-medium text-content">{getProductName(t.productCode)}</td>
                      <td className="py-3 px-4">
                        <span className={t.transactionType === "Stock In" ? "badge-success" : "badge-danger"}>{t.transactionType}</span>
                      </td>
                      <td className="py-3 px-4 text-right text-content">{t.quantityMoved}</td>
                      <td className="py-3 px-4 text-right text-content text-sm">{t.transactionDate ? new Date(t.transactionDate).toLocaleDateString() : ""}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
