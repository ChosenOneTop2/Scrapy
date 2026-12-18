import fs from "node:fs/promises";
import path from "node:path";

function createFileStore(file) {
  let chain = Promise.resolve();

  async function load() {
    try {
      const raw = await fs.readFile(file, "utf8");
      const data = JSON.parse(raw);
      return data && typeof data === "object" ? data : {};
    } catch (error) {
      if (error && error.code === "ENOENT") {
        return {};
      }
      throw error;
    }
  }

  async function persist(data) {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = file + "." + process.pid + ".tmp";
    await fs.writeFile(tmp, JSON.stringify(data), "utf8");
    try {
      await fs.rename(tmp, file);
    } catch (error) {
      await fs.writeFile(file, JSON.stringify(data), "utf8");
      await fs.rm(tmp, { force: true });
    }
  }

  function locked(task) {
    const run = chain.then(task, task);
    chain = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  return {
    async get(key) {
      return locked(async () => {
        const data = await load();
        return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
      });
    },
    async set(key, value) {
      return locked(async () => {
        const data = await load();
        data[key] = value;
        await persist(data);
      });
    },
    async delete(key) {
      return locked(async () => {
        const data = await load();
        delete data[key];
        await persist(data);
      });
    },
    async list(prefix) {
      return locked(async () => {
        const data = await load();
        return Object.keys(data)
          .filter((key) => key.startsWith(prefix))
          .map((key) => data[key]);
      });
    }
  };
}

function createBlobStore() {
  let clientPromise = null;

  function client() {
    if (!clientPromise) {
      clientPromise = import("@netlify/blobs").then(({ getStore }) =>
        getStore({ name: "scrapy", consistency: "strong" })
      );
    }
    return clientPromise;
  }

  return {
    async get(key) {
      const store = await client();
      const value = await store.get(key, { type: "json" });
      return value === undefined ? null : value;
    },
    async set(key, value) {
      const store = await client();
      await store.setJSON(key, value);
    },
    async delete(key) {
      const store = await client();
      await store.delete(key);
    },
    async list(prefix) {
      const store = await client();
      const items = [];
      for await (const page of store.list({ prefix, paginate: true })) {
        for (const blob of page.blobs || []) {
          const value = await store.get(blob.key, { type: "json" });
          if (value !== null && value !== undefined) {
            items.push(value);
          }
        }
      }
      return items;
    }
  };
}

export function getStore() {
  const file = process.env.SCRAPY_DATA_FILE;
  return file ? createFileStore(file) : createBlobStore();
}
