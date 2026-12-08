import assert from "node:assert/strict";
import { test } from "node:test";
import { applyUpdate, checkForUpdate, hasUpdateWaiting } from "./offline.ts";

/** A stand-in for a ServiceWorker: a state, and statechange listeners. */
class FakeWorker extends EventTarget {
  state: ServiceWorkerState;
  posted: unknown[] = [];
  constructor(state: ServiceWorkerState) {
    super();
    this.state = state;
  }
  become(state: ServiceWorkerState) {
    this.state = state;
    this.dispatchEvent(new Event("statechange"));
  }
  postMessage(message: unknown) {
    this.posted.push(message);
  }
}

/**
 * A registration whose update() finds `found` (or nothing, or throws). A version
 * is running, unless `active` is null, as on a first visit.
 */
function registration(
  found: FakeWorker | null | Error,
  waiting: FakeWorker | null = null,
  active: FakeWorker | null = new FakeWorker("activated"),
) {
  const reg = {
    active,
    installing: null as FakeWorker | null,
    waiting,
    updates: 0,
    async update() {
      reg.updates += 1;
      if (found instanceof Error) throw found;
      reg.installing = found;
    },
  };
  return reg as typeof reg & ServiceWorkerRegistration;
}

const online = () => true;
const offline = () => false;

test("a build already waiting is ready without asking the server", async () => {
  const reg = registration(null, new FakeWorker("installed"));
  assert.equal(await checkForUpdate(reg, { online }), "ready");
  assert.equal(reg.updates, 0);
});

test("the daily look asks past a build already waiting, and finds a newer one", async () => {
  const worker = new FakeWorker("installing");
  const reg = registration(worker, new FakeWorker("installed"));
  const result = checkForUpdate(reg, { online, pastWaiting: true });
  setTimeout(() => worker.become("installed"), 5);
  assert.equal(await result, "ready");
  assert.equal(reg.updates, 1);
});

test("the daily look keeps a waiting build ready when nothing newer is found, or nothing can be asked", async () => {
  const waiting = () => new FakeWorker("installed");
  assert.equal(await checkForUpdate(registration(null, waiting()), { online, pastWaiting: true }), "ready");
  assert.equal(
    await checkForUpdate(registration(new Error("network"), waiting()), { online, pastWaiting: true }),
    "ready",
  );
  const unasked = registration(null, waiting());
  assert.equal(await checkForUpdate(unasked, { online: offline, pastWaiting: true }), "ready");
  assert.equal(unasked.updates, 0);
});

test("no new sw.js on the server means this is the newest version", async () => {
  const reg = registration(null);
  assert.equal(await checkForUpdate(reg, { online }), "current");
  assert.equal(reg.updates, 1);
});

test("a new build is ready once it has finished installing", async () => {
  const worker = new FakeWorker("installing");
  const reg = registration(worker);
  const result = checkForUpdate(reg, { online });
  setTimeout(() => worker.become("installed"), 5);
  assert.equal(await result, "ready");
});

test("a new build that fails to install is reported, not hung on", async () => {
  const worker = new FakeWorker("installing");
  const reg = registration(worker);
  const result = checkForUpdate(reg, { online });
  setTimeout(() => worker.become("redundant"), 5);
  assert.equal(await result, "failed");
});

test("an install that never finishes times out", async () => {
  const reg = registration(new FakeWorker("installing"));
  assert.equal(await checkForUpdate(reg, { online, timeout: 20 }), "failed");
});

test("with no connection the check says so at once, without asking the server", async () => {
  const reg = registration(null);
  assert.equal(await checkForUpdate(reg, { online: offline }), "offline");
  assert.equal(reg.updates, 0);
});

test("a check the server does not answer says offline if the connection dropped, else failed", async () => {
  let up = true;
  const dropping = registration(new Error("network"));
  dropping.update = async () => {
    up = false;
    throw new Error("network");
  };
  assert.equal(await checkForUpdate(dropping, { online: () => up }), "offline");
  assert.equal(await checkForUpdate(registration(new Error("network")), { online }), "failed");
  assert.equal(await checkForUpdate(null, { online }), "failed");
});

test("a worker waiting behind the running one is a new version", () => {
  const running = new FakeWorker("activated");
  const waiting = new FakeWorker("installed");
  assert.equal(hasUpdateWaiting({ active: running, waiting } as unknown as ServiceWorkerRegistration), true);
  assert.equal(hasUpdateWaiting({ active: running, waiting: null } as unknown as ServiceWorkerRegistration), false);
  assert.equal(hasUpdateWaiting(null), false);
});

test("on a first visit, the first worker passing through waiting is not a new version", async () => {
  const first = new FakeWorker("installed");
  assert.equal(hasUpdateWaiting({ active: null, waiting: first } as unknown as ServiceWorkerRegistration), false);
  const reg = registration(null, first, null);
  assert.equal(await checkForUpdate(reg, { online }), "current");
  assert.equal(await checkForUpdate(reg, { online: offline }), "offline");
});

test("a check made while the book is first being saved finds the newest version", async () => {
  const first = new FakeWorker("installing");
  const reg = registration(first, null, null);
  const result = checkForUpdate(reg, { online });
  setTimeout(() => first.become("installed"), 5);
  assert.equal(await result, "current");
});

test("applying an update tells only the waiting worker, and reloads once", async () => {
  const container = new EventTarget();
  let reloads = 0;
  const reload = () => {
    reloads += 1;
  };

  assert.equal(applyUpdate(registration(null), { reload, container, fallback: 10 }), false);
  assert.equal(reloads, 0);

  const waiting = new FakeWorker("installed");
  assert.equal(applyUpdate(registration(null, waiting), { reload, container, fallback: 10 }), true);
  assert.deepEqual(waiting.posted, [{ type: "SKIP_WAITING" }]);
  container.dispatchEvent(new Event("controllerchange"));
  await new Promise((r) => setTimeout(r, 30)); // and the fallback timer passes
  assert.equal(reloads, 1);
});

test("if the new worker never announces itself, the page reloads anyway", async () => {
  let reloads = 0;
  const waiting = new FakeWorker("installed");
  applyUpdate(registration(null, waiting), {
    reload: () => (reloads += 1),
    container: new EventTarget(),
    fallback: 10,
  });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(reloads, 1);
});
