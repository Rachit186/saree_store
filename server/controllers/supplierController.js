import Supplier from '../models/Supplier.js';

export const listSuppliers = async (_req, res) => res.json(await Supplier.find().sort({ name: 1 }));

export async function createSupplier(req, res) {
  try {
    const { name, contactPerson, phone, email, address, gstin } = req.body; // whitelist fields: no mass-assignment
    res.status(201).json(await Supplier.create({ name, contactPerson, phone, email, address, gstin }));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
}
