const express = require('express');
const router = express.Router();
const Warehouse = require('../models/Warehouse');
const verifyToken = require('../middleware/authMiddleware');

const allowedFields = ['warehouseCode', 'warehouseName', 'warehouseLocation'];

const sanitize = (body) => {
  const data = {};
  for (const field of allowedFields) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  return data;
};

const handleDuplicateKey = (error, res) => {
  if (error.code === 11000) {
    const field = Object.keys(error.keyValue)[0];
    return res.status(409).json({ message: `A record with this ${field} already exists.` });
  }
  res.status(400).json({ message: error.message });
};

router.post('/', verifyToken, async (req, res) => {
  try {
    const warehouse = new Warehouse(sanitize(req.body));
    await warehouse.save();
    res.status(201).json(warehouse);
  } catch (error) {
    handleDuplicateKey(error, res);
  }
});

router.get('/', verifyToken, async (req, res) => {
  try {
    const warehouses = await Warehouse.find();
    res.json(warehouses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/:id', verifyToken, async (req, res) => {
  try {
    const warehouse = await Warehouse.findById(req.params.id);
    if (!warehouse) return res.status(404).json({ message: 'Warehouse not found' });
    res.json(warehouse);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/:id', verifyToken, async (req, res) => {
  try {
    const warehouse = await Warehouse.findByIdAndUpdate(req.params.id, sanitize(req.body), { new: true, runValidators: true });
    if (!warehouse) return res.status(404).json({ message: 'Warehouse not found' });
    res.json(warehouse);
  } catch (error) {
    handleDuplicateKey(error, res);
  }
});

router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const warehouse = await Warehouse.findByIdAndDelete(req.params.id);
    if (!warehouse) return res.status(404).json({ message: 'Warehouse not found' });
    res.json({ message: 'Warehouse deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
