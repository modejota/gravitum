import { getRequestListener } from '@hono/node-server'

import { createApp } from '#/app.ts'

export default getRequestListener(createApp().fetch)
