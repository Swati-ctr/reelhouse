const API = import.meta.env.VITE_API_URL || "http://localhost:3000";


export async function api(path, options = {}) {

    const token = localStorage.getItem("token");

    const headers = {
        "Content-Type": "application/json",
         ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers
    };

    const res = await fetch(API+path, {
        ...options,
        headers
    });

    const data = await res.json();

    if (!res.ok) {
    throw new Error(data.error || "Something went wrong");
  }

  return data;

}