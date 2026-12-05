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
  const taste = http.get(
    "http://localhost:3000/search?q=interstellar&type=movie",
  );

  check(taste, {
    "taste search returns 200": (r) => r.status === 200,
  });

  const movies = http.get("http://localhost:3000/titles/search?q=interstellar");

  check(movies, {
    "movie search returns 200": (r) => r.status === 200,
  });

  const albums = http.get(
    "http://localhost:3000/titles/search/albums?q=interstellar",
  );

  check(albums, {
    "album search returns 200": (r) => r.status === 200,
  });

  sleep(1);
}
