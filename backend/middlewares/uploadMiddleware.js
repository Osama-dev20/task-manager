const fs = require("fs");
const path = require("path");
const multer = require("multer");

const uploadDir = path.join(__dirname, "..", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const extensions = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extensions[file.mimetype]}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (extensions[file.mimetype]) return cb(null, true);
  const error = new Error("Only jpg, png and webp images are allowed");
  error.status = 400;
  cb(error);
};

module.exports = multer({ storage, fileFilter, limits: { fileSize: 2 * 1024 * 1024 } });
