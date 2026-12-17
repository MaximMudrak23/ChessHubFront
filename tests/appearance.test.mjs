import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const storage = new Map();
const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, String(value)),
        removeItem: key => storage.delete(key),
    },
});

const server = await createServer({
    server: { middlewareMode: true, watch: null, ws: false },
    appType: 'custom',
});
const { socket } = await server.ssrLoadModule('/src/socket/socket.ts');
const { selectPieceDisplayMode, useUserStore } = await server.ssrLoadModule('/src/store/userStore.ts');
const { selectAnnotationClearMode, selectAnnotationStyle } = await server.ssrLoadModule('/src/store/gameplayPreferencesStore.ts');
const { getAppearance } = await server.ssrLoadModule('/src/utils/getAppearance.ts');
const { saveAppearance } = await server.ssrLoadModule('/src/pages/OptionsPage/utils/saveAppearance.ts');
const { saveGameplay } = await server.ssrLoadModule('/src/pages/OptionsPage/utils/saveGameplay.ts');
const { login, me } = await server.ssrLoadModule('/src/api/authApi.ts');
const { default: OptionsPage } = await server.ssrLoadModule('/src/pages/OptionsPage/index.tsx');
const { default: AppearanceOptions } = await server.ssrLoadModule('/src/pages/OptionsPage/components/BoardAndFiguresOption/index.tsx');
const { default: GameplayOption } = await server.ssrLoadModule('/src/pages/OptionsPage/components/GameplayOption/index.tsx');
const { default: ChessPieces } = await server.ssrLoadModule('/src/pages/GamePage/components/ChessBoard/components/ChessPieces/index.tsx');
const { default: PromotionPicker } = await server.ssrLoadModule('/src/pages/GamePage/components/ChessBoard/components/PromotionPicker/index.tsx');
const { default: BoardGrid } = await server.ssrLoadModule('/src/pages/GamePage/components/ChessBoard/components/BoardGrid/index.tsx');

after(async () => {
    socket.disconnect();
    await server.close();
    if (previousStorage) Object.defineProperty(globalThis, 'localStorage', previousStorage);
    else Reflect.deleteProperty(globalThis, 'localStorage');
});

const savedUser = {
    id: 'appearance-user',
    name: 'Player',
    boardTheme: 'water',
    pieceSet: 'set2',
    menuBackground: 'dark-mac',
};
const selection = { boardTheme: 'water', pieceSet: 'set1', menuBackground: 'city' };

function setup(t) {
    t.mock.method(socket, 'connect', () => socket);
    t.mock.method(socket, 'disconnect', () => socket);
    useUserStore.getState().setAuth({ ...savedUser });
    t.after(() => useUserStore.getState().logout());
}

function deferred() {
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    return { promise, resolve };
}

function renderWithCurrentUser(component, props) {
    // Zustand uses its initial snapshot during server rendering.
    const initial = useUserStore.getInitialState();
    const previous = { ...initial };
    Object.assign(initial, useUserStore.getState());
    try {
        return renderToStaticMarkup(createElement(component, props));
    } finally {
        Object.assign(initial, previous);
    }
}

test('Options starts with Board & Figures followed by Gameplay', t => {
    setup(t);
    const markup = renderWithCurrentUser(OptionsPage);
    assert.match(markup, /aria-pressed="true"[^>]*><span>Board &amp; Figures<\/span>[\s\S]*aria-pressed="false"[^>]*><span>Gameplay<\/span>/);
});

test('Gameplay offers both captured piece modes and selects missing pieces by default', t => {
    setup(t);
    const markup = renderWithCurrentUser(GameplayOption);
    const modes = markup.match(/<input[^>]*name="captured-pieces-display"[^>]*>/g);

    assert.match(markup, /Missing Opponent Pieces/);
    assert.match(markup, /Net Piece Difference/);
    assert.equal(modes.length, 2);
    assert.match(modes[0], /checked=""/);
    assert.doesNotMatch(modes[1], /checked=""/);
});

test('captured piece mode is restored from the authenticated profile over an old browser preference', async t => {
    setup(t);
    const key = `chesshub:piece-display:${savedUser.id}`;
    storage.set(key, 'net-difference');
    t.after(() => storage.delete(key));
    const setAuth = useUserStore.getState().setAuth;
    const fetch = t.mock.method(globalThis, 'fetch', async url => new URL(url).pathname === '/auth/login'
        ? Response.json({ user: { ...savedUser, pieceDisplayMode: 'missing-pieces' } })
        : Response.json({ user: { ...savedUser, pieceDisplayMode: 'net-difference' } }));

    const authenticated = await login('player@example.com', 'test-password');
    setAuth(authenticated.user);
    assert.equal(selectPieceDisplayMode(useUserStore.getState()), 'missing-pieces');

    const restored = await me();
    setAuth(restored.user);
    assert.equal(selectPieceDisplayMode(useUserStore.getState()), 'net-difference');
    assert.deepEqual(fetch.mock.calls.map(call => new URL(call.arguments[0]).pathname), ['/auth/login', '/auth/me']);

    const markup = renderWithCurrentUser(GameplayOption);
    assert.match(markup, /<input[^>]*checked=""[^>]*value="net-difference"/);
});

test('gameplay PATCH saves the mode and preserves concurrent profile edits', async t => {
    setup(t);
    const pending = deferred();
    const fetch = t.mock.method(globalThis, 'fetch', () => pending.promise);
    const saving = saveGameplay('pieceDisplayMode', 'net-difference');

    assert.equal(selectPieceDisplayMode(useUserStore.getState()), 'net-difference');
    assert.match(renderWithCurrentUser(GameplayOption), /<fieldset[^>]*disabled=""/);
    await saveGameplay('pieceDisplayMode', 'missing-pieces');
    assert.equal(fetch.mock.callCount(), 1);
    const [url, request] = fetch.mock.calls[0].arguments;
    assert.equal(new URL(url).pathname, '/users/gameplay');
    assert.equal(request.method, 'PATCH');
    assert.equal(request.headers.has('Authorization'), false);
    assert.equal(request.credentials, 'include');
    assert.equal(request.headers.get('Content-Type'), 'application/json');
    assert.deepEqual(JSON.parse(request.body), { pieceDisplayMode: 'net-difference' });

    const profileEdit = { ...savedUser, menuBackground: 'wood' };
    useUserStore.getState().setUser(profileEdit);
    pending.resolve(Response.json({ user: { id: savedUser.id, pieceDisplayMode: 'net-difference' } }));
    await saving;
    assert.equal(useUserStore.getState().pendingGameplay.pieceDisplayMode, undefined);
    assert.deepEqual(useUserStore.getState().user, { ...profileEdit, pieceDisplayMode: 'net-difference' });
    assert.equal(storage.has(`chesshub:piece-display:${savedUser.id}`), false);

    useUserStore.getState().setUser({ ...profileEdit, name: 'Updated Player', pieceDisplayMode: 'missing-pieces' });
    assert.equal(selectPieceDisplayMode(useUserStore.getState()), 'net-difference');
    assert.equal(useUserStore.getState().user.name, 'Updated Player');
});

test('a failed gameplay save restores the current profile mode and can be retried', async t => {
    setup(t);
    const message = 'pieceDisplayMode must be missing-pieces or net-difference';
    t.mock.method(globalThis, 'fetch', async () => Response.json({ message }, { status: 400 }));
    await saveGameplay('pieceDisplayMode', 'net-difference');

    assert.equal(selectPieceDisplayMode(useUserStore.getState()), 'missing-pieces');
    assert.equal(useUserStore.getState().pendingGameplay.pieceDisplayMode, undefined);
    assert.equal(useUserStore.getState().gameplayErrors.pieceDisplayMode, message);
    assert.match(renderWithCurrentUser(GameplayOption), /role="alert"/);

    t.mock.method(globalThis, 'fetch', async () => Response.json({ user: { id: savedUser.id, pieceDisplayMode: 'net-difference' } }));
    await saveGameplay('pieceDisplayMode', 'net-difference');
    assert.equal(selectPieceDisplayMode(useUserStore.getState()), 'net-difference');
    assert.equal(useUserStore.getState().gameplayErrors.pieceDisplayMode, undefined);
});

test('a gameplay response from an earlier account does not affect a newer save', async t => {
    setup(t);
    const oldRequest = deferred();
    const newRequest = deferred();
    const requests = [oldRequest, newRequest];
    t.mock.method(globalThis, 'fetch', () => requests.shift().promise);
    const oldSave = saveGameplay('pieceDisplayMode', 'net-difference');

    const otherUser = { ...savedUser, id: 'other-gameplay-user' };
    useUserStore.getState().setAuth(otherUser);
    const newSave = saveGameplay('pieceDisplayMode', 'net-difference');
    oldRequest.resolve(Response.json({ message: 'Unauthorized' }, { status: 401 }));
    await oldSave;
    assert.equal(useUserStore.getState().user, otherUser);
    assert.equal(useUserStore.getState().pendingGameplay.pieceDisplayMode, 'net-difference');

    newRequest.resolve(Response.json({ message: 'Invalid setting' }, { status: 400 }));
    await newSave;
    assert.equal(useUserStore.getState().gameplayErrors.pieceDisplayMode, 'Invalid setting');
    assert.equal(selectPieceDisplayMode(useUserStore.getState()), 'missing-pieces');
});

test('annotation mode defaults to outside click and is restored from the authenticated profile', async t => {
    setup(t);
    const key = 'chesshub:gameplay-preferences';
    storage.set(key, JSON.stringify({
        state: { annotationClearModeByUser: { [savedUser.id]: 'clicks-and-moves' } },
        version: 0,
    }));
    t.after(() => storage.delete(key));
    const checkedMode = () => renderWithCurrentUser(GameplayOption)
        .match(/<input[^>]*name="annotation-clear-mode"[^>]*checked=""[^>]*value="([^"]+)"/)?.[1];
    assert.equal(checkedMode(), 'outside-click');

    t.mock.method(globalThis, 'fetch', async url => new URL(url).pathname === '/auth/login'
        ? Response.json({ user: { ...savedUser, annotationClearMode: 'outside-click' } })
        : Response.json({ user: { ...savedUser, annotationClearMode: 'clicks-and-moves' } }));
    const { user } = await login('player@example.com', 'test-password');
    useUserStore.getState().setAuth(user);
    assert.equal(checkedMode(), 'outside-click');
    const restored = await me();
    useUserStore.getState().setAuth(restored.user);
    assert.equal(checkedMode(), 'clicks-and-moves');
});

test('gameplay PATCH requests send one field and merge out-of-order responses', async t => {
    setup(t);
    const requests = {
        annotationClearMode: deferred(),
        pieceDisplayMode: deferred(),
        annotationStyle: deferred(),
    };
    const fetch = t.mock.method(globalThis, 'fetch', (_, request) => {
        const [field] = Object.keys(JSON.parse(request.body));
        return requests[field].promise;
    });
    const savingAnnotations = saveGameplay('annotationClearMode', 'clicks-and-moves');
    const savingPieces = saveGameplay('pieceDisplayMode', 'net-difference');
    const savingStyle = saveGameplay('annotationStyle', 'lichess');

    assert.equal(selectAnnotationClearMode(useUserStore.getState()), 'clicks-and-moves');
    assert.equal(selectAnnotationStyle(useUserStore.getState()), 'lichess');
    const [url, request] = fetch.mock.calls[0].arguments;
    assert.equal(new URL(url).pathname, '/users/gameplay');
    assert.equal(request.method, 'PATCH');
    assert.equal(request.headers.has('Authorization'), false);
    assert.equal(request.credentials, 'include');
    assert.deepEqual(JSON.parse(request.body), { annotationClearMode: 'clicks-and-moves' });
    assert.deepEqual(JSON.parse(fetch.mock.calls[1].arguments[1].body), { pieceDisplayMode: 'net-difference' });
    assert.deepEqual(JSON.parse(fetch.mock.calls[2].arguments[1].body), { annotationStyle: 'lichess' });

    const profileEdit = { ...savedUser, menuBackground: 'wood' };
    useUserStore.getState().setUser(profileEdit);
    requests.annotationStyle.resolve(Response.json({ user: { ...savedUser, annotationStyle: 'lichess' } }));
    await savingStyle;
    requests.pieceDisplayMode.resolve(Response.json({ user: { ...savedUser, pieceDisplayMode: 'net-difference' } }));
    await savingPieces;
    assert.equal(useUserStore.getState().pendingGameplay.annotationClearMode, 'clicks-and-moves');
    requests.annotationClearMode.resolve(Response.json({
        user: { ...savedUser, annotationClearMode: 'clicks-and-moves', pieceDisplayMode: 'missing-pieces', annotationStyle: 'chess-com' },
    }));
    await savingAnnotations;
    assert.deepEqual(useUserStore.getState().user, {
        ...profileEdit, annotationClearMode: 'clicks-and-moves', pieceDisplayMode: 'net-difference', annotationStyle: 'lichess',
    });

    useUserStore.getState().setUser({ ...profileEdit, name: 'Updated Player', annotationClearMode: 'outside-click' });
    assert.equal(selectAnnotationClearMode(useUserStore.getState()), 'clicks-and-moves');
    assert.equal(selectAnnotationStyle(useUserStore.getState()), 'lichess');
    assert.equal(selectPieceDisplayMode(useUserStore.getState()), 'net-difference');
    assert.equal(useUserStore.getState().user.name, 'Updated Player');
});

test('a failed annotation save restores the profile mode and can be retried', async t => {
    setup(t);
    const message = 'Unable to save annotations';
    t.mock.method(globalThis, 'fetch', async () => Response.json({ message }, { status: 400 }));
    await saveGameplay('annotationClearMode', 'clicks-and-moves');

    assert.equal(selectAnnotationClearMode(useUserStore.getState()), 'outside-click');
    assert.equal(useUserStore.getState().pendingGameplay.annotationClearMode, undefined);
    assert.equal(useUserStore.getState().gameplayErrors.annotationClearMode, message);
    assert.match(renderWithCurrentUser(GameplayOption), /role="alert">Unable to save annotations/);

    t.mock.method(globalThis, 'fetch', async () => Response.json({
        user: { ...savedUser, annotationClearMode: 'clicks-and-moves' },
    }));
    await saveGameplay('annotationClearMode', 'clicks-and-moves');
    assert.equal(selectAnnotationClearMode(useUserStore.getState()), 'clicks-and-moves');
    assert.equal(useUserStore.getState().gameplayErrors.annotationClearMode, undefined);
});

test('Save sends all three IDs with authorization and applies the returned user', async t => {
    setup(t);
    const updated = { ...savedUser, ...selection };
    useUserStore.getState().setBackgroundOverride('city');
    const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'Appearance updated', user: updated }));

    assert.equal(await saveAppearance(selection), true);

    assert.equal(fetch.mock.callCount(), 1);
    const [url, request] = fetch.mock.calls[0].arguments;
    assert.equal(new URL(url).pathname, '/users/appearance');
    assert.equal(request.method, 'PATCH');
    assert.equal(request.headers.has('Authorization'), false);
    assert.equal(request.credentials, 'include');
    assert.equal(request.headers.get('Content-Type'), 'application/json');
    assert.deepEqual(JSON.parse(request.body), selection);
    assert.deepEqual(useUserStore.getState().user, updated);
    assert.equal(useUserStore.getState().backgroundOverride, null);
    assert.equal(useUserStore.getState().isAuth, true);
});

test('GET /auth/me restores saved appearance after loading the account again', async t => {
    setup(t);
    t.mock.method(globalThis, 'fetch', async () => Response.json({ user: savedUser }));
    const response = await me();
    useUserStore.getState().setAuth(response.user);

    assert.deepEqual(getAppearance(useUserStore.getState().user), {
        boardTheme: 'water', pieceSet: 'set2', menuBackground: 'dark-mac',
    });
});

for (const status of [400, 403, 404, 500]) {
    test(`Save error ${status} preserves the account and keeps the background preview for retry`, async t => {
        setup(t);
        const previous = useUserStore.getState().user;
        useUserStore.getState().setBackgroundOverride('city');
        t.mock.method(globalThis, 'fetch', async () => Response.json({ message: `Appearance error ${status}` }, { status }));

        await assert.rejects(saveAppearance(selection), new RegExp(`Appearance error ${status}`));
        assert.equal(useUserStore.getState().user, previous);
        assert.equal(useUserStore.getState().backgroundOverride, 'city');
        assert.equal(getAppearance(useUserStore.getState().user).menuBackground, 'dark-mac');
    });
}

test('an expired session signs out after a protected request returns 401', async t => {
    setup(t);
    useUserStore.getState().setBackgroundOverride('city');
    t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'Unauthorized' }, { status: 401 }));
    assert.equal(await saveAppearance(selection), false);
    assert.equal(useUserStore.getState().isAuth, false);
    assert.equal(useUserStore.getState().backgroundOverride, null);
});

test('network failures keep the preview without overwriting the user', async t => {
    setup(t);
    const previous = useUserStore.getState().user;
    useUserStore.getState().setBackgroundOverride('city');
    t.mock.method(globalThis, 'fetch', async () => { throw new Error('Network unavailable'); });

    await assert.rejects(saveAppearance(selection), /Network unavailable/);
    assert.equal(useUserStore.getState().user, previous);
    assert.equal(useUserStore.getState().backgroundOverride, 'city');
});

test('a non-JSON server error produces a readable message', async t => {
    setup(t);
    t.mock.method(globalThis, 'fetch', async () => new Response('Not found', { status: 404 }));
    await assert.rejects(saveAppearance(selection), /Unable to save appearance/);
});

test('a response from a previous account cannot replace the current user', async t => {
    setup(t);
    const pending = deferred();
    t.mock.method(globalThis, 'fetch', () => pending.promise);
    const saving = saveAppearance(selection);

    const otherUser = { ...savedUser, id: 'another-user', menuBackground: 'wood' };
    useUserStore.getState().setAuth(otherUser);
    useUserStore.getState().setBackgroundOverride('city');
    pending.resolve(Response.json({ user: { ...savedUser, ...selection } }));

    assert.equal(await saving, false);
    assert.equal(useUserStore.getState().user, otherUser);
    assert.equal(useUserStore.getState().backgroundOverride, 'city');
});

test('an error from a previous session cannot reset a new background selection', async t => {
    setup(t);
    const pending = deferred();
    t.mock.method(globalThis, 'fetch', () => pending.promise);
    const saving = saveAppearance(selection);

    useUserStore.getState().logout();
    useUserStore.getState().setAuth({ ...savedUser });
    useUserStore.getState().setBackgroundOverride('wood');
    pending.resolve(Response.json({ message: 'Server error' }, { status: 500 }));

    assert.equal(await saving, false);
    assert.equal(useUserStore.getState().backgroundOverride, 'wood');
});

test('saving without authentication does not send a request', async t => {
    setup(t);
    useUserStore.getState().logout();
    const fetch = t.mock.method(globalThis, 'fetch', () => { throw new Error('Unexpected request'); });

    await assert.rejects(saveAppearance(selection), /Please sign in/);
    assert.equal(fetch.mock.callCount(), 0);
});

test('unknown IDs use standard resources without changing the saved IDs', t => {
    setup(t);
    for (const id of ['future-theme', '__proto__', 'constructor']) {
        const user = { ...savedUser, boardTheme: id, pieceSet: id, menuBackground: id };
        useUserStore.getState().setUser(user);
        assert.deepEqual(getAppearance(user), { boardTheme: 'water', pieceSet: 'default', menuBackground: 'default' });
        assert.equal(useUserStore.getState().user.pieceSet, id);
    }
    assert.deepEqual(getAppearance(null), { boardTheme: 'water', pieceSet: 'default', menuBackground: 'default' });
    assert.equal(getAppearance({ menuBackground: 'dark-mac.jpg' }).menuBackground, 'dark-mac');
});

test('settings preview opens with the saved pieces and a disabled Save button', t => {
    setup(t);
    const html = renderWithCurrentUser(AppearanceOptions);
    assert.match(html, /\/chess-pieces\/set-2\/wn\.png/);
    assert.doesNotMatch(html, /\/chess-pieces\/default\//);
    const saveButton = html.match(/<button\b[^>]*><span>Save<\/span><\/button>/)?.[0];
    assert.ok(saveButton);
    assert.match(saveButton, /disabled/);
});

test('Save enables for a changed background and disables when the saved value is selected again', t => {
    setup(t);
    for (const [background, disabled] of [['city', false], ['dark-mac', true], [null, true]]) {
        useUserStore.getState().setBackgroundOverride(background);
        const html = renderWithCurrentUser(AppearanceOptions);
        const saveButton = html.match(/<button\b[^>]*><span>Save<\/span><\/button>/)?.[0];
        assert.ok(saveButton);
        assert.equal(/disabled/.test(saveButton), disabled);
    }
});

test('game pieces and promotion choices use the saved set with fallback for unknown IDs', t => {
    setup(t);
    for (const [id, folder] of [['set1', 'set-1'], ['set2', 'set-2'], ['missing', 'default']]) {
        useUserStore.getState().setUser({ ...savedUser, pieceSet: id });
        const pieces = renderWithCurrentUser(ChessPieces, {
            pieces: [{ id: 'knight', piece: 'wn', square: 'b1' }],
            perspective: 'white', selectedPieceID: null, selectPiece() {}, onSquareClick() {},
            isCheck: false, currentTurn: 'white', movePiece: () => false,
            hoveredSquareRef: { current: null }, currentUserSide: 'white',
        });
        assert.ok(pieces.includes(`/chess-pieces/${folder}/wn.png`));

        const promotion = renderWithCurrentUser(PromotionPicker, {
            side: 'white', perspective: 'white', square: 'a8', pieces: ['q', 'r', 'b', 'n'], onSelect() {}, onClose() {},
        });
        for (const code of ['wq', 'wr', 'wb', 'wn']) assert.ok(promotion.includes(`/chess-pieces/${folder}/${code}.png`));
    }
});

test('an unknown saved board uses the standard board in the game', t => {
    setup(t);
    useUserStore.getState().setUser({ ...savedUser, boardTheme: 'future-board' });
    const html = renderWithCurrentUser(BoardGrid, {
        perspective: 'white', selectedPieceID: null, availableMoves: [], lastMove: null,
        markedSquares: [], pieces: [], onSquareClick() {}, hoveredSquare: null,
    });
    assert.match(html, /\/boards\/water\/board\.png/);
    assert.equal((html.match(/data-square=/g) ?? []).length, 64);
});
