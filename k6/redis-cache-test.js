import http from "k6/http";
import { check, sleep } from "k6";
import { Trend } from "k6/metrics";

const searchDuration = new Trend("search_duration");

export const options = {
  vus: 1,
  iterations: 21,
};

export default function () {
  const response = http.get(
    "http://localhost:3000/search?q=interstellar&type=movie",
  );

  check(response, {
    "status is 200": (r) => r.status === 200,
  });

  // Exclude the first request (warm-up) from custom measurements.
  if (__ITER > 0) {
    searchDuration.add(response.timings.duration);
  }

  sleep(1);
}
