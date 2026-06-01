const mongoose = require('mongoose');

const stockTransactionSchema = new mongoose.Schema({
  productCode: {
    type: String,
    required: true,
    ref: 'Product'
  },
  warehouseCode: {
    type: String,
    required: true,
    ref: 'Warehouse'
  },
  transactionDate: {
    type: Date,
    required: true
  },
  quantityMoved: {
    type: Number,
    required: true,
    min: 1
  },
  transactionType: {
    type: String,
    required: true,
    enum: ['Stock In', 'Stock Out']
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('StockTransaction', stockTransactionSchema);
