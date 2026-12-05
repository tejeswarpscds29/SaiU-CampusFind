
require("dotenv").config();
const mongoose = require("mongoose");

const items = [
    ["Mobile Phone", "Electronics", "Library", "Lost"],
    ["Wallet", "Personal", "Canteen", "Found"],
    ["ID Card", "Documents", "Classroom", "Found"],
    ["Laptop", "Electronics", "Computer Lab", "Lost"],
    ["Water Bottle", "Personal", "Sports Ground", "Found"],
    ["Headphones", "Electronics", "Library", "Lost"],
    ["Keys", "Personal", "Parking Area", "Found"],
    ["Notebook", "Stationery", "Classroom", "Lost"],
    ["Backpack", "Bags", "Auditorium", "Found"],
    ["Watch", "Accessories", "Canteen", "Lost"]
];

async function seed() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected Successfully");

        const collection =
            mongoose.connection.collection("items");

        for (const [name, category, location, type] of items) {
            await collection.updateOne(
                { name, location, type },
                {
                    $setOnInsert: {
                        name,
                        category,
                        location,
                        type,
                        description: `${type} ${name}`,
                        date: new Date(),
                        image: "",
                        status: "Open"
                    }
                },
                { upsert: true }
            );
        }

        console.log("Items Added Successfully");
        console.log("Total Items:",
            await collection.countDocuments());

    } catch (error) {
        console.error(error.message);
    } finally {
        await mongoose.disconnect();
    }
}

seed();
