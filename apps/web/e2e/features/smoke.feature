Feature: API behind the web proxy
  The web app forwards /api to the Hono service.

  Scenario: Docs and health are reachable through the proxy
    When I request "/api/docs"
    Then the response status is 200
    When I request "/api/health"
    Then the response reports status "ok"
