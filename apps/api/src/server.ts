import { buildApp } from "./app.js";
import { config } from "./config.js";

const start = async () => {
  const { httpServer } = await buildApp();
  httpServer.listen(config.port, () => {
    console.log(`API server listening on http://localhost:${config.port}`);
  });
};

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
