const path = require("path");
require("dotenv").config();

const express = require("express");

const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const session = require("express-session");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const flash = require("connect-flash");
const multer = require("multer");
const fs = require("fs");
const MongoStore = require("connect-mongo");

const { connectDB, User, Project, Review } = require("../backend");
const { runReview } = require("./src/agents/orchestrator");
const { fetchGitHubRepo } = require("./src/lib/githubClient");

const app = express();
const PORT = process.env.PORT || 7000;
const dburl = process.env.ATLAS_URL;

// Multer config for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, "../uploads")),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage });

// View engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "../frontend/views"));
app.engine("ejs", ejsMate);

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "../frontend/public")));

// Health check (before session middleware so it never touches Mongo)
app.get("/health", (req, res) => {
  res.json({ service: "gateway", status: "healthy" });
});

// Session
const store = MongoStore.create({
  mongoUrl: dburl,
  touchAfter: 24 * 3600,
});

app.use(
  session({
    store,
    secret: process.env.SECRET || "fallbacksecret",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 7 * 24 * 60 * 60 * 1000 },
  })
);

app.use(flash());

// Passport
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// Global locals
app.use((req, res, next) => {
  res.locals.currentUser = req.user;
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  next();
});

// Auth middleware
const isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    req.flash("error", "You must be logged in");
    return res.redirect("/login");
  }
  next();
};

// ========================
// HOME
// ========================
app.get("/", (req, res) => {
  res.render("home");
});

// ========================
// PUBLIC SAMPLE PROJECTS
// ========================
app.get("/samples", async (req, res, next) => {
  try {
    const projects = await Project.find({ status: "completed" })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("reviews");
    res.render("samples", { projects });
  } catch (err) {
    next(err);
  }
});

app.get("/sample/:id", async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate("reviews")
      .populate("owner");
    if (!project) {
      req.flash("error", "Sample not found");
      return res.redirect("/samples");
    }
    res.render("project/show", { project, isSample: true });
  } catch (err) {
    next(err);
  }
});

app.get("/sample-review/:id", async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id).populate("project");
    if (!review) {
      req.flash("error", "Review not found");
      return res.redirect("/samples");
    }
    res.render("review/show", { review, isSample: true });
  } catch (err) {
    next(err);
  }
});

// ========================
// DASHBOARD
// ========================
app.get("/dashboard", isLoggedIn, async (req, res, next) => {
  try {
    const projects = await Project.find({ owner: req.user._id })
      .sort({ createdAt: -1 })
      .populate("reviews");
    res.render("dashboard", { projects });
  } catch (err) {
    next(err);
  }
});

// ========================
// PROJECT ROUTES
// ========================

// NEW - Upload form
app.get("/project/new", isLoggedIn, (req, res) => {
  res.render("project/new");
});

// CREATE - Handle upload
app.post("/project", isLoggedIn, upload.array("files", 20), async (req, res, next) => {
  try {
    const { name, description, githubUrl, snippetNames, snippetCodes } = req.body;

    const projectData = {
      name: name || "Untitled Project",
      description: description || "",
      owner: req.user._id,
      files: [],
    };

    // Handle GitHub URL import
    if (githubUrl && githubUrl.trim()) {
      try {
        const files = await fetchGitHubRepo(githubUrl.trim());
        projectData.files = files;
        projectData.description = projectData.description || `Imported from ${githubUrl}`;
        req.flash("success", `Imported ${files.length} files from GitHub!`);
      } catch (err) {
        req.flash("error", `Failed to import from GitHub: ${err.message}`);
        return res.redirect("/project/new");
      }
    } else {
      // Process uploaded files
      if (req.files && req.files.length > 0) {
        for (const file of req.files) {
          const content = fs.readFileSync(file.path, "utf-8");
          const ext = file.originalname.split(".").pop();
          projectData.files.push({
            filename: file.originalname,
            filepath: file.path,
            language: ext,
            content,
          });
        }
      }

      // Process pasted code snippets
      if (snippetCodes) {
        const names = snippetNames || {};
        const indices = Object.keys(snippetCodes);
        for (const idx of indices) {
          const code = snippetCodes[idx];
          if (code && code.trim()) {
            const rawName = names[idx];
            const filename = (rawName && rawName.trim()) || `snippet-${parseInt(idx, 10) + 1}.txt`;
            const ext = filename.includes(".") ? filename.split(".").pop() : "txt";
            projectData.files.push({
              filename,
              language: ext,
              content: code.trim(),
            });
          }
        }
      }
    }

    const project = new Project(projectData);
    project.owner = req.user._id;
    await project.save();

    // Auto-start AI review
    const review = new Review({
      project: project._id,
      owner: req.user._id,
      status: "pending",
    });
    await review.save();

    project.reviews.push(review._id);
    project.status = "reviewing";
    await project.save();

    // Run AI agents (non-blocking)
    runReview(project, review).catch((err) => {
      console.error("Auto-review failed:", err);
      review.status = "failed";
      review.save();
    });

    req.flash("success", "Project uploaded! AI review started — refresh to see results.");
    res.redirect(`/review/${review._id}`);
  } catch (err) {
    next(err);
  }
});

// SHOW - Project detail
app.get("/project/:id", isLoggedIn, async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate("reviews")
      .populate("owner");
    if (!project) {
      req.flash("error", "Project not found");
      return res.redirect("/dashboard");
    }
    res.render("project/show", { project, isSample: false });
  } catch (err) {
    next(err);
  }
});

// DELETE project
app.delete("/project/:id", isLoggedIn, async (req, res, next) => {
  try {
    const { id } = req.params;
    await Project.findByIdAndDelete(id);
    await Review.deleteMany({ project: id });
    req.flash("success", "Project deleted");
    res.redirect("/dashboard");
  } catch (err) {
    next(err);
  }
});

// ========================
// REVIEW ROUTES
// ========================

// START REVIEW - Trigger AI agents
app.post("/project/:id/review", isLoggedIn, async (req, res, next) => {
  try {
    const { id } = req.params;
    const project = await Project.findById(id);

    if (!project) {
      req.flash("error", "Project not found");
      return res.redirect("/dashboard");
    }

    // Create review document
    const review = new Review({
      project: project._id,
      owner: req.user._id,
      status: "pending",
    });
    await review.save();

    // Link review to project
    project.reviews.push(review._id);
    project.status = "reviewing";
    await project.save();

    // Run AI agents (non-blocking - redirect immediately)
    runReview(project, review).catch((err) => {
      console.error("Review failed:", err);
      review.status = "failed";
      review.save();
    });

    req.flash("success", "AI review started! Refresh to see results.");
    res.redirect(`/review/${review._id}`);
  } catch (err) {
    next(err);
  }
});

// SHOW REVIEW - View results
app.get("/review/:id", isLoggedIn, async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id).populate("project");
    if (!review) {
      req.flash("error", "Review not found");
      return res.redirect("/dashboard");
    }
    res.render("review/show", { review });
  } catch (err) {
    next(err);
  }
});

// STOP REVIEW - Cancel running review
app.post("/review/:id/stop", isLoggedIn, async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      req.flash("error", "Review not found");
      return res.redirect("/dashboard");
    }

    // Only allow stopping if review is running or pending
    if (review.status !== "running" && review.status !== "pending") {
      req.flash("error", "Review is not running");
      return res.redirect(`/review/${review._id}`);
    }

    // Mark review as cancelled
    review.status = "cancelled";
    review.completedAt = new Date();
    review.overallSummary = "Review was cancelled by user";
    await review.save();

    // Update project status back to pending
    const project = await Project.findById(review.project);
    if (project) {
      project.status = "pending";
      await project.save();
    }

    req.flash("success", "Review cancelled");
    res.redirect(`/review/${review._id}`);
  } catch (err) {
    next(err);
  }
});

// Review history
app.get("/reviews", isLoggedIn, async (req, res, next) => {
  try {
    const reviews = await Review.find({ owner: req.user._id })
      .sort({ startedAt: -1 })
      .populate("project");
    res.render("review/history", { reviews });
  } catch (err) {
    next(err);
  }
});

// ========================
// AUTH ROUTES
// ========================

// SIGNUP
app.get("/signup", (req, res) => {
  res.render("auth/signup");
});

app.post("/signup", async (req, res, next) => {
  try {
    const { username, email, password } = req.body;
    const newUser = new User({ email, username });
    const registeredUser = await User.register(newUser, password);
    req.login(registeredUser, (err) => {
      if (err) return next(err);
      req.flash("success", "Welcome to AI Code Reviewer!");
      res.redirect("/dashboard");
    });
  } catch (err) {
    req.flash("error", err.message || "Registration failed");
    res.redirect("/signup");
  }
});

// LOGIN
app.get("/login", (req, res) => {
  res.render("auth/login");
});

app.post(
  "/login",
  passport.authenticate("local", {
    failureRedirect: "/login",
    failureFlash: true,
  }),
  (req, res) => {
    req.flash("success", "Logged in!");
    res.redirect("/dashboard");
  }
);

// LOGOUT
app.get("/logout", (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    res.redirect("/");
  });
});

// ========================
// 404 HANDLER
// ========================
app.all("*", (req, res) => {
  res.status(404).render("home");
});

// ========================
// GLOBAL ERROR HANDLER
// ========================
app.use((err, req, res, next) => {
  console.error("Server error:", err.message);
  req.flash("error", "Something went wrong: " + (err.message || "Unknown error"));
  res.redirect("/dashboard");
});

// ========================
// DATABASE & SERVER
// ========================
connectDB(dburl)
  .then(() => {
    console.log("Connected to MongoDB");
    app.listen(PORT, () => {
      console.log(`Gateway running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });
