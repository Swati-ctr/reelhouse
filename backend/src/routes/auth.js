import express from "express";
import bcrypt from "bcrypt";
import pool from "../db.js";
import jwt from "jsonwebtoken";

const router = express.Router();

const dummyPasswordHash = bcrypt.hashSync("dummy-password-never-used", 10);

router.post("/register", async (req, res) => {
  try {
    const { email, username, password } = req.body;

    if (
      typeof email !== "string" ||
      email.trim() === "" ||
      typeof username !== "string" ||
      username.trim() === "" ||
      typeof password !== "string" ||
      password.trim() === ""
    ) {
      return res.status(400).json({ error: "All fields are required" });
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ error: "Password must be at least 8 characters" });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim();

    const hashedpassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (email, username, password_hash)
            VALUES ($1, $2, $3)
             RETURNING id, email, username`,
      [cleanEmail, cleanUsername, hashedpassword],
    );

    const user = result.rows[0];

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    res.status(201).json({
      token,
      username: user.username,
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        error: "Unable to create account with these details",
      });
    }
    console.log(error);

    return res.status(500).json({
      error: "Internal server error",
    });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        error: "Email and password are required",
      });
    }

    const result = await pool.query("SELECT * FROM users WHERE email = $1", [
      email.trim().toLowerCase(),
    ]);

    const user = result.rows[0];

    const passwordHash = user ? user.password_hash : dummyPasswordHash;

    const passwordMatched = await bcrypt.compare(password, passwordHash);

    if (!user || !passwordMatched) {
      return res.status(401).json({
        error: "Invalid Credentials",
      });
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    res.status(200).json({ token, username: user.username });
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
