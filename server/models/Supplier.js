import mongoose from 'mongoose';

const supplierSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  contactPerson: String,
  phone: String,
  email: String,
  address: String,
  gstin: String, // Indian GST number, useful for TallyPrime-style bookkeeping
}, { timestamps: true });

export default mongoose.model('Supplier', supplierSchema);
