const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const express = require("express");
const {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
} = require("vitest");
const loadRoutes = require("../src").loadRoutes;

async function createRouterFile(filePath, routePath = "/", method = "get", label = "ok") {
  const content = `
    const express = require('express');
    const router = express.Router();
    router.${method}('${routePath}', (req, res) => res.send('${label}'));
    module.exports = router;
  `;

  await fs.writeFile(filePath, content, "utf8");
}

async function createModule(root, moduleRelativePath, routes) {
  const modulePath = path.join(root, moduleRelativePath);
  const routesDir = path.join(modulePath, "routes");
  await fs.mkdir(routesDir, { recursive: true });

  await Promise.all(
    routes.map((routeConfig) =>
      createRouterFile(
        path.join(routesDir, routeConfig.fileName),
        routeConfig.routePath,
        routeConfig.method,
        routeConfig.label
      )
    )
  );
}

describe("loadRoutes", () => {
  let tempDir;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "eml-"));
  });

  afterEach(async () => {
    if (tempDir) {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });

  it("loads routes recursively and reports summary", async () => {
    await createModule(tempDir, "users", [
      { fileName: "index.js", routePath: "/" },
      { fileName: "admin.js", routePath: "/admin" },
    ]);

    await createModule(tempDir, path.join("products", "categories"), [
      { fileName: "index.js", routePath: "/" },
    ]);

    const app = express();
    const result = await loadRoutes(app, tempDir, { silent: true });

    expect(result.summary.addedRoutes).toBe(3);
    expect(result.summary.modulesProcessed).toBe(3);

    const prefixes = result.registeredRoutes.map((item) => item.prefix);
    expect(prefixes.filter((prefix) => prefix === "/users").length).toBe(2);
    expect(prefixes).toContain("/products/categories");
  });

  it("returns empty summary for an accessible but empty directory", async () => {
    const app = express();
    const result = await loadRoutes(app, tempDir, { silent: true });

    expect(result.summary.addedRoutes).toBe(0);
    expect(result.registeredRoutes).toEqual([]);
  });

  it("respects include and exclude filters when collecting modules", async () => {
    await createModule(tempDir, "alpha", [{ fileName: "index.js", routePath: "/" }]);
    await createModule(tempDir, "beta", [{ fileName: "index.js", routePath: "/" }]);
    await createModule(tempDir, "gamma", [{ fileName: "index.js", routePath: "/" }]);

    const app = express();
    const result = await loadRoutes(app, tempDir, {
      include: ["beta", "gamma"],
      exclude: ["gamma"],
      silent: true,
    });

    expect(result.summary.addedRoutes).toBe(1);
    expect(result.registeredRoutes.map((item) => item.prefix)).toEqual(["/beta"]);
  });

  it("applies sorting options to module load order", async () => {
    await createModule(tempDir, "beta", [{ fileName: "index.js", routePath: "/" }]);
    await createModule(tempDir, "alpha", [{ fileName: "index.js", routePath: "/" }]);

    const app = express();
    const result = await loadRoutes(app, tempDir, {
      loadOrder: "alphabetical",
      silent: true,
    });

    expect(result.registeredRoutes.map((item) => item.prefix)).toEqual([
      "/alpha",
      "/beta",
    ]);
  });

  it("registers colliding route files under the same prefix", async () => {
    await createModule(tempDir, "dup", [
      { fileName: "index.js", routePath: "/" },
      { fileName: "extra.js", routePath: "/" },
    ]);

    const app = express();
    const result = await loadRoutes(app, tempDir, { silent: true });

    const dupRoutes = result.registeredRoutes.filter(
      (item) => item.prefix === "/dup"
    );

    expect(dupRoutes.length).toBe(2);
    expect(result.summary.addedRoutes).toBe(2);
  });
});
