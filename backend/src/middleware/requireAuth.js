import jwt from "jsonwebtoken";

export default function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
     return res.status(401).json({ error: "Login required" });
  }

     const token = authHeader.split(" ")[1];      

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    console.log("JWT PAYLOAD:", payload);

    req.userId = payload.userId;  
    next();   
  } catch (error) {
     return res.status(401).json({ error: "Invalid or expired token" });
  }
}