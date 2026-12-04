# Reelhouse - k6 Load Testing

## Objective

Test the performance and reliability of the deployed Reelhouse movie search API using k6.

## Endpoints Tested

- GET `/search?q=interstellar&type=movie` — Movie search
- GET `/titles/search/albums?q=interstellar` — Album search
- GET `/titles/35` — Movie details and reviews

## Latest Load Test Results

| Metric                |      Result |
| --------------------- | ----------: |
| Virtual Users         |          10 |
| Duration              |    1 minute |
| Total Requests        |         552 |
| Average Response Time |   114.92 ms |
| P95 Response Time     |   261.07 ms |
| Failure Rate          |          0% |
| Checks Passed         | 1288 / 1288 |

## Thresholds

- 95th percentile response time below 2 seconds.
- HTTP request failure rate below 1%.

## Outcome

All three API endpoints passed the load test. All 1,288 checks succeeded with zero HTTP request failures.
