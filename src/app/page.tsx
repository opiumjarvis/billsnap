"use client";

import { useState, useEffect } from "react";

interface LineItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
}

interface ClientDetails {
  name: string;
  email: string;
  address: string;
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  date: string;
  dueDate: string;
  client: ClientDetails;
  items: LineItem[];
  subtotal: number;
  tax: number;
  total: number;
  notes: string;
}

const defaultClient: ClientDetails = {
  name: "",
  email: "",
  address: "",
};

export default function Home() {
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [date, setDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [client, setClient] = useState<ClientDetails>(defaultClient);
  const [items, setItems] = useState<LineItem[]>([
    { id: "1", description: "", quantity: 1, rate: 0 },
  ]);
  const [taxRate, setTaxRate] = useState(0);
  const [notes, setNotes] = useState("");
  const [history, setHistory] = useState<Invoice[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailTo, setEmailTo] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("billsnap_history");
    if (saved) {
      setHistory(JSON.parse(saved));
    }
    // Generate invoice number and dates
    const today = new Date();
    const due = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
    setInvoiceNumber(`INV-${Date.now().toString().slice(-6)}`);
    setDate(today.toISOString().split("T")[0]);
    setDueDate(due.toISOString().split("T")[0]);
  }, []);

  const addItem = () => {
    setItems([
      ...items,
      { id: Date.now().toString(), description: "", quantity: 1, rate: 0 },
    ]);
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter((item) => item.id !== id));
    }
  };

  const updateItem = (id: string, field: keyof LineItem, value: string | number) => {
    setItems(
      items.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      )
    );
  };

  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.rate,
    0
  );
  const tax = subtotal * (taxRate / 100);
  const total = subtotal + tax;

  const generatePDF = () => {
    const { jsPDF } = require("jspdf");
    require("jspdf-autotable");

    const doc = new jsPDF();

    // Header
    doc.setFontSize(24);
    doc.setTextColor(59, 130, 246);
    doc.text("INVOICE", 20, 30);

    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Invoice #: ${invoiceNumber}`, 150, 20);
    doc.text(`Date: ${date}`, 150, 26);
    doc.text(`Due Date: ${dueDate}`, 150, 32);

    // From (Your Business)
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text("From:", 20, 50);
    doc.setFontSize(10);
    doc.text("Your Business Name", 20, 56);
    doc.text("your@email.com", 20, 62);
    doc.text("123 Business Street", 20, 68);

    // Bill To
    doc.setFontSize(12);
    doc.text("Bill To:", 20, 85);
    doc.setFontSize(10);
    doc.text(client.name || "Client Name", 20, 91);
    doc.text(client.email || "client@email.com", 20, 97);
    const addressLines = doc.splitTextToSize(client.address || "Client Address", 80);
    doc.text(addressLines, 20, 103);

    // Items Table
    const tableData = items.map((item) => [
      item.description || "Item",
      item.quantity.toString(),
      `$${item.rate.toFixed(2)}`,
      `$${(item.quantity * item.rate).toFixed(2)}`,
    ]);

    (doc as any).autoTable({
      startY: 120,
      head: [["Description", "Qty", "Rate", "Amount"]],
      body: tableData,
      theme: "striped",
      headStyles: { fillColor: [59, 130, 246] },
      columnStyles: {
        0: { cellWidth: 80 },
        1: { cellWidth: 25, halign: "center" },
        2: { cellWidth: 35, halign: "right" },
        3: { cellWidth: 35, halign: "right" },
      },
    });

    // Totals
    const finalY = (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(10);
    doc.text(`Subtotal: $${subtotal.toFixed(2)}`, 150, finalY);
    doc.text(`Tax (${taxRate}%): $${tax.toFixed(2)}`, 150, finalY + 6);
    doc.setFontSize(12);
    doc.setTextColor(59, 130, 246);
    doc.text(`Total: $${total.toFixed(2)}`, 150, finalY + 14);

    // Notes
    if (notes) {
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text("Notes:", 20, finalY);
      const notesLines = doc.splitTextToSize(notes, 170);
      doc.text(notesLines, 20, finalY + 6);
    }

    // Save
    doc.save(`invoice-${invoiceNumber}.pdf`);
  };

  const saveInvoice = () => {
    const invoice: Invoice = {
      id: Date.now().toString(),
      invoiceNumber,
      date,
      dueDate,
      client: { ...client },
      items: [...items],
      subtotal,
      tax,
      total,
      notes,
    };
    const newHistory = [invoice, ...history];
    setHistory(newHistory);
    localStorage.setItem("billsnap_history", JSON.stringify(newHistory));
    alert("Invoice saved to history!");
  };

  const loadInvoice = (inv: Invoice) => {
    setInvoiceNumber(inv.invoiceNumber);
    setDate(inv.date);
    setDueDate(inv.dueDate);
    setClient(inv.client);
    setItems(inv.items);
    setTaxRate((inv.tax / inv.subtotal) * 100 || 0);
    setNotes(inv.notes);
    setShowHistory(false);
  };

  const deleteInvoice = (id: string) => {
    const newHistory = history.filter((inv) => inv.id !== id);
    setHistory(newHistory);
    localStorage.setItem("billsnap_history", JSON.stringify(newHistory));
  };

  const sendEmail = async () => {
    if (!client.email) {
      alert("Please enter client email first!");
      return;
    }
    
    // For demo purposes, we'll just show a success message
    // In production, you'd integrate with an email service
    alert(`Invoice would be sent to: ${client.email}\n\nThis is a demo - integrate with email service for production.`);
    setShowEmailModal(false);
    setEmailTo("");
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  if (showHistory) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold text-gray-800">Invoice History</h1>
            <button
              onClick={() => setShowHistory(false)}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
            >
              Back to Editor
            </button>
          </div>
          
          {history.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <p className="text-xl">No invoices saved yet</p>
              <p className="mt-2">Create your first invoice!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((inv) => (
                <div
                  key={inv.id}
                  className="bg-white rounded-lg shadow p-6 flex justify-between items-center"
                >
                  <div>
                    <h3 className="font-semibold text-lg">{inv.invoiceNumber}</h3>
                    <p className="text-gray-600">{inv.client.name || "Unknown Client"}</p>
                    <p className="text-sm text-gray-500">{inv.date}</p>
                    <p className="text-blue-600 font-bold mt-1">{formatCurrency(inv.total)}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => loadInvoice(inv)}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Load
                    </button>
                    <button
                      onClick={() => deleteInvoice(inv.id)}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-blue-600">BillSnap</h1>
          <button
            onClick={() => setShowHistory(true)}
            className="px-4 py-2 text-gray-600 hover:text-gray-900"
          >
            📋 History ({history.length})
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Invoice Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Invoice Details */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-semibold mb-4">Invoice Details</h2>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Invoice Number
                  </label>
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Client Details */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-semibold mb-4">Client Details</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Client Name
                  </label>
                  <input
                    type="text"
                    value={client.name}
                    onChange={(e) => setClient({ ...client, name: e.target.value })}
                    placeholder="John Doe"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={client.email}
                    onChange={(e) => setClient({ ...client, email: e.target.value })}
                    placeholder="client@example.com"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Address
                  </label>
                  <textarea
                    value={client.address}
                    onChange={(e) => setClient({ ...client, address: e.target.value })}
                    placeholder="123 Main St, City, State 12345"
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Line Items */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-semibold mb-4">Line Items</h2>
              <div className="space-y-3">
                {items.map((item, index) => (
                  <div key={item.id} className="flex gap-3 items-start">
                    <div className="flex-1">
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) =>
                          updateItem(item.id, "description", e.target.value)
                        }
                        placeholder="Description"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div className="w-20">
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(item.id, "quantity", parseFloat(e.target.value) || 0)
                        }
                        placeholder="Qty"
                        min="0"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-center"
                      />
                    </div>
                    <div className="w-28">
                      <input
                        type="number"
                        value={item.rate}
                        onChange={(e) =>
                          updateItem(item.id, "rate", parseFloat(e.target.value) || 0)
                        }
                        placeholder="Rate"
                        min="0"
                        step="0.01"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div className="w-28 py-2 text-right font-medium">
                      {formatCurrency(item.quantity * item.rate)}
                    </div>
                    <button
                      onClick={() => removeItem(item.id)}
                      disabled={items.length === 1}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={addItem}
                className="mt-4 px-4 py-2 text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50"
              >
                + Add Line Item
              </button>
            </div>

            {/* Notes */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-semibold mb-4">Notes</h2>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Payment terms, thank you note, etc."
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Right Column - Summary & Actions */}
          <div className="space-y-6">
            {/* Summary */}
            <div className="bg-white rounded-xl shadow-sm p-6 sticky top-8">
              <h2 className="text-xl font-semibold mb-4">Summary</h2>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Tax</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={taxRate}
                      onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                      min="0"
                      max="100"
                      step="0.1"
                      className="w-16 px-2 py-1 border border-gray-300 rounded-lg text-right"
                    />
                    <span className="text-gray-600">%</span>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tax Amount</span>
                  <span className="font-medium">{formatCurrency(tax)}</span>
                </div>
                <hr className="my-3" />
                <div className="flex justify-between text-xl font-bold">
                  <span>Total</span>
                  <span className="text-blue-600">{formatCurrency(total)}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-6 space-y-3">
                <button
                  onClick={generatePDF}
                  className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                >
                  📥 Download PDF
                </button>
                <button
                  onClick={() => setShowEmailModal(true)}
                  className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
                >
                  📧 Send via Email
                </button>
                <button
                  onClick={saveInvoice}
                  className="w-full px-4 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 font-medium"
                >
                  💾 Save to History
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Email Modal */}
      {showEmailModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h3 className="text-xl font-semibold mb-4">Send Invoice via Email</h3>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Recipient Email
              </label>
              <input
                type="email"
                value={emailTo || client.email}
                onChange={(e) => setEmailTo(e.target.value)}
                placeholder="client@example.com"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <p className="text-sm text-gray-500 mb-4">
              This will send the generated PDF to the email address above.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowEmailModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={sendEmail}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
