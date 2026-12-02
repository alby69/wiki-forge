import test from 'node:test';
import assert from 'node:assert/strict';
import * as http from 'node:http';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { AgentServer } from '@backend/server/agentServer';

async function withServer(
  t: test.TestContext,
  run: (base: string, tmpDir: string) => Promise<void>,
): Promise<void> {
  const tmpDir = await fs.mkdtemp(path.join(process.cwd(), 'tests', 'tmp-collab-'));
  const serverInstance = new AgentServer(tmpDir);
  const server = http.createServer(async (req, res) => {
    if (!(await serverInstance.handleRequest(req, res))) {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const base = `http://localhost:${(server.address() as { port: number }).port}`;
  t.after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await fs.rm(tmpDir, { recursive: true, force: true });
  });
  await run(base, tmpDir);
}

async function post(base: string, endpoint: string, body: unknown): Promise<Response> {
  return fetch(`${base}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('review notifications persist, expose unread state and can be acknowledged', async (t) => {
  await withServer(t, async (base, tmpDir) => {
    const added = await (await post(base, '/api/reviews/add', {
      title: 'Agente propone una nota',
      sourceFile: 'wiki/note.md',
    })).json() as { review: { id: string } };

    const assigned = await (await post(base, '/api/reviews/action', {
      id: added.review.id,
      action: 'assign',
      assignee: 'human:alice',
    })).json() as { success: boolean; review: { assignedTo: string } };
    assert.equal(assigned.success, true);
    assert.equal(assigned.review.assignedTo, 'human:alice');

    const notificationFile = path.join(tmpDir, '.wiki-forge', 'review-notifications.jsonl');
    const lines = (await fs.readFile(notificationFile, 'utf-8'))
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as { id: string; type: string; reviewId: string });
    assert.equal(lines.length, 1);
    assert.equal(lines[0].type, 'review.assigned');
    assert.equal(lines[0].reviewId, added.review.id);
    assert.match(lines[0].id, /^ntf-/);

    const listed = await (await fetch(`${base}/api/reviews/notifications`)).json() as {
      success: boolean;
      unread: number;
      notifications: Array<{ id: string; read: boolean; assignedTo: string }>;
    };
    assert.equal(listed.success, true);
    assert.equal(listed.unread, 1);
    assert.equal(listed.notifications.length, 1);
    assert.equal(listed.notifications[0].read, false);
    assert.equal(listed.notifications[0].assignedTo, 'human:alice');

    const acked = await (await post(base, '/api/reviews/notifications/ack', {
      ids: [listed.notifications[0].id, 'unknown-id'],
    })).json() as { acknowledged: number };
    assert.equal(acked.acknowledged, 1);

    const afterAck = await (await fetch(`${base}/api/reviews/notifications`)).json() as {
      unread: number;
      notifications: Array<{ read: boolean }>;
    };
    assert.equal(afterAck.unread, 0);
    assert.equal(afterAck.notifications[0].read, true);

    // Read state survives a fresh file read (the ack file is the source of
    // truth) and a duplicate ack is a no-op.
    const again = await (await post(base, '/api/reviews/notifications/ack', {
      ids: [listed.notifications[0].id],
    })).json() as { acknowledged: number };
    assert.equal(again.acknowledged, 0);
  });
});

test('collaboration routes expose presence, activity and cooperative locks', async (t) => {
  await withServer(t, async (base) => {
    const touched = await (await post(base, '/api/collab/presence', {
      clientId: 'client-a',
      notePath: 'wiki/note.md',
    })).json() as { success: boolean; presence: { clientId: string; notePath: string } };
    assert.equal(touched.success, true);
    assert.equal(touched.presence.clientId, 'client-a');

    const presence = await (await fetch(`${base}/api/collab/presence`)).json() as {
      success: boolean;
      presence: Array<{ clientId: string; notePath: string }>;
    };
    assert.equal(presence.success, true);
    assert.deepEqual(presence.presence.map((entry) => entry.clientId), ['client-a']);

    const acquired = await (await post(base, '/api/collab/locks', {
      resource: 'wiki/note.md',
    })).json() as { success: boolean; lock: { resource: string; token: string } };
    assert.equal(acquired.success, true);
    assert.equal(acquired.lock.resource, 'wiki/note.md');

    const released = await (await post(base, '/api/collab/locks/release', {
      resource: 'wiki/note.md',
      token: acquired.lock.token,
    })).json() as { success: boolean; released: boolean };
    assert.equal(released.released, true);

    const activity = await (await fetch(`${base}/api/collab/activity?limit=20`)).json() as {
      success: boolean;
      events: Array<{ command: string }>;
    };
    assert.equal(activity.success, true);
    assert.ok(activity.events.some((event) => event.command === 'collab.presence.touch'));
    assert.ok(activity.events.some((event) => event.command === 'collab.lock.acquire'));
  });
});
