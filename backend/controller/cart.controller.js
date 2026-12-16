import toUserResponse from "../utils/responseHelper.js";
import Product from "../models/product.model.js";
import mongoose from "mongoose";
import { populateCart, MAX_ITEM_QUANTITY } from "../utils/cart.utils.js";

// This end point get both cart item and user info
export const getSessionData = async (req, res) => {
    const user = req.user;

    try {
        await populateCart(user);

        //cartItems shape
        //cartItems: [
        //     { quantity: 2, product: { name: "Rose Serum", price: 45, image: "..." } },
        //     { quantity: 1, product: { name: "Face Cream", price: 30, image: "..." } }
        // ]
        
        res.status(200).json({ success: true, data: {
            cart: user.cartItems, 
            user: toUserResponse(user),
        }});
        
    } catch (error) {
        console.log("Error in getting cart products: ", error.message);
        res.status(500).json({ success: false, message: "Something went wrong with your cart. Please try again." });
    }
}

export const addToCart = async (req, res) => {
    const { productId, quantity = 1 } = req.body;
    const user = req.user;

    if (!mongoose.isValidObjectId(productId)) {
        return res.status(400).json({ success: false, message: "Invalid product ID" });
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_ITEM_QUANTITY) {
        return res.status(400).json({ success: false, message: `Quantity must be between 1 and ${MAX_ITEM_QUANTITY}` });
    }

    try {
        const productExists = await Product.exists({ _id: productId });
        if (!productExists) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        const existingItem = user.cartItems.find(item => item.product.toString() === productId);
        if(existingItem){
            if (existingItem.quantity + quantity > MAX_ITEM_QUANTITY) {
                return res.status(400).json({ success: false, message: `You can add up to ${MAX_ITEM_QUANTITY} of each item` });
            }
            existingItem.quantity += quantity;
        }else{
            user.cartItems.push({product: productId, quantity})
        }
    
        await user.save();
        await populateCart(user);

        res.status(200).json({ success: true, data: { cart: user.cartItems } });
        
    } catch (error) {
        console.log("Error in add to cart: ", error.message);
        return res.status(500).json({ success: false, message: "Something went wrong with your cart. Please try again." });
    }
}

export const updateQuantity = async (req, res) => {
    const {id: productId} = req.params;
    const { quantity } = req.body;
    const user = req.user;

    try {
        const existingItem = user.cartItems.find(item => item.product.toString() === productId);

        if (!existingItem) {
            return res.status(404).json({ success: false, message: "Item not found in cart" });
        }

        if (!Number.isInteger(quantity)) {
            return res.status(400).json({ success: false, message: "Quantity must be a whole number" });
        }

        if(quantity > MAX_ITEM_QUANTITY){
            return res.status(400).json({ success: false, message: "Item quantity exceed limit!"})
        }

        else if (quantity <= 0) {
            user.cartItems = user.cartItems.filter(item => item.product.toString() !== productId);

        } else {
            existingItem.quantity = quantity;
        }

        await user.save();
        await populateCart(user);

        res.status(200).json({ success: true, data: { cart: user.cartItems } });

    } catch (error) {
        console.log("Error in updating quantity: ", error.message)
        return res.status(500).json({ success: false, message: "Something went wrong with your cart. Please try again." });
    }
}

export const removeFromCart = async (req, res) => {
    const {id: productId} = req.params;
    const user = req.user;

    try {
        user.cartItems = user.cartItems.filter(item => item.product.toString() !== productId);
        await user.save();
        await populateCart(user);

        res.status(200).json({ success: true, data: { cart: user.cartItems } });

    } catch (error) {

        console.log("Error in removing item: ", error.message)
        return res.status(500).json({ success: false, message: "Something went wrong with your cart. Please try again." });

    }
}

export const removeAllFromCart = async (req, res) => {
    const user = req.user;
    try {
        user.cartItems = [];
        await user.save();
    
        res.status(200).json({ success: true, data: { cart: user.cartItems } });
        
    } catch (error) {
        console.log("Error in clearing cart: ", error.message)
        return res.status(500).json({ success: false, message: "Something went wrong with your cart. Please try again." });
    }
}

export const mergeCart = async (req, res) => {
    const items = req.body.items;
    const user = req.user;
    try{
        if(!Array.isArray(items) || items.length > 50) {
            return res.status(400).json({ success: false, message: "Invalid cart items"});
        }

        // Validate productID and quantity is positive from the request body
        const validItems = items.filter(item => {
            return mongoose.isValidObjectId(item?.productId) && Number.isInteger(item.quantity) && item.quantity > 0});
        const ids = validItems.map(item => item.productId.toString()); // get id
        
        // Use the ids to query the database and get the valid products from database
        const products = await Product.find({ _id: { $in: ids } }).select("_id");
        const validProductsIds = new Set(products.map(product => product._id.toString()));

        // The merge loop
        validItems.forEach(item =>{
            if(!validProductsIds.has(item.productId.toString())){
                return; // skip invalid productId (no product found in database)
            }

            const existingItem = user.cartItems.find(userItem => userItem.product.toString() === item.productId);
            if(existingItem){
                existingItem.quantity = Math.min(existingItem.quantity + item.quantity, MAX_ITEM_QUANTITY);
            }else{
                user.cartItems.push({product: item.productId, quantity: Math.min(item.quantity, MAX_ITEM_QUANTITY)});
            }

        })

        await user.save();
        await populateCart(user);

        return res.status(200).json({ success: true, data: { cart: user.cartItems }}); 

    }catch(error){

        console.log("Error in merging cart: ", error.message);
        return res.status(500).json({ success: false, message: "Something went wrong with your cart. Please try again." });

    }
}