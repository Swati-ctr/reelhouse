import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  vus: 10,
  duration: "1m",

  thresholds: {
    http_req_duration: ["p(95)<2000"],
    http_req_failed: ["rate<0.01"],
  },
};

export default function () {
  // 1. Movie search
  const movieResponse = http.get(
    "https://reelhouse-backend.onrender.com/search?q=interstellar&type=movie",
  );

  check(movieResponse, {
    "movie search returns 200": (r) => r.status === 200,
    "movie results returned": (r) => {
      try {
        return Array.isArray(r.json("results"));
      } catch (error) {
        return false;
      }
    },
  });

  sleep(1);

  // 2. Album search
  const albumResponse = http.get(
    "https://reelhouse-backend.onrender.com/titles/search/albums?q=interstellar",
  );

  check(albumResponse, {
    "album search returns 200": (r) => r.status === 200,
    "album results returned": (r) => {
      try {
        return Array.isArray(r.json());
      } catch (error) {
        return false;
      }
    },
  });

  sleep(1);

  // 3. Movie details
  const detailsResponse = http.get(
    "https://reelhouse-backend.onrender.com/titles/35",
  );

  check(detailsResponse, {
    "movie details returns 200": (r) => r.status === 200,
    "correct movie returned": (r) => {
      try {
        return r.json("name") === "Interstellar";
      } catch (error) {
        return false;
      }
    },
    "movie reviews returned": (r) => {
      try {
        return Array.isArray(r.json("reviews"));
      } catch (error) {
        return false;
      }
    },
  });

  sleep(1);
}
