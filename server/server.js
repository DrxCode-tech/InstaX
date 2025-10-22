import express from "express";
import fileUpload from "express-fileupload";
import cors from "cors";
import { v2 as cloudinary } from "cloudinary";
import mongoose from "mongoose";

const app = express();
app.use(cors());
app.use(express.json());
app.use(fileUpload({
  useTempFiles: true,
  tempFileDir: "/tmp/",
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB max
}));

// Cloudinary config
cloudinary.config({
  cloud_name: "dykvuhosr",
  api_key: "955319194136152",
  api_secret: "HB4P6JD321xq_pyGYtr99Eq87po"
});

// MongoDB Atlas
mongoose.connect("mongodb+srv://marydanielima_db_user:g9iOjo1336mDvq4R@cluster0.ilgwu8t.mongodb.net/cloudinaryApp?retryWrites=true&w=majority&appName=Cluster0", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log("✅ MongoDB Atlas connected"))
.catch(err => console.error(err));


const uploadSchema = new mongoose.Schema({
  url: String,
  filename: String,
  likes: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

const Upload = mongoose.model("Upload", uploadSchema);

// Upload route
app.post("/api/upload", async (req, res) => {
  try {
    if (!req.files || !req.files.image) return res.status(400).json({ msg: "No file uploaded" });
    const file = req.files.image;

    const result = await cloudinary.uploader.upload(file.tempFilePath, { folder: "uploads" });
    const newUpload = new Upload({ url: result.secure_url, filename: file.name });
    await newUpload.save();

    res.json({ success: true, image: newUpload });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Upload failed" });
  }
});

// Fetch all images
app.get("/api/uploads", async (req, res) => {
  const uploads = await Upload.find().sort({ createdAt: -1 });
  res.json(uploads);
});

// Like
app.post("/api/like/:id", async (req, res) => {
  const img = await Upload.findById(req.params.id);
  if (!img) return res.status(404).json({ msg: "Not found" });
  img.likes += 1;
  await img.save();
  res.json(img);
});

// Delete
app.delete("/api/delete/:id", async (req, res) => {
  const img = await Upload.findByIdAndDelete(req.params.id);
  if (!img) return res.status(404).json({ msg: "Not found" });
  const publicId = img.url.split("/uploads/")[1].split(".")[0];
  await cloudinary.uploader.destroy(`uploads/${publicId}`);
  res.json({ success: true });
});

app.listen(5000, () => console.log("✅ Server running on http://localhost:5000"));