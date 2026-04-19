const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const app = express();

const JWT_SECRET = "finance_secret_123";

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

mongoose.connect("mongodb://project997700_db_user:finance_pswd100@ac-uhyh1oy-shard-00-00.4zqrbs8.mongodb.net:27017,ac-uhyh1oy-shard-00-01.4zqrbs8.mongodb.net:27017,ac-uhyh1oy-shard-00-02.4zqrbs8.mongodb.net:27017/?ssl=true&replicaSet=atlas-4xdunk-shard-0&authSource=admin&appName=Cluster0")
  .then(() => console.log("Mubarak ho! Atlas Connect ho gaya ✅"))
  .catch(err => console.log("Abhi bhi Error hai: ", err));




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
    const token = req.headers.authorization;
    const decoded = jwt.verify(token, JWT_SECRET);
    const newExp = new Expense({ ...req.body, userId: decoded.userId });
    await newExp.save();
    res.json(newExp);
});

app.delete("/delete-expense/:id", async (req, res) => {
    await Expense.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT} 🚀`));

