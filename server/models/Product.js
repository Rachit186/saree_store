import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: String,
  price: { type: Number, required: true, min: 0 },
  material: { type: String, required: true, index: true }, // Silk, Cotton, Georgette...
  occasion: { type: String, index: true },                 // Wedding, Casual... (helps the chatbot)
  imageUrl: { type: String, required: true },              // Cloudinary URL (ideally transparent PNG)
  // Hex codes the frontend uses as swatches for the colour-blend feature.
  colors: [{ name: String, hex: { type: String, match: /^#([0-9a-fA-F]{6})$/ } }],
  stock: { type: Number, required: true, min: 0, default: 0 },
  // Unique barcode shared by the online and offline channel => single source of truth.
  // `sparse` allows many products to temporarily have no barcode.
  barcode: { type: String, unique: true, sparse: true },
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
  // Optional photo of a model wearing this saree (AI-generated or uploaded). Always reviewed by an admin before it is saved.
  modelImageUrl: String,
  modelImageAI: { type: Boolean, default: true }, // true = shown to shoppers as "AI-generated model photo"
  soldCount: { type: Number, default: 0 }, // denormalised for fast "best seller" sorting
  saleEndsAt: Date,                        // drives the urgency countdown timer
}, { timestamps: true });

// Compound index speeds up the filter combination used on the shop page.
productSchema.index({ material: 1, price: 1, stock: 1 });

export default mongoose.model('Product', productSchema);
