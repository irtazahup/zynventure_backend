// Add this line at the VERY top of server.js (before imports)
require('dotenv').config();

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Product } = require('./database');
const authenticateToken = require('./authMiddleware');
const fs = require('fs');
const path = require('path');
const cors = require('cors');


const app = express();
//  2. Enable CORS for all origins (Great for development)
app.use(cors());
// Create a write stream to append logs to a file named 'access.log'
const logStream = fs.createWriteStream(path.join(__dirname, 'access.log'), { flags: 'a' });

//  Updated: Pull from process.env with fallbacks
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
    console.error("CRITICAL ERROR: JWT_SECRET is not defined in .env file!");
    process.exit(1);
}
// --------------------------------------------------------
// MIDDLEWARES
// --------------------------------------------------------

// Middleware 1: Standard JSON body parsing
app.use(express.json());

// --------------------------------------------------------
// UPDATED LOGGING MIDDLEWARE
// --------------------------------------------------------
app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    const logLine = `[${timestamp}] ${req.method} request made to: ${req.url}\n`;
    
    // 1. Log to the terminal console (so you can still see it live)
    console.log(logLine.trim());
    
    // 2. Append the log line directly into the access.log text file
    logStream.write(logLine);
    
    next();
});

// --------------------------------------------------------
// AUTHENTICATION ROUTES (Signup, Login, Password Reset)
// --------------------------------------------------------

// User Signup
app.post('/api/auth/signup', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Input Validation
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required.' });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ error: 'User already exists with this email.' });
        }

        // Hash password and store user securely
       
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await User.create({ email, password: hashedPassword });

        return res.status(201).json({ message: 'User registered successfully!', userId: newUser.id });
    } catch (error) {
        console.error("SIGNUP ERROR DETAILS:", error); 
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

// User Login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Input Validation
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required.' });
        }

        // Find user by email
        const user = await User.findOne({ where: { email } });
        if (!user) {
            return res.status(400).json({ error: 'Invalid email or password.' });
        }

        // Verify password hash matching
        // 👇 FIXED: Changed bcrypt to bcryptjs to match your import variable
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ error: 'Invalid email or password.' });
        }

        // Generate JWT Authorization Token valid for 2 hours
        const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '2h' });
        return res.status(200).json({ message: 'Login successful', token });
    } catch (error) {
        console.error("LOGIN ERROR DETAILS:", error); 
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Password Reset (Simplified for local assignment validation)
app.post('/api/auth/reset-password', async (req, res) => {
    try {
        const { email, newPassword } = req.body;

        // Input Validation
        if (!email || !newPassword) {
            return res.status(400).json({ error: 'Email and new password are required.' });
        }

        const user = await User.findOne({ where: { email } });
        if (!user) {
            return res.status(404).json({ error: 'No user found with this email address.' });
        }

        // Hash the new password structure
        // 👇 FIXED: Changed bcrypt to bcryptjs to match your import variable
        const hashedNewPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedNewPassword;
        await user.save();

        return res.status(200).json({ message: 'Password has been updated successfully.' });
    } catch (error) {
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

// --------------------------------------------------------
// PROTECTED PRODUCT CRUD ROUTES (Requires JWT authentication)
// --------------------------------------------------------

// CREATE a Product
app.post('/api/products', authenticateToken, async (req, res) => {
    try {
        const { title, price, inventory } = req.body;

        // Validate individual product data conditions
        if (!title || price === undefined || inventory === undefined) {
            return res.status(400).json({ error: 'Missing parameters. Product requires title, price, and inventory.' });
        }
        if (price < 0 || inventory < 0) {
            return res.status(400).json({ error: 'Price and inventory numbers must be non-negative values.' });
        }

        // Create product associated to the authenticated user
        const product = await Product.create({
            title,
            price,
            inventory,
            UserId: req.user.userId
        });

        return res.status(201).json(product);
    } catch (error) {
        return res.status(500).json({ error: 'Failed to create product structure.' });
    }
});

// READ all Products belonging to the logged-in user
app.get('/api/products', authenticateToken, async (req, res) => {
    try {
        const products = await Product.findAll({ where: { UserId: req.user.userId } });
        return res.status(200).json(products);
    } catch (error) {
        return res.status(500).json({ error: 'Failed to fetch items.' });
    }
});

// READ a single Product by ID
app.get('/api/products/:id', authenticateToken, async (req, res) => {
    try {
        const product = await Product.findOne({ where: { id: req.params.id, UserId: req.user.userId } });
        if (!product) {
            return res.status(404).json({ error: 'Product not found or access denied.' });
        }
        return res.status(200).json(product);
    } catch (error) {
        return res.status(500).json({ error: 'Server Error occurred retrieving resource.' });
    }
});

// UPDATE a Product by ID
app.put('/api/products/:id', authenticateToken, async (req, res) => {
    try {
        const { title, price, inventory } = req.body;
        const product = await Product.findOne({ where: { id: req.params.id, UserId: req.user.userId } });

        if (!product) {
            return res.status(404).json({ error: 'Product not found or access unauthorized.' });
        }

        // Handle validations if fields are being passed for update
        if (price !== undefined && price < 0) return res.status(400).json({ error: 'Price cannot be negative.' });
        if (inventory !== undefined && inventory < 0) return res.status(400).json({ error: 'Inventory cannot be negative.' });

        // Update values dynamically
        product.title = title !== undefined ? title : product.title;
        product.price = price !== undefined ? price : product.price;
        product.inventory = inventory !== undefined ? inventory : product.inventory;

        await product.save();
        return res.status(200).json({ message: 'Product updated successfully', product });
    } catch (error) {
        return res.status(500).json({ error: 'Failed to update item processing.' });
    }
});

// DELETE a Product by ID
app.delete('/api/products/:id', authenticateToken, async (req, res) => {
    try {
        const product = await Product.findOne({ where: { id: req.params.id, UserId: req.user.userId } });

        if (!product) {
            return res.status(404).json({ error: 'Product not found or access unauthorized.' });
        }

        await product.destroy();
        return res.status(200).json({ message: 'Product deleted safely from records.' });
    } catch (error) {
        return res.status(500).json({ error: 'Failed to delete data entry.' });
    }
});



// --------------------------------------------------------
// SERVER INIT
// --------------------------------------------------------
app.listen(PORT, () => {
    console.log(`🚀 Shopify CRUD Backend online on http://localhost:${PORT}`);
});
