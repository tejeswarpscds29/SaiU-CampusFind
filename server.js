console.log("Running server file:", __filename);
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const app = express();
const PORT = Number(process.env.PORT || 3001);
const JWT_SECRET = process.env.JWT_SECRET;
const MONGO_URI =
  process.env.MONGO_URI || process.env.MONGODB_URI;

if (!JWT_SECRET || JWT_SECRET.length < 32 || !MONGO_URI) {
  console.error(
    "Set MONGO_URI and JWT_SECRET (at least 32 characters) in .env"
  );
  process.exit(1);
}

app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "public")));

const uploadDir = path.join(__dirname, "uploads");
fs.mkdirSync(uploadDir, { recursive: true });
app.use("/uploads", express.static(uploadDir));

// ===============================
// USER SCHEMA
// ===============================

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ["student", "admin"],
    default: "student"
  }
}, { timestamps: true });

const User = mongoose.model("User", userSchema);

// ===============================
// ITEM SCHEMA
// ===============================

const itemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    trim: true
  },
  location: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    required: true,
    enum: ["Lost", "Found"]
  },
  image: {
    type: String,
    default: ""
  },
  reportedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  status: {
    type: String,
    enum: ["Open", "Resolved"],
    default: "Open"
  }
}, {
  timestamps: true,
  collection: "items"
});

const Item = mongoose.model("Item", itemSchema);

// ===============================
// CLAIM SCHEMA
// ===============================

const claimSchema = new mongoose.Schema({
  itemId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Item",
    required: true
  },
  claimedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  reason: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ["Pending", "Approved", "Rejected"],
    default: "Pending"
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  }
}, { timestamps: true });

claimSchema.index(
  { itemId: 1, claimedBy: 1 },
  { unique: true }
);

const Claim = mongoose.model("Claim", claimSchema);

// ===============================
// HELPER FUNCTIONS
// ===============================

function safeUser(u) {
  return {
    id: String(u._id),
    name: u.name,
    email: u.email,
    role: u.role
  };
}

function makeToken(u) {
  return jwt.sign(
    { id: String(u._id) },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function validEmail(v) {
  return typeof v === "string" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) &&
    v.length <= 254;
}

function clean(v, max = 500) {
  return typeof v === "string"
    ? v.trim().slice(0, max)
    : "";
}

function fail(res, status, message) {
  return res.status(status).json({ message });
}

function handleAsync(fn) {
  return (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);
}

// ===============================
// AUTHENTICATION
// ===============================

async function auth(req, res, next) {
  try {
    const token = (
      req.headers.authorization || ""
    ).match(/^Bearer\s+(.+)$/i)?.[1];

    if (!token) {
      return fail(res, 401, "Please login first");
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return fail(res, 401, "Please login again");
    }

    req.user = user;
    next();

  } catch (error) {
    return fail(res, 401, "Please login again");
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== "admin") {
    return fail(res, 403, "Admin access required");
  }
  next();
}

// ===============================
// IMAGE UPLOAD
// ===============================

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(
      null,
      crypto.randomUUID() +
      path.extname(file.originalname).toLowerCase()
    );
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    cb(
      null,
      ["image/jpeg", "image/png", "image/webp"]
        .includes(file.mimetype)
    );
  }
});

function uploadPhoto(req, res, next) {
  upload.single("image")(req, res, err => {
    if (err) return next(err);
    next();
  });
}

function deleteUploadedFile(req) {
  if (req.file) {
    fs.unlink(req.file.path, () => {});
  }
}

// ===============================
// REGISTRATION API
// ===============================

app.post("/api/register", handleAsync(async (req, res) => {
  const name = clean(req.body.name, 100);
  const email = clean(req.body.email, 254).toLowerCase();
  const password = req.body.password;

  if (
    !name ||
    !validEmail(email) ||
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128
  ) {
    return fail(
      res,
      400,
      "Enter name, valid email and password (8-128 characters)"
    );
  }

  if (await User.exists({ email })) {
    return fail(res, 409, "Email already registered");
  }

  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 12),
    role: "student"
  });

  res.status(201).json({
    message: "Registration successful",
    token: makeToken(user),
    user: safeUser(user)
  });
}));

// ===============================
// LOGIN API
// ===============================

app.post("/api/login", handleAsync(async (req, res) => {
  const email = clean(req.body.email, 254).toLowerCase();
  const password = req.body.password;

  if (!validEmail(email) || typeof password !== "string") {
    return fail(res, 400, "Invalid login details");
  }

  const user = await User.findOne({ email });

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return fail(res, 401, "Invalid email or password");
  }

  res.json({
    message: "Login successful",
    token: makeToken(user),
    role: user.role,
    user: safeUser(user)
  });
}));

// ===============================
// STUDENT PROFILE
// ===============================

app.get("/api/profile", auth, (req, res) => {
  res.json(safeUser(req.user));
});

// ===============================
// GET ALL ITEMS
// ===============================

app.get("/api/items", handleAsync(async (req, res) => {
  const items = await Item.find()
    .sort({ createdAt: -1 })
    .lean();

  let claims = [];

  const token = (
    req.headers.authorization || ""
  ).match(/^Bearer\s+(.+)$/i)?.[1];

  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);

      if (await User.exists({ _id: decoded.id })) {
        claims = await Claim.find({
          claimedBy: decoded.id
        }).lean();
      }
    } catch (error) {
      // Public item listing remains available.
    }
  }

  const byItem = new Map(
    claims.map(c => [String(c.itemId), c.status])
  );

  res.json(
    items.map(item => ({
      ...item,
      claimStatus:
        byItem.get(String(item._id)) || null
    }))
  );
}));

// ===============================
// REPORT LOST / FOUND ITEM
// ===============================

app.post(
  "/api/items",
  auth,
  uploadPhoto,
  handleAsync(async (req, res) => {
    const name = clean(req.body.name, 120);
    const category = clean(req.body.category, 80);
    const location = clean(req.body.location, 120);
    const description = clean(req.body.description, 2000);
    const type = clean(req.body.type, 20);

    if (
      !name ||
      !category ||
      !location ||
      !description ||
      !["Lost", "Found"].includes(type)
    ) {
      deleteUploadedFile(req);

      return fail(
        res,
        400,
        "Name, category, location, description and Lost/Found type are required"
      );
    }

    const item = await Item.create({
      name,
      category,
      location,
      description,
      type,
      image: req.file
        ? "/uploads/" + req.file.filename
        : "",
      reportedBy: req.user._id
    });

    res.status(201).json({
      message: "Item submitted successfully",
      item
    });
  })
);

// ===============================
// DELETE ITEM
// ===============================

app.delete(
  "/api/items/:id",
  auth,
  handleAsync(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return fail(res, 400, "Invalid item ID");
    }

    const item = await Item.findById(req.params.id);

    if (!item) {
      return fail(res, 404, "Item not found");
    }

    if (
      req.user.role !== "admin" &&
      String(item.reportedBy) !== String(req.user._id)
    ) {
      return fail(
        res,
        403,
        "Not allowed to delete this item"
      );
    }

    await Claim.deleteMany({ itemId: item._id });
    await item.deleteOne();

    if (item.image?.startsWith("/uploads/")) {
      fs.unlink(
        path.join(uploadDir, path.basename(item.image)),
        () => {}
      );
    }

    res.json({ message: "Item deleted" });
  })
);

// ===============================
// SUBMIT CLAIM
// ===============================

app.post("/api/claims", auth, handleAsync(async (req, res) => {
  const itemId = req.body.itemId;
  const reason = clean(req.body.reason, 1000);

  if (!mongoose.isValidObjectId(itemId) || !reason) {
    return fail(
      res,
      400,
      "Valid itemId and reason required"
    );
  }

  const item = await Item.findById(itemId);

  if (!item) {
    return fail(res, 404, "Item not found");
  }

  if (item.type !== "Found") {
    return fail(
      res,
      400,
      "Only found items can be claimed"
    );
  }

  if (item.status === "Resolved") {
    return fail(res, 409, "Item already resolved");
  }

  if (
    item.reportedBy &&
    String(item.reportedBy) === String(req.user._id)
  ) {
    return fail(
      res,
      400,
      "You cannot claim an item you reported"
    );
  }

  if (await Claim.exists({
    itemId,
    claimedBy: req.user._id
  })) {
    return fail(
      res,
      409,
      "You already submitted a claim"
    );
  }

  const claim = await Claim.create({
    itemId,
    claimedBy: req.user._id,
    reason
  });

  res.status(201).json({
    message: "Claim submitted successfully",
    claim
  });
}));

// ===============================
// MY CLAIMS
// ===============================

app.get(
  "/api/my-claims",
  auth,
  handleAsync(async (req, res) => {
    const claims = await Claim.find({
      claimedBy: req.user._id
    })
      .populate("itemId", "name type location image")
      .sort({ createdAt: -1 });

    res.json(claims);
  })
);

// ===============================
// ADMIN - ALL CLAIMS
// ===============================

app.get("/api/admin/claims",
  auth,
  adminOnly,
  handleAsync(async (req, res) => {
    const claims = await Claim.find()
      .populate("itemId", "name type location status")
      .populate("claimedBy", "name email")
      .sort({ createdAt: -1 });

    res.json(claims);
  })
);

// ===============================
// ADMIN - APPROVE / REJECT
// ===============================

app.patch(
  "/api/admin/claims/:id",
  auth,
  adminOnly,
  handleAsync(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return fail(res, 400, "Invalid claim ID");
    }

    const status = req.body.status;

    if (!["Approved", "Rejected"].includes(status)) {
      return fail(
        res,
        400,
        "Status must be Approved or Rejected"
      );
    }

    const claim = await Claim.findById(req.params.id);

    if (!claim) {
      return fail(res, 404, "Claim not found");
    }

    if (claim.status !== "Pending") {
      return fail(res, 409, "Claim already reviewed");
    }

    const item = await Item.findById(claim.itemId);

    if (!item) {
      return fail(res, 404, "Item no longer exists");
    }

    if (
      status === "Approved" &&
      item.status === "Resolved"
    ) {
      return fail(res, 409, "Item already resolved");
    }

    claim.status = status;
    claim.reviewedBy = req.user._id;
    await claim.save();

    if (status === "Approved") {
      item.status = "Resolved";
      await item.save();

      await Claim.updateMany(
        {
          itemId: item._id,
          _id: { $ne: claim._id },
          status: "Pending"
        },
        {
          $set: {
            status: "Rejected",
            reviewedBy: req.user._id
          }
        }
      );
    }

    res.json({
      message: "Claim " + status.toLowerCase(),
      claim
    });
  })
);

// ===============================
// ADMIN DASHBOARD STATISTICS
// ===============================

app.get(
  "/api/admin/stats",
  auth,
  adminOnly,
  handleAsync(async (req, res) => {
    const [
      users,
      items,
      lost,
      found,
      pending,
      approved,
      rejected
    ] = await Promise.all([
      User.countDocuments(),
      Item.countDocuments(),
      Item.countDocuments({ type: "Lost" }),
      Item.countDocuments({ type: "Found" }),
      Claim.countDocuments({ status: "Pending" }),
      Claim.countDocuments({ status: "Approved" }),
      Claim.countDocuments({ status: "Rejected" })
    ]);

    res.json({
      users,
      items,
      lost,
      found,
      pending,
      approved,
      rejected
    });
  })
);

// ===============================
// ADMIN - STUDENT LIST
// ===============================

app.get(
  "/api/admin/users",
  auth,
  adminOnly,
  handleAsync(async (req, res) => {
    const users = await User.find(
      {},
      "name email role createdAt"
    ).sort({ createdAt: -1 });

    res.json(users);
  })
);

// ===============================
// ERROR HANDLING
// ===============================

app.use((err, req, res, next) => {
  deleteUploadedFile(req);

  if (err instanceof multer.MulterError) {
    return fail(res, 400, err.message);
  }

  if (err?.code === 11000) {
    return fail(res, 409, "Record already exists");
  }

  if (
    err instanceof mongoose.Error.ValidationError ||
    err instanceof mongoose.Error.CastError
  ) {
    return fail(res, 400, "Invalid submitted data");
  }

  console.error(err);

  return fail(res, 500, "Server error");
});

// ===============================
// MONGODB CONNECTION + SERVER
// ===============================

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully");

    app.listen(PORT, () => {
      console.log(
        `Server running at http://localhost:${PORT}`
      );
    });
  })
  .catch(err => {
    console.error(
      "MongoDB connection failed:",
      err.message
    );
    process.exit(1);
  });
