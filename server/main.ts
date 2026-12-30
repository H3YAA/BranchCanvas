import { createServer } from 'node:http'
import { Database } from './api.ts'
import { localHandler } from './http.ts'
const port = Number(process.env.PORT ?? 4173)
const db = new Database()
const server = createServer(localHandler(db, port))
server.listen(port, '127.0.0.1', () =>
  console.log('BranchCanvas · offline demo\nOpen http://127.0.0.1:' + port)
)
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => server.close(() => db.close()))
