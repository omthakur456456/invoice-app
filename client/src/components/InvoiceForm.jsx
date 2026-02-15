import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Trash2, Save, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const InvoiceForm = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        sellerName: '',
        sellerAddress: '',
        sellerGSTIN: '',
        clientName: '',
        clientAddress: '',
        clientGSTIN: '',
        items: [{ description: '', quantity: 1, price: 0, taxRate: 18, amount: 0 }],
        totalAmount: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        grandTotal: 0
    });

    const [savedSellers, setSavedSellers] = useState([]);

    useEffect(() => {
        const saved = localStorage.getItem('savedSellers');
        if (saved) {
            setSavedSellers(JSON.parse(saved));
        }
    }, []);

    const calculateTotals = (items) => {
        let total = 0;
        let totalTax = 0;

        items.forEach(item => {
            const itemTotal = item.quantity * item.price;
            const taxAmount = (itemTotal * item.taxRate) / 100;
            total += itemTotal;
            totalTax += taxAmount;
        });

        return {
            totalAmount: total + totalTax, // This should be the final payable amount for simplistic view, but let's stick to schema
            // Schema expects totalAmount as subtotal + tax usually, or grandTotal. 
            // Let's map carefully:
            // totalAmount in schema usually means Subtotal? No, grandTotal in schema is final.
            // Let's assume totalAmount = Subtotal for clarity in code, but backend might name it differently.
            // Looking at previous valid props: totalAmount, cgst, sgst, igst, grandTotal.
            // Let's clarify: 
            // Subtotal = sum(price * qty)
            // Tax = sum(price * qty * rate / 100)

            // Let's re-calculate cleanly
        };
    };

    // Robust calculation function
    const recalculateAll = (items) => {
        let subtotal = 0;
        let totalTaxAmount = 0;

        const updatedItems = items.map(item => {
            const amount = item.quantity * item.price;
            subtotal += amount;
            totalTaxAmount += (amount * item.taxRate) / 100;
            return { ...item, amount };
        });

        const grandTotal = subtotal + totalTaxAmount;
        const cgst = totalTaxAmount / 2;
        const sgst = totalTaxAmount / 2;

        return {
            items: updatedItems,
            totalAmount: grandTotal, // aligning with previous success where totalAmount ~ grandTotal for validation or subtotal?
            // The previous success sent: totalAmount: 5900, grandTotal: 5900. So totalAmount seems to be Grand Total in backend expectations or interchangeable.
            // Let's send both to be safe.
            cgst,
            sgst,
            igst: 0,
            grandTotal
        };
    };

    const handleItemChange = (index, field, value) => {
        const newItems = [...formData.items];
        newItems[index][field] = Number(value); // ensure number for calcs if needed, but input type is number
        // Handle text input for description
        if (field === 'description') newItems[index][field] = value;

        const calculated = recalculateAll(newItems);
        setFormData({ ...formData, ...calculated });
    };

    const addItem = () => {
        const newItems = [...formData.items, { description: '', quantity: 1, price: 0, taxRate: 18, amount: 0 }];
        const calculated = recalculateAll(newItems);
        setFormData({ ...formData, ...calculated });
    };

    const removeItem = (index) => {
        const newItems = formData.items.filter((_, i) => i !== index);
        const calculated = recalculateAll(newItems);
        setFormData({ ...formData, ...calculated });
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSaveSeller = () => {
        if (!formData.sellerName) return alert("Enter Seller Name");
        const newSeller = {
            name: formData.sellerName,
            address: formData.sellerAddress,
            gstin: formData.sellerGSTIN
        };

        // Check for duplicates
        const exists = savedSellers.find(s => s.name === newSeller.name);
        if (!exists) {
            const updated = [...savedSellers, newSeller];
            setSavedSellers(updated);
            localStorage.setItem('savedSellers', JSON.stringify(updated));
            alert("Seller Saved!");
        } else {
            alert("Seller updated!");
            const updated = savedSellers.map(s => s.name === newSeller.name ? newSeller : s);
            setSavedSellers(updated);
            localStorage.setItem('savedSellers', JSON.stringify(updated));
        }
    };

    const handleSelectSeller = (e) => {
        const selectedName = e.target.value;
        if (!selectedName) return;
        const seller = savedSellers.find(s => s.name === selectedName);
        if (seller) {
            setFormData({
                ...formData,
                sellerName: seller.name,
                sellerAddress: seller.address,
                sellerGSTIN: seller.gstin
            });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:5000/api/invoices', formData);
            navigate('/');
        } catch (error) {
            console.error('Error creating invoice:', error);
            alert('Failed to create invoice');
        }
    };

    return (
        <div className="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-lg">
            <h2 className="text-2xl font-bold mb-6 text-gray-800">Create New Invoice</h2>
            <form onSubmit={handleSubmit} className="space-y-8">

                {/* Seller Section */}
                <div className="bg-blue-50 p-6 rounded-lg border border-blue-100">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-blue-800 flex items-center gap-2">
                            <User className="w-5 h-5" /> Seller Details (You)
                        </h3>
                        {savedSellers.length > 0 && (
                            <select
                                onChange={handleSelectSeller}
                                className="p-2 border rounded text-sm text-gray-700 focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Select Saved Seller...</option>
                                {savedSellers.map((s, i) => (
                                    <option key={i} value={s.name}>{s.name}</option>
                                ))}
                            </select>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700">Seller Name/Business Name</label>
                            <input type="text" name="sellerName" value={formData.sellerName} onChange={handleChange} required className="w-full p-2 border rounded mt-1" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Detailed Address</label>
                            <input type="text" name="sellerAddress" value={formData.sellerAddress} onChange={handleChange} required className="w-full p-2 border rounded mt-1" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">GSTIN</label>
                            <input type="text" name="sellerGSTIN" value={formData.sellerGSTIN} onChange={handleChange} required className="w-full p-2 border rounded mt-1" />
                        </div>
                    </div>
                    <div className="mt-4 flex justify-end">
                        <button type="button" onClick={handleSaveSeller} className="text-sm flex items-center gap-1 text-blue-600 hover:text-blue-800 font-medium">
                            <Save className="w-4 h-4" /> Save as Preset
                        </button>
                    </div>
                </div>

                {/* Client Section */}
                <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Client Details (Billed To)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Client Name</label>
                            <input type="text" name="clientName" value={formData.clientName} onChange={handleChange} required className="w-full p-2 border rounded mt-1" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Client GSTIN</label>
                            <input type="text" name="clientGSTIN" value={formData.clientGSTIN} onChange={handleChange} required className="w-full p-2 border rounded mt-1" />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700">Client Address</label>
                            <input type="text" name="clientAddress" value={formData.clientAddress} onChange={handleChange} required className="w-full p-2 border rounded mt-1" />
                        </div>
                    </div>
                </div>

                {/* Items Section */}
                <div>
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="text-lg font-semibold text-gray-800">Items</h3>
                        <button type="button" onClick={addItem} className="flex items-center gap-1 text-green-600 hover:text-green-700 text-sm font-medium">
                            <Plus className="w-4 h-4" /> Add Item
                        </button>
                    </div>

                    <div className="space-y-4">
                        {formData.items.map((item, index) => (
                            <div key={index} className="grid grid-cols-12 gap-2 items-end border-b pb-4">
                                <div className="col-span-5">
                                    <label className="block text-xs text-gray-500 mb-1">Description</label>
                                    <input type="text" value={item.description} onChange={(e) => handleItemChange(index, 'description', e.target.value)} required className="w-full p-2 border rounded text-sm" placeholder="Item name" />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs text-gray-500 mb-1">Qty</label>
                                    <input type="number" value={item.quantity} onChange={(e) => handleItemChange(index, 'quantity', e.target.value)} required min="1" className="w-full p-2 border rounded text-sm" />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs text-gray-500 mb-1">Price</label>
                                    <input type="number" value={item.price} onChange={(e) => handleItemChange(index, 'price', e.target.value)} required min="0" className="w-full p-2 border rounded text-sm" />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs text-gray-500 mb-1">Tax %</label>
                                    <input type="number" value={item.taxRate} onChange={(e) => handleItemChange(index, 'taxRate', e.target.value)} required min="0" className="w-full p-2 border rounded text-sm" />
                                </div>
                                <div className="col-span-1 flex justify-center pb-2">
                                    <button type="button" onClick={() => removeItem(index)} className="text-red-500 hover:text-red-700">
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Totals */}
                <div className="flex justify-end">
                    <div className="w-full md:w-1/3 space-y-2 bg-gray-50 p-4 rounded-lg">
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-600">Taxable Value:</span>
                            <span>₹{(formData.grandTotal - (formData.cgst + formData.sgst)).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-600">CGST:</span>
                            <span>₹{formData.cgst.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-600">SGST:</span>
                            <span>₹{formData.sgst.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-lg font-bold border-t pt-2 mt-2">
                            <span>Grand Total:</span>
                            <span className="text-blue-600">₹{formData.grandTotal.toFixed(2)}</span>
                        </div>
                    </div>
                </div>

                <div className="pt-4">
                    <button type="submit" className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-semibold shadow-md transition-all">
                        Generate Invoice
                    </button>
                </div>

            </form>
        </div>
    );
};

export default InvoiceForm;
