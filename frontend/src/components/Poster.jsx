import { useState } from "react";

export default function Poster({ src, alt }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) return <div className="no-poster">No cover</div>;
  return <img src={src} alt={alt} onError={() => setBroken(true)} />;
}