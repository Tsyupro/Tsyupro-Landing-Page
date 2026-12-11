"use strict";

const express = require("express");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const ROOT_DIR = __dirname;

app.disable("x-powered-by");

app.use(
  express.static(ROOT_DIR, {
    extensions: ["html"],
    index: "index.html",
  })
);

app.get("/", (_req, res) => {
  res.sendFile(path.join(ROOT_DIR, "index.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`Static landing server running at http://${HOST}:${PORT}`);
});
