// Keeps a test server running for manual checks. Login: admin / test-password. Stop it with Ctrl+C.
import { addUser, startServer } from './server.mjs';

const server = await startServer();
await addUser(server, 'anna');
console.log(server.url);
process.on('SIGINT', () => { server.stop(); process.exit(); });
setInterval(() => {}, 1 << 30);
