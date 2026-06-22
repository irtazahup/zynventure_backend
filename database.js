// Add this line at the very top of database.js
require('dotenv').config();

const { Sequelize, DataTypes } = require('sequelize');

// Initialize Sequelize with a local SQLite file database path from .env
const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: process.env.DATABASE_STORAGE || './database.sqlite', // 👈 Updated
    logging: false 
});

// Define User Model
const User = sequelize.define('User', {
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: { isEmail: true }
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    }
});

// Define Product Model
const Product = sequelize.define('Product', {
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    price: {
        type: DataTypes.FLOAT,
        allowNull: false,
        validate: { min: 0 }
    },
    inventory: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: { min: 0 }
    }
});

// Setup Relational Association (One User can have many Products)
User.hasMany(Product, { onDelete: 'CASCADE' });
Product.belongsTo(User);

// Sync database structures
sequelize.sync()
    .then(() => console.log('SQLite Relational Database & Tables Synced.'))
    .catch(err => console.error('Database sync error:', err));

// CRITICAL FIX: Explicit named exports matching your require statement
module.exports = {
    sequelize: sequelize,
    User: User,
    Product: Product
};