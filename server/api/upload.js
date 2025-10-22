import { v2 as cloudinary } from "cloudinary";
import formidable from "formidable";
import fs from "fs";
import { connectDB } from "./db.js";
import mongoose from "mongoose";

export const config = { api: { bodyParser: false } }; // needed for file upload

// Mongo Schema
const Post = mongoose.models.Post || mongoose.model("Post", {
  text: String,
  imageUrl: String,
  createdAt: { type: Date, default: Date.now },
});

// Upload handler
export default async function handler(req, res) {
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed" });

  await connectDB();

  // Configure Cloudinary
  cloudinary.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.CLOUD_KEY,
    api_secret: process.env.CLOUD_SECRET,
  });

  // Parse form data
  const form = formidable({});
  form.parse(req, async (err, fields, files) => {
    if (err) return res.status(400).json({ error: "Form parsing failed" });

    const text = fields.text?.[0];
    const file = files.file?.[0];

    if (!file) return res.status(400).json({ error: "No file uploaded" });

    const upload = await cloudinary.uploader.upload(file.filepath);
    const post = await Post.create({ text, imageUrl: upload.secure_url });

    fs.unlinkSync(file.filepath); // cleanup
    return res.status(200).json({ message: "Upload successful", post });
  });
}
