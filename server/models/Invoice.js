const mongoose = require('mongoose');

const InvoiceSchema = new mongoose.Schema({
    sellerName: { type: String, required: true },
    sellerAddress: { type: String, required: true },
    sellerGSTIN: { type: String, required: true },
    clientName: { type: String, required: true },
    clientAddress: { type: String, required: true },
    clientGSTIN: { type: String, required: true },
    date: { type: Date, default: Date.now },
    items: [{
        description: { type: String, required: true },
        quantity: { type: Number, required: true },
        price: { type: Number, required: true },
        taxRate: { type: Number, required: true }, // GST rate (e.g., 18)
        amount: { type: Number, required: true }
    }],
    totalAmount: { type: Number, required: true },
    cgst: { type: Number, required: true },
    sgst: { type: Number, required: true },
    igst: { type: Number, required: true },
    grandTotal: { type: Number, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Invoice', InvoiceSchema);
