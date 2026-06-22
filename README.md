"# zynventure_backend , this is an assisment" 

I used sqlite (local db)
the db has two tables User and Product

Product Scheme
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

User Scheme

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


I used sequelize for ORM to prevent SQL Injection 

I used REST CLIENT EXtension to test the APIS



the logs for APi calss are being stored in access.log file 
eg->[2026-06-22T12:33:39.672Z] POST request made to: /api/auth/login