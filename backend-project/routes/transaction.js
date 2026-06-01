const express = require('express');
const router = express.Router();
const StockTransaction = require('../models/StockTransaction');
const Product = require('../models/Product');
const verifyToken = require('../middleware/authMiddleware');

const allowedFields = ['productCode', 'warehouseCode', 'transactionDate', 'quantityMoved', 'transactionType'];

const sanitize = (body) => {
  const data = {};
  for (const field of allowedFields) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  return data;
};

router.post('/', verifyToken, async (req, res) => {
  try {
    const { productCode, transactionType, quantityMoved } = req.body;
    const product = await Product.findOne({ productCode });
    if (!product) return res.status(404).json({ message: 'Product not found!' });

    if (transactionType === 'Stock Out' && product.quantityInStock < quantityMoved) {
      return res.status(400).json({ message: 'Insufficient stock quantity!' });
    }

    const transaction = new StockTransaction(sanitize(req.body));
    await transaction.save();

    const update = transactionType === 'Stock In'
      ? { $inc: { quantityInStock: quantityMoved } }
      : { $inc: { quantityInStock: -quantityMoved } };
    await Product.findOneAndUpdate({ productCode }, update);

    res.status(201).json(transaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.get('/', verifyToken, async (req, res) => {
  try {
    const transactions = await StockTransaction.find().sort({ createdAt: -1 });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/:id', verifyToken, async (req, res) => {
  try {
    const transaction = await StockTransaction.findById(req.params.id);
    if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
    res.json(transaction);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/:id', verifyToken, async (req, res) => {
  try {
    const existing = await StockTransaction.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Transaction not found' });

    const oldQty = existing.quantityMoved;
    const oldType = existing.transactionType;
    const oldProduct = existing.productCode;

    const { productCode, transactionType, quantityMoved } = req.body;

    const revertUpdate = oldType === 'Stock In'
      ? { $inc: { quantityInStock: -oldQty } }
      : { $inc: { quantityInStock: oldQty } };
    await Product.findOneAndUpdate({ productCode: oldProduct }, revertUpdate);

    if (transactionType === 'Stock Out') {
      const product = await Product.findOne({ productCode });
      if (product && product.quantityInStock < quantityMoved) {
        await Product.findOneAndUpdate({ productCode: oldProduct }, { $inc: { quantityInStock: oldType === 'Stock In' ? oldQty : -oldQty } });
        return res.status(400).json({ message: 'Insufficient stock quantity!' });
      }
    }

    const newUpdate = transactionType === 'Stock In'
      ? { $inc: { quantityInStock: quantityMoved } }
      : { $inc: { quantityInStock: -quantityMoved } };
    await Product.findOneAndUpdate({ productCode }, newUpdate);

    const transaction = await StockTransaction.findByIdAndUpdate(req.params.id, sanitize(req.body), { new: true, runValidators: true });
    res.json(transaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const transaction = await StockTransaction.findById(req.params.id);
    if (!transaction) return res.status(404).json({ message: 'Transaction not found' });

    const revertUpdate = transaction.transactionType === 'Stock In'
      ? { $inc: { quantityInStock: -transaction.quantityMoved } }
      : { $inc: { quantityInStock: transaction.quantityMoved } };
    await Product.findOneAndUpdate({ productCode: transaction.productCode }, revertUpdate);

    await StockTransaction.findByIdAndDelete(req.params.id);
    res.json({ message: 'Transaction deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
