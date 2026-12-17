import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({
    server: { middlewareMode: true, watch: null, ws: false },
    appType: 'custom',
});
after(() => server.close());

const { login, register } = await server.ssrLoadModule('/src/api/authApi.ts');
const { useUserStore } = await server.ssrLoadModule('/src/store/userStore.ts');
const username = 'chess_player';
const password = 'test-password';
const key = 'test-invite';
const user = { id: 'test-user', login: username };
const auth = { user };

function json(data, status = 200) {
    return Response.json(data, { status });
}

test('only authentication can set the current role, and stale user updates cannot restore admin', t => {
    const store = useUserStore.getState();
    t.after(store.logout);
    const admin = { id: 'admin-account', name: 'Admin', role: 'admin' };
    const player = { id: 'player-account', name: 'Player', role: 'user' };

    store.setAuth(admin);
    store.logout();
    store.setUser(admin);
    assert.equal(useUserStore.getState().user, null);

    store.setAuth(player);
    store.setUser(admin);
    assert.deepEqual(useUserStore.getState().user, player);

    store.setUser({ ...player, name: 'Updated player', role: 'admin' });
    assert.deepEqual(useUserStore.getState().user, { ...player, name: 'Updated player' });
});

test('registration returns the new session immediately and sign-in uses the login', async t => {
    const fetch = t.mock.method(globalThis, 'fetch', async url =>
        url.endsWith('/register') ? json(auth, 201) : json({ message: 'Login success', ...auth }));

    assert.deepEqual(await register(username, password, key), auth);
    assert.deepEqual(await login(username, password), { message: 'Login success', ...auth });

    const [signUp, signIn] = fetch.mock.calls.map(call => call.arguments);
    assert.deepEqual([new URL(signUp[0]).pathname, new URL(signIn[0]).pathname], ['/auth/register', '/auth/login']);
    assert.equal(signUp[1].method, 'POST');
    assert.equal(signIn[1].method, 'POST');
    for (const [, options] of [signUp, signIn]) {
        assert.equal(options.credentials, 'include');
        assert.equal(options.headers.get('X-ChessHub-Request'), '1');
        assert.equal(options.headers.get('Authorization'), null);
    }
    assert.deepEqual(JSON.parse(signUp[1].body), { login: username, password, key });
    assert.deepEqual(JSON.parse(signIn[1].body), { login: username, password });
});

test('login reports backend errors instead of authenticating', async t => {
    t.mock.method(globalThis, 'fetch', async () => json({ message: 'Invalid credentials' }, 401));

    await assert.rejects(login(username, 'wrong-password'), { message: 'Invalid credentials' });
});
