if (process.env.NODE_ENV !== "production") {
  require("dotenv").config();
}

const mongoose = require("mongoose");
const User = require("../models/user");
const Project = require("../models/project");
const Review = require("../models/review");

const dburl = process.env.ATLAS_URL;

const sampleCode = `function calculateDiscount(price, discountPercent) {
  if (discountPercent > 100) {
    return price;
  }
  const discount = price * (discountPercent / 100);
  return price - discount;
}

function validateEmail(email) {
  const re = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
  return re.test(email);
}

async function fetchUserData(userId) {
  const response = await fetch(\`/api/users/\${userId}\`);
  const data = await response.json();
  return data;
}

class ShoppingCart {
  constructor() {
    this.items = [];
  }

  addItem(item, quantity) {
    const existing = this.items.find(i => i.id === item.id);
    if (existing) {
      existing.quantity += quantity;
    } else {
      this.items.push({ ...item, quantity });
    }
  }

  getTotal() {
    let total = 0;
    for (let i = 0; i < this.items.length; i++) {
      total += this.items[i].price * this.items[i].quantity;
    }
    return total;
  }

  removeItem(itemId) {
    this.items = this.items.filter(i => i.id !== itemId);
  }
}

module.exports = { calculateDiscount, validateEmail, fetchUserData, ShoppingCart };`;

async function seed() {
  await mongoose.connect(dburl);
  console.log("Connected to MongoDB");

  // Clear existing data
  await User.deleteMany({});
  await Project.deleteMany({});
  await Review.deleteMany({});

  // Create demo user
  const user = new User({
    username: "demo",
    email: "demo@example.com",
  });
  const registeredUser = await User.register(user, "demo123");
  console.log("Created demo user: demo / demo123");

  // Create 10 sample projects with different code samples
  const sampleProjects = [
    {
      name: "Shopping Cart API",
      description: "A simple shopping cart implementation with discount calculation and email validation",
      codeSnippet: sampleCode,
      owner: registeredUser._id,
      status: "completed",
    },
    {
      name: "User Auth Module",
      description: "Authentication module with login, signup, and session management",
      codeSnippet: `const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');

const SECRET = 'hardcoded_secret_123';

router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const query = "SELECT * FROM users WHERE username='" + username + "'";
  const user = await db.query(query);
  if (user && user.password === password) {
    const token = jwt.sign({ id: user.id }, SECRET);
    res.json({ token });
  } else {
    res.status(401).json({ error: 'Invalid credentials' });
  }
});

module.exports = router;`,
      owner: registeredUser._id,
      status: "completed",
    },
    {
      name: "REST API with Express",
      description: "Simple REST API with CRUD operations",
      codeSnippet: `const express = require('express');
const app = express();
app.use(express.json());

let items = [];

app.get('/items', (req, res) => {
  res.json(items);
});

app.post('/items', (req, res) => {
  const item = req.body;
  items.push(item);
  res.status(201).json(item);
});

app.delete('/items/:id', (req, res) => {
  items = items.filter(i => i.id !== req.params.id);
  res.json({ success: true });
});

app.listen(3000);`,
      owner: registeredUser._id,
      status: "completed",
    },
    {
      name: "Todo List App",
      description: "Simple todo list with add, remove, and toggle functionality",
      codeSnippet: `class TodoList {
  constructor() {
    this.todos = [];
  }

  addTodo(title) {
    this.todos.push({
      id: Date.now(),
      title,
      completed: false
    });
  }

  removeTodo(id) {
    this.todos = this.todos.filter(t => t.id !== id);
  }

  toggleTodo(id) {
    const todo = this.todos.find(t => t.id === id);
    if (todo) todo.completed = !todo.completed;
  }

  getCompleted() {
    return this.todos.filter(t => t.completed);
  }
}

module.exports = TodoList;`,
      owner: registeredUser._id,
      status: "completed",
    },
    {
      name: "File Upload Handler",
      description: "Express middleware for handling file uploads with multer",
      codeSnippet: `const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

app.post('/upload', upload.single('file'), (req, res) => {
  res.json({ file: req.file });
});`,
      owner: registeredUser._id,
      status: "completed",
    },
    {
      name: "Database Connection Pool",
      description: "MongoDB connection pool management with error handling",
      codeSnippet: `const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('MongoDB Connected');
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
};

mongoose.connection.on('disconnected', () => {
  console.log('MongoDB disconnected');
});

module.exports = connectDB;`,
      owner: registeredUser._id,
      status: "completed",
    },
    {
      name: "Password Validator",
      description: "Password strength checker with regex validation",
      codeSnippet: `function validatePassword(password) {
  const errors = [];
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain uppercase letter');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain lowercase letter');
  }
  
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain a number');
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

module.exports = validatePassword;`,
      owner: registeredUser._id,
      status: "completed",
    },
    {
      name: "API Rate Limiter",
      description: "Simple rate limiting middleware for Express",
      codeSnippet: `const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP'
});

app.use('/api/', limiter);

app.get('/api/data', (req, res) => {
  res.json({ data: 'Hello World' });
});`,
      owner: registeredUser._id,
      status: "completed",
    },
    {
      name: "Email Service",
      description: "Nodemailer email service with template support",
      codeSnippet: `const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL,
    pass: process.env.PASSWORD
  }
});

async function sendEmail(to, subject, html) {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL,
      to,
      subject,
      html
    });
    return { success: true };
  } catch (error) {
    return { success: false, error };
  }
}

module.exports = sendEmail;`,
      owner: registeredUser._id,
      status: "completed",
    },
    {
      name: "Data Parser Utility",
      description: "Utility functions for parsing and validating data",
      codeSnippet: `function parseJSON(str) {
  try {
    return JSON.parse(str);
  } catch (e) {
    return null;
  }
}

function isValidEmail(email) {
  const re = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
  return re.test(email);
}

function sanitizeInput(input) {
  return input.replace(/[<>]/g, '');
}

function formatDate(date) {
  return new Date(date).toISOString().split('T')[0];
}

module.exports = { parseJSON, isValidEmail, sanitizeInput, formatDate };`,
      owner: registeredUser._id,
      status: "completed",
    }
  ];

  const projects = await Project.insertMany(sampleProjects);
  console.log(`Created ${projects.length} sample projects`);

  // Create sample reviews for each project
  const sampleReviews = projects.map(project => ({
    project: project._id,
    owner: registeredUser._id,
    status: "completed",
    agents: [
      {
        agentName: "quality",
        status: "completed",
        score: Math.floor(Math.random() * 30) + 70,
        summary: "Code follows good practices with clear structure and naming conventions.",
        findings: [
          {
            severity: "info",
            title: "Good Code Organization",
            description: "The code is well-structured with logical separation of concerns.",
            line: null,
            suggestion: null
          }
        ],
        completedAt: new Date()
      },
      {
        agentName: "bug",
        status: "completed",
        score: Math.floor(Math.random() * 25) + 75,
        summary: "No critical bugs found. Minor edge cases could be handled better.",
        findings: [
          {
            severity: "low",
            title: "Missing Input Validation",
            description: "Some functions don't validate input parameters.",
            line: 15,
            suggestion: "Add input validation at the start of functions."
          }
        ],
        completedAt: new Date()
      },
      {
        agentName: "security",
        status: "completed",
        score: Math.floor(Math.random() * 35) + 65,
        summary: "Overall security is acceptable but some improvements recommended.",
        findings: [
          {
            severity: "medium",
            title: "Hardcoded Credentials",
            description: "API keys or secrets should be stored in environment variables.",
            line: 8,
            suggestion: "Use environment variables for sensitive data."
          }
        ],
        completedAt: new Date()
      },
      {
        agentName: "test",
        status: "completed",
        score: Math.floor(Math.random() * 30) + 70,
        summary: "Code is testable with clear function boundaries.",
        findings: [
          {
            severity: "info",
            title: "Good Testability",
            description: "Functions are pure and easy to test.",
            line: null,
            suggestion: null
          }
        ],
        generatedTests: `const assert = require('assert');

describe('Sample Tests', () => {
  it('should work correctly', () => {
    assert.strictEqual(1 + 1, 2);
  });
});`,
        completedAt: new Date()
      }
    ],
    overallScore: Math.floor(Math.random() * 25) + 70,
    overallSummary: "Code Quality: Good | Bugs: Few | Security: Acceptable | Tests: Passable",
    startedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
    completedAt: new Date()
  }));

  const reviews = await Review.insertMany(sampleReviews);
  console.log(`Created ${reviews.length} sample reviews`);

  // Link reviews to projects
  for (let i = 0; i < projects.length; i++) {
    projects[i].reviews.push(reviews[i]._id);
    await projects[i].save();
  }

  console.log("\nSeed complete!");
  console.log("Login with: demo / demo123");
  console.log("Sample projects are available for public viewing");
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});