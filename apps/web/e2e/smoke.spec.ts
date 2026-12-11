import { expect, test } from '@playwright/test'

test('GIVEN the Next rewrite, WHEN requesting the API routes, THEN docs and health are reachable', async ({
  request,
}) => {
  const docs = await request.get('/api/docs')
  const health = await request.get('/api/health')

  expect(docs.status()).toBe(200)
  expect(await health.json()).toMatchObject({ status: 'ok' })
})
