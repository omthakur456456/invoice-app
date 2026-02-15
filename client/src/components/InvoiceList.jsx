import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Trash2, FileDown, Eye } from 'lucide-react';
import html2pdf from 'html2pdf.js';

const InvoiceList = () => {
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchInvoices();
    }, []);

    const fetchInvoices = async () => {
        try {
            const response = await axios.get('http://localhost:5000/api/invoices');
            setInvoices(response.data);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching invoices:', error);
            setLoading(false);
        }
    };

    const deleteInvoice = async (id) => {
        // Removed window.confirm to fix user reported issue ("button not working")
        // potentially due to popup blockers.
        try {
            await axios.delete(`http://localhost:5000/api/invoices/${id}`);
            // Optimistically update UI
            setInvoices(invoices.filter(i => i._id !== id));
            // fetchInvoices(); // No need to re-fetch immediately if we filter locally
            alert('Invoice deleted successfully!');
        } catch (error) {
            console.error('Error deleting invoice:', error);
            alert('Error deleting invoice: ' + error.message);
        }
    };

    const generatePDF = (invoice) => {
        const element = document.createElement('div');
        element.innerHTML = `
      <div style="padding: 20px; font-family: Arial, sans-serif; color: #333;">
        <h1 style="text-align: center; color: #2563eb; margin-bottom: 30px;">GST INVOICE</h1>
        
        <div style="margin-bottom: 30px; padding: 15px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
            <p style="margin: 0; font-size: 14px; color: #64748b;">Sold By:</p>
            <h3 style="margin: 5px 0; color: #1e293b;">${invoice.sellerName}</h3>
            <p style="margin: 0;">${invoice.sellerAddress}<br>GSTIN: <strong>${invoice.sellerGSTIN}</strong></p>
        </div>

        <div style="display: flex; justify-content: space-between; margin-bottom: 30px;">
          <div>
            <strong>Billed To:</strong><br>
            ${invoice.clientName}<br>
            ${invoice.clientAddress || ''}<br>
            GSTIN: ${invoice.clientGSTIN}
          </div>
          <div style="text-align: right;">
            <strong>Date:</strong> ${new Date(invoice.date).toLocaleDateString()}<br>
            <strong>Invoice #:</strong> ${invoice._id.slice(-6).toUpperCase()}
          </div>
        </div>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
          <thead>
            <tr style="background-color: #f3f4f6;">
              <th style="border: 1px solid #ddd; padding: 10px; text-align: left;">Item</th>
              <th style="border: 1px solid #ddd; padding: 10px; text-align: center;">Qty</th>
              <th style="border: 1px solid #ddd; padding: 10px; text-align: right;">Price</th>
              <th style="border: 1px solid #ddd; padding: 10px; text-align: right;">Tax %</th>
              <th style="border: 1px solid #ddd; padding: 10px; text-align: right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${invoice.items.map(item => `
              <tr>
                <td style="border: 1px solid #ddd; padding: 10px;">${item.description}</td>
                <td style="border: 1px solid #ddd; padding: 10px; text-align: center;">${item.quantity}</td>
                <td style="border: 1px solid #ddd; padding: 10px; text-align: right;">₹${item.price}</td>
                <td style="border: 1px solid #ddd; padding: 10px; text-align: right;">${item.taxRate}%</td>
                <td style="border: 1px solid #ddd; padding: 10px; text-align: right;">₹${item.amount}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div style="text-align: right;">
          <p><strong>Subtotal:</strong> ₹${(invoice.totalAmount - (invoice.cgst + invoice.sgst + invoice.igst)).toFixed(2)}</p>
          <p><strong>CGST:</strong> ₹${invoice.cgst.toFixed(2)}</p>
          <p><strong>SGST:</strong> ₹${invoice.sgst.toFixed(2)}</p>
          <p><strong>IGST:</strong> ₹${invoice.igst.toFixed(2)}</p>
          <h3 style="color: #2563eb; margin-top: 20px;"><strong>Grand Total:</strong> ₹${invoice.totalAmount.toFixed(2)}</h3>
        </div>
      </div>
    `;

        const opt = {
            margin: 10,
            filename: `Invoice_${invoice.clientName.replace(/\s+/g, '_')}_${invoice._id.slice(-6)}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        html2pdf().set(opt).from(element).save();
    };

    if (loading) return <div className="text-center mt-10">Loading invoices...</div>;

    return (
        <div className="max-w-6xl mx-auto px-4">
            <h2 className="text-2xl font-bold mb-6 text-gray-800">Invoice History</h2>
            {invoices.length === 0 ? (
                <div className="text-center py-10 bg-white rounded-lg shadow">
                    <p className="text-gray-500">No invoices found. Create your first one!</p>
                </div>
            ) : (
                <div className="bg-white shadow-md rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {invoices.map((invoice) => (
                                    <tr key={invoice._id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {new Date(invoice.date).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                            {invoice.clientName}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                            ₹{invoice.totalAmount.toFixed(2)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                                            <button
                                                onClick={() => generatePDF(invoice)}
                                                className="text-blue-600 hover:text-blue-900 inline-flex items-center"
                                                title="Download PDF"
                                            >
                                                <FileDown className="w-5 h-5" />
                                            </button>
                                            <button
                                                onClick={() => deleteInvoice(invoice._id)}
                                                className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 p-2 rounded-full transition-colors"
                                                title="Delete Invoice"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default InvoiceList;
