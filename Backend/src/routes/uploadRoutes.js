// const path = require("path");
// const crypto = require("crypto");
// const multer = require("multer");
// const router = require("express").Router();
// const HttpError = require("../utils/HttpError");
// const { protectStaff } = require("../middleware/authMiddleware");

// const UPLOAD_DIR = path.join(__dirname, "..", "..", "uploads");
// const MAX_FILES = 10;

// // Extension comes from the MIME type, never from the client's file name.
// const TYPES = {
//   "image/jpeg": ".jpg",
//   "image/png": ".png",
//   "image/webp": ".webp",
//   "image/gif": ".gif",
// };

// const upload = multer({
//   storage: multer.diskStorage({
//     destination: UPLOAD_DIR,
//     filename: (req, file, cb) =>
//       cb(
//         null,
//         `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${TYPES[file.mimetype]}`,
//       ),
//   }),
//   limits: { fileSize: 5 * 1024 * 1024, files: MAX_FILES },
//   fileFilter: (req, file, cb) =>
//     TYPES[file.mimetype]
//       ? cb(null, true)
//       : cb(
//           new HttpError(
//             400,
//             `${file.originalname}: only JPG, PNG, WEBP or GIF images are allowed`,
//           ),
//         ),
// });

// // POST /api/uploads  (multipart, field "files") → { files: [{ url, name, size }] }
// router.post("/", protectStaff, (req, res, next) => {
//   upload.array("files", MAX_FILES)(req, res, (err) => {
//     if (err instanceof multer.MulterError) {
//       const message =
//         err.code === "LIMIT_FILE_SIZE"
//           ? "Each image must be 5 MB or smaller"
//           : err.code === "LIMIT_FILE_COUNT" ||
//               err.code === "LIMIT_UNEXPECTED_FILE"
//             ? `Upload up to ${MAX_FILES} images at a time (field "files")`
//             : err.message;
//       return next(new HttpError(400, message));
//     }
//     if (err) return next(err);
//     if (!req.files?.length)
//       return next(new HttpError(400, "No images received"));

//     res.status(201).json({
//       files: req.files.map((f) => ({
//         url: `/uploads/${f.filename}`,
//         name: f.originalname,
//         size: f.size,
//       })),
//     });
//   });
// });

// module.exports = { router, UPLOAD_DIR };

// const path = require("path");
const crypto = require("crypto");
const { Readable } = require("stream");
const multer = require("multer");

const router = require("express").Router();

const cloudinary = require("../config/cloudinary");
const HttpError = require("../utils/HttpError");
const { protectStaff } = require("../middleware/authMiddleware");

const MAX_FILES = 10;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES,
  },

  fileFilter: (req, file, cb) => {
    if (TYPES[file.mimetype]) {
      return cb(null, true);
    }

    return cb(
      new HttpError(
        400,
        `${file.originalname}: only JPG, PNG, WEBP or GIF images are allowed`,
      ),
    );
  },
});

const uploadToCloudinary = (file) => {
  return new Promise((resolve, reject) => {
    // const extension = TYPES[file.mimetype];

    const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "brunea",
        public_id: filename,
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp", "gif"],
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result);
      },
    );

    Readable.from(file.buffer).pipe(stream);
  });
};

const removeUploadedImages = async (publicIds) => {
  await Promise.allSettled(
    publicIds.map((publicId) =>
      cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
      }),
    ),
  );
};

// POST /api/uploads
// multipart/form-data field: files
router.post("/", protectStaff, (req, res, next) => {
  upload.array("files", MAX_FILES)(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "Each image must be 5 MB or smaller"
          : err.code === "LIMIT_FILE_COUNT" ||
              err.code === "LIMIT_UNEXPECTED_FILE"
            ? `Upload up to ${MAX_FILES} images at a time (field "files")`
            : err.message;

      return next(new HttpError(400, message));
    }

    if (err) {
      return next(err);
    }

    if (!req.files?.length) {
      return next(new HttpError(400, "No images received"));
    }

    const uploadedImages = [];

    try {
      for (const file of req.files) {
        const result = await uploadToCloudinary(file);

        uploadedImages.push({
          url: result.secure_url,
          name: file.originalname,
          size: file.size,
          public_id: result.public_id,
        });
      }

      return res.status(201).json({
        files: uploadedImages,
      });
    } catch (error) {
      await removeUploadedImages(uploadedImages.map((file) => file.public_id));

      return next(error);
    }
  });
});

module.exports = { router };
