const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const app = express();

const JWT_SECRET = process.env.JWT_SECRET || "finance_secret_123";

app.use(express.json());

// IS LINE KO DHYAN SE DEKHO: Agar index.html bahar hai toh ye line sahi hai
app.use(express.static(__dirname)); 

// MongoDB Connection (Render ke Environment Variable se connect hoga)
const mongoURI = process.env.MONGO_URI || "mongodb+srv://project997700_db_user:finance_pswd100@cluster0.4zqrbs8.mongodb.net/financeDB?retryWrites=true&w=majority";

mongoose.connect(mongoURI)
  .then(() => console.log("Mubarak ho! Atlas Connect ho gaya ✅"))
  .catch(err => console.log("Connection Error: ", err));

const userSchema = new mongoose.Schema({
    email: { type: String, unique: true, required: true },
    password: { type: String, required: true }
});
const User = mongoose.model("User", userSchema);

const expenseSchema = new mongoose.Schema({
    userId: mongoose.Schema.Types.ObjectId,
    title: String,
    amount: Number,
    category: String,
    date: String
});
const Expense = mongoose.model("Expense", expenseSchema);

// Auth
app.post("/signup", async (req, res) => {
    try {
        const hashedPassword = await bcrypt.hash(req.body.password, 10);
        const user = new User({ email: req.body.email, password: hashedPassword });
        await user.save();
        res.json({ message: "Success" });
    } catch (err) { res.status(400).json({ error: "User exists" }); }
});

app.post("/login", async (req, res) => {
    const user = await User.findOne({ email: req.body.email });
    if (user && await bcrypt.compare(req.body.password, user.password)) {
        const token = jwt.sign({ userId: user._id }, JWT_SECRET);
        res.json({ token });
    } else { res.status(401).json({ error: "Invalid Credentials" }); }
});

// Data
app.get("/expenses", async (req, res) => {
    try {
        const token = req.headers.authorization;
        const decoded = jwt.verify(token, JWT_SECRET);
        const data = await Expense.find({ userId: decoded.userId }).sort({_id: -1});
        res.json(data);
    } catch (err) { res.status(401).send("Unauthorized"); }
});

app.post("/add-expense", async (req, res) => {
    try {
        const token = req.headers.authorization;
        const decoded = jwt.verify(token, JWT_SECRET);
        const newExp = new Expense({ ...req.body, userId: decoded.userId });
        await newExp.save();
        res.json(newExp);
    } catch (err) { res.status(401).send("Error adding expense"); }
});

app.delete("/delete-expense/:id", async (req, res) => {
    await Expense.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
});

// Port for Render
const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT} 🚀`));
