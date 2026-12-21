const multer = require("multer");

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];

const upload = multer({
  storage: multer.memoryStorage(), // keep the photo in memory, not in a folder
  limits: { fileSize: 1024 * 1024 }, // 1 MB, in bytes
  fileFilter: (req, file, done) => done(null, ALLOWED_TYPES.includes(file.mimetype)),
});

// Reads the file labelled "avatar" and puts it in req.file
function uploadImage(req, res, next) {
  upload.single("avatar")(req, res, (err) => {
    if (err) {
      const tooBig = err.code === "LIMIT_FILE_SIZE";
      return res.status(400).json({
        message: tooBig ? "Image must be smaller than 1 MB" : "Could not read the image",
      });
    }

    next();
  });
}

module.exports = { uploadImage };