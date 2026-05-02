import express from "express";
import { MongoClient } from "mongodb";
imp
const app = express();
const client = new MongoClient("mongodb://localhost:27017");
let db;

function shortIt() {
  return crypto.randomBytes(4).toString("hex");
}

// connect DB
async function start() {
  await client.connect();
  db = client.db("urlShortener");

  app.listen(3000, () => console.log("Server running"));
}

start();

// POST: create short URL
app.post("/shortUrl", async (req, res) => {
  const { url } = req.body;

  let existing = await db.collection("shorty").findOne({ longUrl: url });

  if (existing) {
    return res.json({ shortUrl: existing.shortUrl });
  }

  const shortId = shortIt();

  await db.collection("shorty").insertOne({
    longUrl: url,
    shortUrl: shortId,
    accessCount: 0,
  });

  res.json({ shortUrl: shortId });
});

// GET: redirect
app.get("/:shortId", async (req, res) => {
  const { shortId } = req.params;

  const doc = await db.collection("shorty").findOne({ shortUrl: shortId });

  if (!doc) {
    return res.status(404).json({ error: "Not found" });
  }

  await db.collection("shorty").updateOne(
    { shortUrl: shortId },
    { $inc: { accessCount: 1 } }
  );

  res.redirect(doc.longUrl);
});

// PATCH: update URL or count
app.patch("/:shortId", async (req, res) => {
  const { shortId } = req.params;
  const { longUrl, accessCount } = req.body;

  const update = {};
  if (longUrl) update.longUrl = longUrl;
  if (accessCount !== undefined) update.accessCount = accessCount;

  await db.collection("shorty").updateOne(
    { shortUrl: shortId },
    { $set: update }
  );

  res.json({ status: "updated" });
});