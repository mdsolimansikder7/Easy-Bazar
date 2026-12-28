import { getApp } from "./app.js";

const PORT = process.env.PORT || 5000;

getApp()
  .then((app) => {
    app.listen(PORT, () => {
      console.log(`[Server] Easy Bazar Backend running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("[Startup Error]", err);
    process.exit(1);
  });
