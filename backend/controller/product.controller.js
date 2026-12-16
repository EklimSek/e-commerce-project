import Product from "../models/product.model.js";
import User from "../models/user.model.js";
import mongoose from "mongoose";
import redis from "../config/redis.js";
import cloudinary from "../config/cloudinary.js";
import { CATEGORIES } from "../validators/product.schema.js";
import { productCacheKey, invalidateProductCache, PRODUCT_CACHE_TTL } from "../utils/productCache.js";


// controller handle HTTP request/response
// services handle the actual business logic

// Query values arrive as strings, or as arrays when a key is repeated
// (?search=a&search=b); only plain strings are accepted.
const queryString = (value) => (typeof value === "string" ? value.trim() : "");

const clampInt = (value, fallback, min, max) => {
  const n = parseInt(value, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(Math.max(n, min), max);
};

// Treat search text literally, so "." or "(" can't act as regex syntax
// (or build a slow, catastrophic regex).
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const SORTS = {
  "newest":     { createdAt: -1 },
  "oldest":     { createdAt: 1 },
  "price-asc":  { price: 1 },
  "price-desc": { price: -1 },
};

export const MAX_PAGE_SIZE = 50;

export const getProducts = async (req, res) => {
  try {
    // Pagination: capped, so ?limit=1000000 can't dump the whole collection
    const page = clampInt(req.query.page, 1, 1, 1000);
    const limit = clampInt(req.query.limit, 9, 1, MAX_PAGE_SIZE);
    const skip = (page - 1) * limit;

    // Filters
    const category = queryString(req.query.category);
    const search = queryString(req.query.search).slice(0, 100);
    const sortBy = SORTS[queryString(req.query.sortBy)] ? queryString(req.query.sortBy) : "";
    const exclude = queryString(req.query.exclude);

    if (category && !CATEGORIES.includes(category)) {
      return res.status(400).json({ success: false, message: "Unknown category" });
    }

    const filter = {};
    const excludeIds = exclude
      ? exclude.split(",").filter((id) => mongoose.isValidObjectId(id)).slice(0, 50)
      : [];
    if (excludeIds.length > 0) {
      filter._id = { $nin: excludeIds.map((id) => new mongoose.Types.ObjectId(id)) };
    }
    if (category) filter.category = category;
    if (search) filter.name = { $regex: escapeRegex(search), $options: "i" };

    const sortObject = SORTS[sortBy] || {};

    // Only cache requests whose key comes from a small fixed set (page,
    // limit, category, sort). Free-text search and exclude lists are
    // skipped, so nobody can fill Redis with one-off junk keys.
    const cacheable = !search && excludeIds.length === 0;
    const cacheKey = cacheable
      ? await productCacheKey("list", page, limit, category, sortBy)
      : null;

    if (cacheKey) {
      const cached = await redis.get(cacheKey);
      if (cached) return res.status(200).json(JSON.parse(cached));
    }

    const products = await Product.find(filter)
      .sort(sortObject)
      .skip(skip)
      .limit(limit)
      .lean();
    const totalProduct = await Product.countDocuments(filter);
    const totalPages = Math.ceil(totalProduct / limit);

    const responseData = {
      success: true,
      data: products,
      pagination: {
        totalPages, // total pages
        totalProduct, // total products
      },
    }
    // Store in redis for future access
    if (cacheKey && products.length > 0) {
      await redis.set(cacheKey, JSON.stringify(responseData), "EX", PRODUCT_CACHE_TTL);
    }

    res.status(200).json(responseData);

  } catch (error) {
    console.error("Error in getting products:", error.message);
    res.status(500).json({ success: false, message: "Server error while loading products" });
  }
};

export const getProductbyId = async (req, res) => {
  const { id } = req.params;
  
  // Validate ID
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid product ID" });
  }

  try{
    // Check cached first
    const cacheKey = await productCacheKey("item", id);
    const cached = await redis.get(cacheKey);
    if(cached){
      return res.status(200).json(JSON.parse(cached)) // { success: true, data: products}
    }

    const products = await Product.findById(id).lean();
    if(!products){
      return res.status(404).json({success: false, message: 'Product ID not found!'})
    }

    // The response data store in redis
    const responseData = {success: true, data: products}
    // Store in cached for future access
    await redis.set(cacheKey, JSON.stringify(responseData), "EX", PRODUCT_CACHE_TTL);

    res.status(200).json(responseData);
    // { success: true, data: products};

  }catch (error){
    res
      .status(500)
      .json({success: false, message: 'Unable to find product ID!'})
  }
}

export const createProduct = async (req, res) => {
  // Already checked by createProductSchema: only name, price, image and
  // category are present, with valid values.
  const product = req.body;

  try {
    const cloudinaryResponse = await cloudinary.uploader.upload(product.image, {folder: "products"});
    
    const newProduct = new Product({
      ...product,
      image: cloudinaryResponse.secure_url,
      imagePublicId: cloudinaryResponse.public_id 
    }); // create a new product instance

    await newProduct.save(); //save the product to mongodb

    // clear all product caches since list changed
    await invalidateProductCache();

    res.status(201).json({ success: true, data: newProduct });
  } catch (error) {
    console.error("Error in creating product:", error.message);
    res
      .status(500)
      .json({ success: false, message: "Server error while creating product" });
  }
};

export const deleteProduct = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid product ID" });
  }

  try {
    const product = await Product.findById(id);
    if (!product) {
        return res.status(404).json({ success: false, message: "Product not found" });
    }

    if(product.imagePublicId){
      try {
        await cloudinary.uploader.destroy(product.imagePublicId)
        
      } catch (error) {
        console.log("Cloudinary deleted failed: ", error.message);
      }
    }

    await Product.findByIdAndDelete(id);

    // Take the product out of every cart so no cart points at nothing
    await User.updateMany(
      { "cartItems.product": id },
      { $pull: { cartItems: { product: id } } },
    );

    // clear all product caches since list changed
    await invalidateProductCache();

    res.status(200).json({ success: true, message: "Product deleted successfully" });
  } catch (error) {
    console.error("Error in deleting product:", error.message);
    res
      .status(500)
      .json({ success: false, message: "Server error while deleting product" });
  }
};

export const updateProduct = async (req, res) => {
  const { id } = req.params;
  const product = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid product ID" });
  }
  
  try {
    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }
    const isNewImage = product.image && !product.image.startsWith("https://res.cloudinary.com");
    let updateData = { ...product };

    if(isNewImage){
      try {
        await cloudinary.uploader.destroy(existingProduct.imagePublicId);
        
      } catch (error) {
        console.log("Cloudinary delete failed: ", error.message);
      }
      
      const cloudinaryResponse = await cloudinary.uploader.upload(product.image, {folder: "products"});

      updateData = {
          ...product,
          image: cloudinaryResponse.secure_url,
          imagePublicId: cloudinaryResponse.public_id
      };
    }

    const updatedProduct = await Product.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }); // find product and update in mongo

    // clear all product caches since list changed
    await invalidateProductCache();

    res.status(200).json({ success: true, data: updatedProduct });
  } catch (error) {
    console.error("Error in updating product:", error.message);
    res
      .status(500)
      .json({ success: false, message: "Server error while updating product" });
  }
};
