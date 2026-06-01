const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const Warehouse = require('../models/Warehouse');
const StockTransaction = require('../models/StockTransaction');
const verifyToken = require('../middleware/authMiddleware');

router.get('/stock', verifyToken, async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/transactions/:period', verifyToken, async (req, res) => {
  try {
    const { period } = req.params;
    const now = new Date();
    let startDate;

    if (period === 'daily') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (period === 'weekly') {
      const dayOfWeek = now.getDay();
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek);
    } else if (period === 'monthly') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      return res.status(400).json({ message: 'Invalid period. Use daily, weekly, or monthly.' });
    }

    const transactions = await StockTransaction.find({
      transactionDate: { $gte: startDate, $lte: now }
    }).sort({ transactionDate: -1 });

    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/dashboard', verifyToken, async (req, res) => {
  try {
    const products = await Product.find();
    const warehouses = await Warehouse.find();
    const transactions = await StockTransaction.find().sort({ createdAt: -1 }).limit(10);
    res.json({ products, warehouses, transactions });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
