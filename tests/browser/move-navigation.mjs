// Start Vite at NAV_ORIGIN and a Chromium browser with --remote-debugging-port=9240.
// Uses an isolated GamePage with mocked HTTP/Socket.IO, without a live database or engine.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const origin = process.env.NAV_ORIGIN ?? 'http://127.0.0.1:5199';
const debuggerOrigin = process.env.NAV_DEBUGGER ?? 'http://127.0.0.1:9240';
const target = await (await fetch(`${debuggerOrigin}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(resolve => ws.addEventListener('open', resolve, { once: true }));
let sequence = 0;
const pending = new Map();
const errors = [];
function command(method, params = {}) {
    return new Promise((resolve, reject) => {
        const id = ++sequence;
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
    });
}
const main = await (await fetch(origin + '/src/main.tsx')).text();
const component = await (await fetch(origin + '/src/pages/GamePage/components/ChessBoard/index.tsx')).text();
const gamePageModule = await (await fetch(origin + '/src/pages/GamePage/index.tsx')).text();
// Match Vite's current HMR import URL so the harness and page share one store.
const gameStorePath = gamePageModule.match(/from "([^\"]*\/src\/store\/gameStore\.ts[^\"]*)"/)[1];
const socketModule = await (await fetch(origin + '/src/pages/GamePage/hooks/useGameSocket.ts')).text();
const socketPath = socketModule.match(/from "([^\"]*\/src\/socket\/socket\.ts[^\"]*)"/)[1];
const domPath = main.match(/from "([^\"]*react-dom_client\.js[^\"]*)"/)[1];
const reactPath = component.match(/from "([^\"]*\/react\.js[^\"]*)"/)[1];
const dependencyQuery = new URL(reactPath, origin).search;
const bootstrap = `
import React from '${reactPath}';
import ReactDOM from '${domPath}';
import { MemoryRouter, Routes, Route, useNavigate } from '/node_modules/.vite/deps/react-router-dom.js${dependencyQuery}';
import '/src/index.css';
import GamePage from '/src/pages/GamePage/index.tsx';
import OptionsPage from '/src/pages/OptionsPage/index.tsx';
import { me } from '/src/api/authApi.ts';
import { useUserStore } from '/src/store/userStore.ts';
import { useGameStore } from '${gameStorePath}';
import { socket } from '${socketPath}';
import { INITIAL_POSITION, parsePosition } from '/src/pages/GamePage/utils/moveNavigation.ts';
const e = React.createElement;
const id = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const ownId = '111111111111111111111111';
const profileKey = userId => 'mock-api-profile:' + userId;
const getProfile = userId => ({
    id: userId, name: 'White', elo: 1200, annotationClearMode: 'outside-click',
    ...JSON.parse(sessionStorage.getItem(profileKey(userId)) ?? '{}'),
});
window.__initial = INITIAL_POSITION;
window.__fens = [
'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3',
'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6',
'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq -'
];
window.__fixture = (count = 2, extra = {}) => ({
_id: id, status: 'active',
white: { playerType: 'human', playerId: ownId, name: 'White', elo: 1200 },
black: { playerType: 'bot', playerId: '222222222222222222222222', name: 'Black', elo: 1200 },
currentTurn: count % 2 ? 'black' : 'white',
moves: count === 0 ? [] : count === 1 ? [{ whiteMove: 'e4' }] : count === 2 ? [{ whiteMove: 'e4', blackMove: 'e5' }] : [{ whiteMove: 'e4', blackMove: 'e5' }, { whiteMove: 'Nf3' }],
positionHistory: window.__fens.slice(0, count),
pieces: parsePosition(count ? window.__fens[count-1] : INITIAL_POSITION).pieces.map(p => ({ ...p, id: 'server-' + p.square })),
lastMove: count ? { piece: 'bp', from: 'e7', to: 'e5' } : null,
...extra
});
window.__mate = (beforeMove = false) => {
const history = [
'rnbqkbnr/pppppppp/8/8/8/5P2/PPPPP1PP/RNBQKBNR b KQkq -',
'rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq e6',
'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq g3',
'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq -'
];
if (beforeMove) return window.__fixture(3, {
    positionHistory: history.slice(0, 3), pieces: parsePosition(history[2]).pieces,
    moves: [{whiteMove:'f3', blackMove:'e5'}, {whiteMove:'g4'}],
    lastMove: {piece:'wp', from:'g2', to:'g4'}
});
return window.__fixture(0, {
status:'finished', finishedReason:'checkmate', winner:'black',
moves:[{whiteMove:'f3',blackMove:'e5'},{whiteMove:'g4',blackMove:'Qh4#'}],
positionHistory:history, pieces:parsePosition(history[3]).pieces,
lastMove:{piece:'bq',from:'d8',to:'h4'}, moveMeta:{isCheck:true,isCheckmate:true}
});
};
window.__requests = []; window.__packets = []; window.__moves = []; window.__gameplayRequests = [];
window.__sounds = [];
window.Audio = class {
    constructor(src) { this.src = src; }
    play() { window.__sounds.push(this.src); return Promise.resolve(); }
};
window.__server = window.__fixture();
socket.connect = () => { socket.connected = true; return socket; };
socket.disconnect = () => { socket.connected = false; return socket; };
socket.emit = (event,...args) => { window.__packets.push([event,...args]); return socket; };
const originalFetch = window.fetch.bind(window);
window.fetch = (url, options) => {
const path = new URL(String(url), location.href).pathname;
if (path === '/auth/me') return Promise.resolve(Response.json({ user: getProfile(ownId) }));
if (path === '/users/appearance' && options.method === 'PATCH') {
    const data = JSON.parse(options.body);
    window.__appearanceRequests.push(data);
    if (window.__appearanceRequests.length === 1) return Promise.resolve(Response.json({ message: 'Server error' }, { status: 500 }));
    const user = { ...getProfile(ownId), ...data };
    sessionStorage.setItem(profileKey(ownId), JSON.stringify(user));
    return Promise.resolve(Response.json({ user }));
}
if (path === '/users/gameplay' && options.method === 'PATCH') {
    const data = JSON.parse(options.body);
    window.__gameplayRequests.push(data);
    const user = { ...getProfile(useUserStore.getState().user.id), ...data };
    sessionStorage.setItem(profileKey(user.id), JSON.stringify(user));
    return Promise.resolve(Response.json({ user }));
}
if (path.startsWith('/game/by-id/')) {
window.__requests.push(path); return Promise.resolve(Response.json({ game: window.__server }));
}
if (path === '/game/move') return new Promise(resolve => window.__moves.push({ body: JSON.parse(options.body), resolve: (body,status=200) => resolve(Response.json(body,{status})) }));
return originalFetch(url, options);
};
window.__update = game => { window.__server = game; socket.emitEvent(['game:update',game]); };
window.__reconnect = () => { socket.connected=false; socket.emitEvent(['disconnect','transport close']); socket.connected=true; socket.emitEvent(['connect']); };
window.__login = (userId = ownId) => useUserStore.getState().setAuth(getProfile(userId),'test-jwt');
window.__state = () => useGameStore.getState();
const { user } = await me('test-jwt');
useUserStore.getState().setAuth(user, 'test-jwt');
function RouterControl() { window.__navigate = useNavigate(); return null; }
const root = ReactDOM.createRoot(document.getElementById('root'));
let visit = 0;
window.__renderGame = (gameId = id) => root.render(e(React.StrictMode,null,e(MemoryRouter,{key:++visit,initialEntries:['/game/'+gameId]}, e(RouterControl),e(Routes,null,e(Route,{path:'/game/:id',element:e(GamePage)}),e(Route,{path:'/options',element:e(OptionsPage)})))));
window.__renderGame();
window.__ready = true;
`;
let html = await (await fetch(origin)).text();
html = html.replace(/<script type="module" src="\/src\/main.tsx[^\"]*"><\/script>/, () => '<script type="module">' + bootstrap + '</script>');
assert.ok(html.includes('window.__ready'));
ws.addEventListener('message', async event => {
    const message = JSON.parse(event.data);
    if (message.id) {
        const task = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) task?.reject(new Error(JSON.stringify(message.error)));
        else task?.resolve(message.result);
    } else if (message.method === 'Fetch.requestPaused') {
        await command('Fetch.fulfillRequest', { requestId: message.params.requestId, responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: 'text/html' }], body: Buffer.from(html).toString('base64') });
    } else if (message.method === 'Runtime.exceptionThrown') {
        errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    }
});
async function evaluate(expression) {
    const result = await command('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
}
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function waitFor(expression) {
    for (let attempt = 0; attempt < 100; attempt += 1) {
        if (errors.length) throw new Error(errors.join('\n'));
        if (await evaluate(`Boolean(${expression})`)) return;
        await pause(50);
    }
    const state = await evaluate(`window.__state ? {gameId:__state().gameId,selectedPly:__state().selectedPly,latestPly:__state().latestPly,requests:__requests} : null`);
    throw new Error(`Timed out: ${expression}; state=${JSON.stringify(state)}`);
}
const click = label => evaluate(`document.querySelector('button[aria-label=${JSON.stringify(label)}]').click()`);
async function key(key) {
    await command('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key });
    await command('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key });
    await pause(30);
}
const ply = value => waitFor(`(__state().variation?.cursor ?? __state().selectedPly ?? __state().latestPly) === ${value}`);
const active = () => evaluate(`document.querySelector('[aria-current="step"]')?.getAttribute('aria-label') ?? null`);
const resultOpen = 'Boolean(document.querySelector(\'[role="dialog"][aria-label="Game result"][aria-hidden="false"]\'))';
const boardResult = label => `document.querySelector('[data-chess-board] [role="img"][aria-label="${label}"]')`;
const highlights = () => evaluate(`[...document.querySelectorAll('[data-square][class*="lastMove"]')].map(el=>el.dataset.square).sort()`);
const highlightedPlayer = () => evaluate(`[...document.querySelectorAll('section[class*="userCard"]')].filter(el=>el.className.includes('_active_')).map(el=>el.textContent.includes('Black')?'black':'white')`);
async function clickMove(piece, from, to) {
    await evaluate(`${shown(piece,from)}.click()`);
    await evaluate(`document.querySelector('[data-square="${to}"]').click()`);
}
const shown = (piece, square) => `document.querySelector('[data-chess-board] img[alt="${piece} on ${square}"]')`;
async function dragStart(piece = 'wn', from = 'g1', to = 'f3') {
    const points = await evaluate(`(() => {
        const source = ${shown(piece, from)}.getBoundingClientRect();
        const target = document.querySelector('[data-square="${to}"]').getBoundingClientRect();
        return {x:source.x+source.width/2,y:source.y+source.height/2,tx:target.x+target.width/2,ty:target.y+target.height/2};
    })()`);
    await command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: points.x, y: points.y });
    await command('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', buttons: 1, clickCount: 1, x: points.x, y: points.y });
    await command('Input.dispatchMouseEvent', { type: 'mouseMoved', buttons: 1, x: points.tx, y: points.ty });
    return points;
}
async function dragEnd(points) {
    await command('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', buttons: 0, clickCount: 1, x: points.tx, y: points.ty });
    await pause(40);
}
const arrowCount = () => evaluate(`document.querySelectorAll('[data-chess-board] svg path').length`);
async function arrowStart(from = 'g1', to = 'f3', offset = 0.5) {
    const points = await evaluate(`(() => {
        const source = document.querySelector('[data-square="${from}"]').getBoundingClientRect();
        const target = document.querySelector('[data-square="${to}"]').getBoundingClientRect();
        return {x:source.x+source.width*${offset},y:source.y+source.height*${offset},tx:target.x+target.width*${offset},ty:target.y+target.height*${offset}};
    })()`);
    await command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: points.x, y: points.y });
    await command('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'right', buttons: 2, clickCount: 1, x: points.x, y: points.y });
    await command('Input.dispatchMouseEvent', { type: 'mouseMoved', buttons: 2, x: points.tx, y: points.ty });
    return points;
}
async function arrowEnd(points) {
    await command('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'right', buttons: 0, clickCount: 1, x: points.tx, y: points.ty });
    await pause(40);
}
async function verifyBoardArrows(flipped = false) {
    const before = await evaluate('JSON.stringify({pieces:__state().pieces,moves:__moves})');
    const first = await arrowStart();
    await waitFor(`document.querySelectorAll('[data-chess-board] svg path').length === 1`);
    assert.equal(await evaluate(`document.querySelector('[data-chess-board] svg path').getAttribute('transform')`),
        flipped ? 'translate(150 50) rotate(63.43494882292201)' : 'translate(650 750) rotate(-116.56505117707799)');
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-chess-board] svg')).fill`),'rgb(255, 204, 0)');
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-chess-board] svg')).opacity`),'0.7');
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-chess-board] svg')).pointerEvents`),'none');
    await arrowEnd(first);
    assert.equal(await arrowCount(),1,'release saves the preview');
    await arrowEnd(await arrowStart('e2','e4'));
    assert.equal(await arrowCount(),2,'multiple arrows coexist');
    await arrowEnd(await arrowStart());
    assert.equal(await arrowCount(),1,'drawing the same arrow removes it');
    await arrowEnd(await arrowStart());
    assert.equal(await arrowCount(),2,'a removed arrow can be drawn again');
    const isMarked = square => evaluate(`document.querySelector('[data-square="${square}"]').className.includes('marked')`);
    await arrowEnd(await arrowStart('e2','e2'));
    assert.equal(await arrowCount(),2,'right clicking a single square adds no arrow');
    assert.equal(await isMarked('e2'),true,'right click marks an occupied square');
    await arrowEnd(await arrowStart('e2','e2'));
    assert.equal(await isMarked('e2'),false,'another right click unmarks it');
    await arrowEnd(await arrowStart('a3','a3',0.03));
    assert.equal(await isMarked('a3'),true,'right click also marks an empty square near its corner');
    await evaluate(`document.querySelector('[data-square="a3"]').dispatchEvent(new MouseEvent('click',{bubbles:true,ctrlKey:true}))`);
    assert.equal(await isMarked('a3'),false,'Ctrl+click shares the same square marks');
    const returned = await arrowStart('a3','a4');
    await command('Input.dispatchMouseEvent', { type: 'mouseMoved', buttons: 2, x: returned.x, y: returned.y });
    await arrowEnd({...returned,tx:returned.x,ty:returned.y});
    assert.equal(await isMarked('a3'),false,'dragging away and back does not count as a short click');
    assert.equal(await evaluate(`document.querySelector('[data-chess-board]').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))`),false);
    const left = await arrowStart('a3','a4');
    await arrowEnd(left);
    await command('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', buttons: 1, clickCount: 1, x: left.x, y: left.y });
    await command('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', buttons: 0, clickCount: 1, x: left.x, y: left.y });
    assert.equal(await arrowCount(),3,'left click on an empty board square preserves arrows');
    await evaluate(`document.querySelector('[data-square="a3"]').dispatchEvent(new MouseEvent('click',{bubbles:true,ctrlKey:true}))`);
    await waitFor(`document.querySelector('[data-square="a3"]').className.includes('marked')`);
    await evaluate(`${shown('wn','g1')}.click()`);
    assert.equal(await arrowCount(),3,'selecting a piece preserves arrows');
    await evaluate(`document.querySelector('[data-square="a3"]').click()`);
    const markedCount = () => evaluate(`document.querySelectorAll('[data-square][class*="marked"]').length`);
    assert.equal(await markedCount(),1);
    // Cell corners, occupied destinations and quick consecutive gestures must all work.
    for (const [from,to,offset] of [['a1','h8',0.03],['h8','a1',0.97],['b1','g8',0.5],['d4','e5',0.1]]) {
        const count = await arrowCount();
        await arrowEnd(await arrowStart(from,to,offset));
        assert.equal(await arrowCount(),count+1,`${from} to ${to} draws from any point in the cell`);
    }
    const savedCount = await arrowCount();
    const outside = await arrowStart('b3','c4');
    const edge = await evaluate(`(() => { const r=document.querySelector('[data-chess-board]').getBoundingClientRect(); return {tx:r.right+10,ty:r.top+10}; })()`);
    await command('Input.dispatchMouseEvent', { type: 'mouseMoved', buttons: 2, x: edge.tx, y: edge.ty });
    await arrowEnd({...outside,...edge});
    assert.equal(await arrowCount(),savedCount,'release outside cancels only the draft');
    const reentered = await arrowStart('b3','c4');
    await command('Input.dispatchMouseEvent', { type: 'mouseMoved', buttons: 2, x: edge.tx, y: edge.ty });
    await command('Input.dispatchMouseEvent', { type: 'mouseMoved', buttons: 2, x: reentered.tx, y: reentered.ty });
    await arrowEnd(reentered);
    assert.equal(await arrowCount(),savedCount+1,'pointer capture supports leaving and reentering the board');
    const blurred = await arrowStart('c3','d5');
    await evaluate(`window.dispatchEvent(new Event('blur'))`);
    await arrowEnd(blurred);
    assert.equal(await arrowCount(),savedCount+1,'losing focus preserves saved arrows');
    const navigated = await arrowStart('c3','d5');
    await key('ArrowLeft');
    await arrowEnd(navigated);
    assert.equal(await arrowCount(),savedCount+1,'navigation cancels the draft and preserves saved arrows');
    assert.equal(await markedCount(),1,'navigation also preserves marked squares');
    await key('ArrowRight');
    assert.equal(await arrowCount(),savedCount+1);
    await key('Escape');
    assert.equal(await arrowCount(),0,'Escape clears all saved arrows');
    assert.equal(await markedCount(),0,'Escape clears all marked squares');
    await arrowEnd(await arrowStart('a3','a3'));
    const escaped = await arrowStart('c3','d5');
    await key('Escape');
    await arrowEnd(escaped);
    assert.equal(await arrowCount(),0,'Escape cancels a draft so releasing cannot restore it');
    assert.equal(await markedCount(),0);
    const escapedClick = await arrowStart('a3','a3');
    await key('Escape');
    await arrowEnd(escapedClick);
    assert.equal(await markedCount(),0,'Escape cancels a pending right click');
    await arrowEnd(await arrowStart('a3','a3'));
    await arrowEnd(await arrowStart());
    await evaluate(`document.body.dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
    await waitFor(`document.querySelectorAll('[data-chess-board] svg path').length === 0`);
    assert.equal(await markedCount(),0,'clicking outside clears arrows and marked squares together');
    assert.equal(await evaluate('JSON.stringify({pieces:__state().pieces,moves:__moves})'),before,'annotations never move pieces or submit moves');
    console.log(`PASS translucent yellow arrows, reliable gestures, persistence, outside clear and ${flipped ? 'black' : 'white'} perspective`);
}

async function verifyAppearanceRetry() {
    const button = text => `[...document.querySelectorAll('button')].find(b => b.textContent === '${text}')`;
    const press = async text => {
        await waitFor(`${button(text)} && !${button(text)}.disabled`);
        await evaluate(`${button(text)}.click()`);
    };
    await evaluate('window.__appearanceRequests = []; __navigate("/options")');
    await waitFor(`document.querySelector('button[aria-label="Ocean"]')`);
    await click('Ocean');
    await press('Pieces');
    await waitFor(`document.querySelector('button[aria-label="Set 1"]')`);
    await click('Set 1');
    await press('Backgrounds');
    await press('City');
    await press('Save');
    await waitFor(`document.querySelector('[role="alert"]')?.textContent === 'Server error'`);
    assert.equal(await evaluate(`${button('City')}.getAttribute('aria-pressed')`), 'true');
    await press('Save');
    await waitFor(`${button('Save')}?.disabled && !document.querySelector('[role="alert"]')`);
    const appearance = { boardTheme: 'ocean', pieceSet: 'set1', menuBackground: 'city' };
    assert.deepEqual(await evaluate('__appearanceRequests'), [appearance, appearance]);
    await evaluate('__navigate(-1)');
    await waitFor(`${shown('wn','b1')}?.src.includes('/set-1/')`);
    await waitFor(`document.querySelector('[data-square="e4"]').parentElement.style.backgroundImage.includes('/ocean/')`);
    assert.equal(await evaluate('__state().isActive'), true);
    console.log('PASS an active game keeps all three appearance choices on error and applies them on retry');
}

async function openGameplay() {
    await evaluate('__navigate("/options")');
    await waitFor(`[...document.querySelectorAll('button')].some(button => button.textContent === 'Gameplay')`);
    await evaluate(`[...document.querySelectorAll('button')].find(button => button.textContent === 'Gameplay').click()`);
    await waitFor(`document.querySelectorAll('input[name="annotation-clear-mode"]').length === 2`);
}

async function verifyAnnotationStyle() {
    const option = value => `document.querySelector('input[name="annotation-style"][value="${value}"]')`;
    const overlay = `document.querySelector('[data-chess-board] > svg')`;
    const circle = `${overlay}.querySelector('circle')`;
    const line = `${overlay}.querySelector('line')`;

    await openGameplay();
    assert.deepEqual(await evaluate(`Array.from(${option('chess-com')}.closest('fieldset').parentElement.querySelectorAll('fieldset > legend'), legend => legend.textContent)`),
        ['Captured Pieces', 'Clear Board Annotations', 'Square Hover Outline', 'Board Annotation Style', 'Premoves']);
    assert.equal(await evaluate(`${option('chess-com')}.checked`), true);
    await evaluate(`${option('lichess')}.click()`);
    await waitFor(`${option('lichess')}.checked && !${option('lichess')}.matches(':disabled')`);
    assert.deepEqual(await evaluate('__gameplayRequests'), [{ annotationStyle: 'lichess' }]);
    assert.equal(await evaluate(`localStorage.getItem('chesshub:board-annotations')`), null);

    await evaluate('__login("222222222222222222222222")');
    await waitFor(`${option('chess-com')}.checked`);
    await evaluate('__login()');
    await waitFor(`${option('lichess')}.checked`);

    await evaluate(`localStorage.setItem('chesshub:board-annotations', JSON.stringify({ state: { annotationStyle: 'chess-com' }, version: 0 }))`);
    const initialDocument = await evaluate('performance.timeOrigin');
    await command('Page.reload');
    await waitFor(`performance.timeOrigin !== ${initialDocument} && window.__ready && ${overlay}`);
    await ply(2);
    assert.equal(await evaluate(`getComputedStyle(${overlay}).color`), 'rgb(21, 120, 27)');
    assert.equal(await evaluate(`getComputedStyle(${overlay}).opacity`), '0.6');

    const mark = await arrowStart('b3', 'b3');
    await waitFor(circle);
    assert.equal(await evaluate(`${circle}.getAttribute('stroke-width')`), '4.6875');
    await arrowEnd(mark);
    assert.deepEqual(await evaluate(`['cx', 'cy', 'r', 'stroke-width'].map(attr => ${circle}.getAttribute(attr))`),
        ['150', '550', '46.875', '6.25']);
    assert.equal(await evaluate(`document.querySelector('[data-square="b3"]').className.includes('marked')`), false);

    const arrow = await arrowStart('d5', 'e6');
    await waitFor(line);
    assert.equal(await evaluate(`${line}.getAttribute('stroke-width')`), '13.28125');
    await arrowEnd(arrow);
    assert.deepEqual(await evaluate(`['transform', 'stroke-width', 'stroke-linecap'].map(attr => ${line}.getAttribute(attr))`),
        ['translate(350 350) rotate(-45)', '15.625', 'round']);
    assert.equal(await evaluate(`${line}.getAttribute('marker-end') === 'url(#' + ${overlay}.querySelector('marker').id + ')'`), true);

    await arrowEnd(await arrowStart('b3', 'b3'));
    await waitFor(`!${circle} && ${line}`);
    await key('Escape');
    await waitFor(`!${line}`);

    await openGameplay();
    assert.equal(await evaluate(`${option('lichess')}.checked`), true);
    await evaluate(`${option('chess-com')}.click()`);
    await waitFor(`${option('chess-com')}.checked && !${option('chess-com')}.matches(':disabled')`);
    assert.deepEqual(await evaluate('__gameplayRequests'), [{ annotationStyle: 'chess-com' }]);
    await evaluate('__renderGame()');
    await waitFor(overlay);
    assert.equal(await evaluate(`getComputedStyle(${overlay}).fill`), 'rgb(255, 204, 0)');
    console.log('PASS annotation style order, account save and reload, Lichess geometry and right-click gestures');
}

async function verifyPremoves() {
    const premoveSound = '/chess-sounds/premove.mp3';
    const option = value => `document.querySelector('input[name="premove-mode"][value="${value}"]')`;
    const marked = `document.querySelectorAll('[data-square][class*="marked"]').length`;
    const selectMode = async value => {
        await openGameplay();
        await evaluate(`${option(value)}.click()`);
        await waitFor(`${option(value)}.checked && !${option(value)}.matches(':disabled')`);
        assert.deepEqual(await evaluate('__gameplayRequests.at(-1)'), { premoveMode: value });
        await evaluate('__renderGame()');
        await waitFor(shown('wn', 'g1'));
    };

    await evaluate('__login(); __server=__fixture(1,{__v:1}); __renderGame()');
    await waitFor('__state().serverRevision === 1 && __state().latestPly === 1');
    await openGameplay();
    assert.equal(await evaluate(`${option('single')}.checked`), true);
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('[aria-describedby="premove-hint"]')).cursor`), 'default');
    await evaluate('__renderGame()');
    await waitFor(shown('wn', 'g1'));
    await evaluate('__sounds.length = 0; __moves.length = 0; __packets.length = 0');
    const drag = await dragStart();
    await waitFor(`document.querySelector('[data-square="f3"] [class*="available"]')`);
    assert.deepEqual(await evaluate('__sounds'), []);
    await dragEnd(drag);
    assert.deepEqual(await evaluate('__sounds'), [premoveSound]);
    await waitFor(shown('wn', 'f3'));
    assert.equal(await evaluate(`getComputedStyle(${shown('wn','f3')}).transitionDuration`), '0s');
    assert.equal(await evaluate(marked), 1);
    await clickMove('wp', 'd2', 'd4');
    await waitFor(`${shown('wp','d4')} && ${shown('wn','g1')}`);
    assert.equal(await evaluate('__state().premoves.length'), 1);
    assert.deepEqual(await evaluate('__sounds'), [premoveSound, premoveSound]);
    await arrowEnd(await arrowStart('a3','a3'));
    assert.deepEqual(await evaluate('__sounds'), [premoveSound, premoveSound]);
    assert.equal(await evaluate(marked), 0);
    assert.deepEqual(await evaluate('__packets.at(-1)[1].moves'), []);
    const pawnDrag = await dragStart('wp', 'e4', 'e5');
    for (const square of ['d5', 'e5', 'f5']) {
        await waitFor(`document.querySelector('[data-square="${square}"] [class*="available"]')`);
    }
    await dragEnd(pawnDrag);
    await arrowEnd(await arrowStart('a3','a3'));
    const recapture = await dragStart('wn', 'b1', 'd2');
    await waitFor(`document.querySelector('[data-square="d2"] [class*="capture"]')`);
    await dragEnd(recapture);
    await waitFor(shown('wn', 'd2'));
    assert.equal(await evaluate('__state().pieces.find(p=>p.square==="d2").piece'), 'wp');
    await arrowEnd(await arrowStart('a3','a3'));
    await waitFor(shown('wp', 'd2'));
    await selectMode('off');
    await evaluate('__sounds.length = 0; __packets.length = 0');
    const hint = `document.querySelector('[data-square="f3"] [class*="available"]')`;
    const illegal = '/chess-sounds/illegal.mp3';
    await evaluate(`${shown('wn','g1')}.click()`);
    await waitFor(hint);
    assert.deepEqual(await evaluate('__sounds'), []);
    await evaluate(`document.querySelector('[data-square="f3"]').click()`);
    assert.deepEqual(await evaluate('__sounds'), [illegal]);
    const early = await dragStart();
    await waitFor(hint);
    await dragEnd(early);
    assert.deepEqual(await evaluate('__sounds'), [illegal, illegal]);
    assert.equal(await evaluate('__state().premoves.length'), 0);
    assert.equal(await evaluate('__packets.some(([event]) => event === "game:premoves")'), false);
    assert.equal(await evaluate('__moves.length'), 0);
    await waitFor(shown('wn', 'g1'));

    const held = await dragStart();
    await evaluate('__update(__fixture(2, {__v:2}))');
    await ply(2);
    await waitFor(hint);
    assert.equal(await evaluate('__moves.length'), 0);
    await dragEnd(held);
    await waitFor('__moves.length === 1');
    assert.equal(await evaluate('__moves[0].body.pieceID'), 'server-g1');
    assert.equal(await evaluate('__moves[0].body.targetSquare'), 'f3');
    await evaluate('__moves[0].resolve({game:__fixture(3,{__v:3}),gameStatus:"playing"})');
    await waitFor('!__state().isMovePending && __state().latestPly === 3');
    console.log('PASS Off shows hints, rejects early clicks and drops, and accepts a held drag on our turn');
    await evaluate('__server=__fixture(1,{__v:4}); __moves.length=0');
    await selectMode('unlimited');
    await evaluate('__sounds.length=0');
    await clickMove('wn', 'g1', 'f3');
    await clickMove('wn', 'f3', 'g5');
    await waitFor(shown('wn','g5'));
    assert.equal(await evaluate(marked), 2);
    assert.deepEqual(await evaluate('__sounds'), [premoveSound, premoveSound]);
    assert.equal(await evaluate('__state().pieces.find(p=>p.id==="server-g1").square'), 'g1');
    assert.equal(await evaluate('__moves.length'), 0);
    await evaluate(`__sounds.length = 0;
        const response = __fixture(3,{__v:5,lastMove:{piece:'wn',from:'g1',to:'f3'}});
        response.pieces.find(p=>p.square==='f3').id='server-g1';
        __update(response)`);
    await waitFor('__state().premoves.length === 1');
    assert.equal(await evaluate(marked), 1);
    assert.deepEqual(await evaluate('__sounds'), ['/chess-sounds/move-self.mp3']);
    await arrowEnd(await arrowStart('a3','a3'));
    await waitFor(shown('wn','f3'));
    assert.equal(await evaluate(marked), 0);
    console.log('PASS premove modes, drag hints, local placement sound, replacement, cancellation, queue and normal move sound on execution');
}

async function verifySquareHoverModes() {
    const option = value => `document.querySelector('input[name="square-hover-mode"][value="${value}"]')`;
    const outlines = `[...document.querySelectorAll('[data-chess-board] [data-square][class*="hovered"]')].map(cell => cell.dataset.square)`;
    const chooseMode = async value => {
        await openGameplay();
        await evaluate(`${option(value)}.click()`);
        await waitFor(`${option(value)}.checked && !${option(value)}.matches(':disabled')`);
        assert.deepEqual(await evaluate('__gameplayRequests.at(-1)'), { squareHoverMode: value });
    };
    const hover = async (square, buttons = 0) => {
        const point = await evaluate(`(() => {
            const rect = document.querySelector('[data-square="${square}"]').getBoundingClientRect();
            return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
        })()`);
        await command('Input.dispatchMouseEvent', { type: 'mouseMoved', buttons, ...point });
        return point;
    };

    await openGameplay();
    assert.equal(await evaluate(`${option('always')}.checked`), true);
    await evaluate('__renderGame()');
    await waitFor(shown('wn', 'g1'));
    await hover('d4');
    await waitFor(`${outlines}[0] === 'd4'`);

    await chooseMode('while-dragging');
    const initialDocument = await evaluate('performance.timeOrigin');
    await command('Page.reload');
    await waitFor(`performance.timeOrigin !== ${initialDocument} && window.__ready && ${shown('wn', 'g1')}`);
    await openGameplay();
    assert.equal(await evaluate(`${option('while-dragging')}.checked`), true);
    await evaluate('__renderGame()');
    await waitFor(shown('wn', 'g1'));

    await hover('d4');
    assert.deepEqual(await evaluate(outlines), []);
    const drag = await dragStart();
    await waitFor(`${outlines}[0] === 'f3'`);
    assert.deepEqual(await evaluate(outlines), ['f3']);
    const target = await hover('f4', 1);
    await waitFor(`${outlines}[0] === 'f4'`);
    await dragEnd({ ...drag, tx: target.x, ty: target.y });
    assert.deepEqual(await evaluate(outlines), []);
    assert.equal(await evaluate('__moves.length'), 0);

    const canceled = await dragStart();
    await waitFor(`${outlines}[0] === 'f3'`);
    await evaluate(`window.dispatchEvent(new Event('blur'))`);
    await waitFor(`${outlines}.length === 0`);
    await dragEnd(canceled);
    assert.equal(await evaluate('__moves.length'), 0);

    await chooseMode('off');
    await evaluate('__renderGame()');
    await waitFor(shown('wn', 'g1'));
    await hover('d4');
    assert.deepEqual(await evaluate(outlines), []);
    const hidden = await dragStart();
    await waitFor(`${shown('wn', 'g1')}.style.transform`);
    assert.deepEqual(await evaluate(outlines), []);
    await dragEnd(hidden);
    await waitFor('__moves.length === 1');
    assert.equal(await evaluate('__moves[0].body.targetSquare'), 'f3');
    await evaluate('__moves[0].resolve({ game: __fixture(3), gameStatus: "playing" })');
    await ply(3);
    await chooseMode('always');
    console.log('PASS square outline modes, account save and reload, drag cancellation and legal moves with the outline off');
}

async function verifyAnnotationClearModes() {
    const markedCount = `document.querySelectorAll('[data-square][class*="marked"]').length`;
    const addAnnotations = async () => {
        await arrowEnd(await arrowStart('a3','a3'));
        await arrowEnd(await arrowStart());
        assert.equal(await arrowCount(),1);
        assert.equal(await evaluate(markedCount),1);
    };
    const expectCleared = async () => {
        await waitFor(`document.querySelectorAll('[data-chess-board] svg path').length === 0 && ${markedCount} === 0`);
    };
    const options = `document.querySelectorAll('input[name="annotation-clear-mode"]')`;
    await evaluate('__gameplayRequests.length = 0; __login(); __server=__fixture(1); __renderGame()');
    await waitFor('__state().latestPly===1 && document.querySelector("[data-chess-board]")');
    await addAnnotations();
    await evaluate('__update(__fixture(2))');
    await ply(2);
    assert.equal(await arrowCount(),1,'outside-only mode preserves arrows through an opponent move');
    assert.equal(await evaluate(markedCount),1);

    await openGameplay();
    assert.equal(await evaluate(`${options}[0].checked`),true);
    await evaluate(`${options}[1].click()`);
    await waitFor(`${options}[1].checked && !${options}[1].matches(':disabled')`);
    assert.deepEqual(await evaluate('__gameplayRequests'), [{ annotationClearMode: 'clicks-and-moves' }]);
    await evaluate('__login("222222222222222222222222")');
    await waitFor(`${options}[0].checked`);
    await evaluate('__login()');
    await waitFor(`${options}[1].checked`);

    const initialDocument = await evaluate('performance.timeOrigin');
    await command('Page.reload');
    await waitFor(`performance.timeOrigin !== ${initialDocument} && window.__ready && document.querySelector("[data-chess-board]")`);
    await openGameplay();
    assert.equal(await evaluate(`${options}[1].checked`),true,'the chosen mode comes from /auth/me after reload');
    await evaluate('__renderGame()');
    await waitFor('document.querySelector("[data-chess-board]")');
    await ply(2);

    await addAnnotations();
    await key('ArrowRight');
    await ply(2);
    assert.equal(await arrowCount(),1,'a navigation key at the end of history preserves annotations');
    assert.equal(await evaluate(markedCount),1);
    const navigationDraft = await arrowStart('c3','d5');
    await key('ArrowLeft');
    await ply(1);
    await arrowEnd(navigationDraft);
    assert.equal(await arrowCount(),0,'rewinding clears saved arrows and the arrow in progress');
    assert.equal(await evaluate(markedCount),0,'rewinding also clears square highlights');
    await addAnnotations();
    await key('ArrowRight');
    await ply(2);
    await expectCleared();
    await addAnnotations();
    await click('Previous half-move');
    await ply(1);
    await expectCleared();
    await addAnnotations();
    await click('1. Black: e5');
    await ply(2);
    await expectCleared();

    await addAnnotations();
    await evaluate(`document.querySelector('[data-square="b3"]').click()`);
    await expectCleared();
    await addAnnotations();
    await evaluate(`${shown('wn','g1')}.click()`);
    await expectCleared();
    assert.ok(await evaluate(`Boolean(document.querySelector('[data-square="f3"] [class*="available"]'))`));
    await addAnnotations();
    await evaluate(`(() => {
        const button = document.createElement('button');
        button.addEventListener('click', e => e.stopPropagation());
        document.body.append(button);
        button.click();
        button.remove();
    })()`);
    await expectCleared();

    await addAnnotations();
    const drag = await dragStart();
    await dragEnd(drag);
    await waitFor('__moves.length===1 && __state().isMovePending');
    await expectCleared();
    await addAnnotations();
    await evaluate(`__moves[0].resolve({
        game: __fixture(3, {lastMove:{piece:'wn',from:'g1',to:'f3'}}),
        gameStatus:'playing',
    })`);
    await waitFor('__state().latestPly===3 && !__state().isMovePending');
    assert.equal(await arrowCount(),1,'confirming the local move preserves newly drawn annotations');
    assert.equal(await evaluate(markedCount),1);
    await key('Escape');

    await evaluate('__update(__fixture(1))');
    await ply(1);
    await addAnnotations();
    await evaluate('__update(__fixture(1))');
    assert.equal(await arrowCount(),1,'a repeated snapshot preserves arrows');
    assert.equal(await evaluate(markedCount),1);
    const draft = await arrowStart('c3','d5');
    await evaluate('__update(__fixture(2))');
    await ply(2);
    await arrowEnd(draft);
    await expectCleared();
    console.log('PASS annotation clear modes, account and reload persistence, move navigation, board clicks, drag moves and opponent moves');
}

try {
    await command('Page.enable');
    await command('Runtime.enable');
    await command('Page.bringToFront');
    await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
    await command('Fetch.enable', { patterns: [{ urlPattern: origin + '/__move-navigation*', resourceType: 'Document' }] });
    await command('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    await command('Page.navigate', { url: origin + '/__move-navigation' });
    await waitFor('window.__ready && document.querySelector("[data-chess-board]")');
    await ply(2);
    assert.equal(await evaluate('__sounds.length'),0,'opening a game is silent');
    assert.equal(await evaluate(resultOpen),false);
    assert.equal(await active(), '1. Black: e5');
    assert.deepEqual(await highlightedPlayer(),['white']);
    await verifyBoardArrows();
    await key('ArrowLeft'); await ply(1);
    assert.equal(await active(), '1. White: e4');
    assert.deepEqual(await highlightedPlayer(),['black'],'sidebar follows the displayed historical turn');
    assert.deepEqual(await highlights(),['e2','e4']);
    assert.equal(await evaluate('__sounds.at(-1)'),'/chess-sounds/move-self.mp3');
    assert.ok(await evaluate(`Boolean(${shown('bp','e7')})`));
    assert.equal(await evaluate(`Boolean(${shown('bp','e5')})`), false);
    const historicalDrag = await dragStart('wp','e4','e5'); await dragEnd(historicalDrag);
    assert.equal(await evaluate('__moves.length'),0);
    assert.equal(await evaluate(`document.querySelectorAll('[data-chess-board] [class*="available"]').length`),0);
    await evaluate(`void (window.__movingPawn=${shown('wp','e4')})`);
    await pause(250);
    const beforeAnimation = await evaluate(`({top:getComputedStyle(__movingPawn).top,transition:getComputedStyle(__movingPawn).transition,cls:__movingPawn.className})`);
    await key('ArrowDown'); await ply(0); assert.equal(await active(),null);
    assert.deepEqual(await highlights(),[]);
    assert.equal(await evaluate(`window.__movingPawn === ${shown('wp','e2')}`),true,'navigation preserves the animated element');
    const afterAnimation = await evaluate(`({top:getComputedStyle(__movingPawn).top,transition:getComputedStyle(__movingPawn).transition,cls:__movingPawn.className,count:__movingPawn.getAnimations().length})`);
    assert.ok(afterAnimation.count > 0,`piece is moving with a CSS transition: ${JSON.stringify({beforeAnimation,afterAnimation})}`);
    assert.ok(await evaluate(`Boolean(${shown('wp','e2')})`));
    await key('ArrowLeft'); await ply(0);
    await key('ArrowRight'); await ply(1);
    await key('ArrowUp'); await ply(2);
    assert.equal(await evaluate(`window.__movingPawn === ${shown('wp','e4')}`),true,'history and live pieces share a visual identity');
    assert.deepEqual(await highlights(),['e5','e7']);
    await key('ArrowRight'); await ply(2);
    await click('Initial position'); await ply(0);
    await click('Next half-move'); await ply(1);
    await click('Previous half-move'); await ply(0);
    await click('Latest position'); await ply(2);
    await click('1. White: e4'); await ply(1);
    await click('1. Black: e5'); await ply(2);
    await pause(300);
    const selectedColor = await evaluate(`getComputedStyle(document.querySelector('[aria-current="step"]')).backgroundColor`);
    assert.equal(selectedColor,'rgba(255, 255, 255, 0.2)');
    console.log('PASS all arrows, four buttons, both move columns, highlights, bounds and historical turn');

    const requestCount = await evaluate('__requests.length');
    for (const tag of ['input','textarea','select','div']) {
        await evaluate(`(() => { const el=document.createElement('${tag}'); el.id='editor'; if('${tag}'==='div') el.contentEditable='true'; document.body.append(el); el.focus(); })()`);
        await key('ArrowDown'); await ply(2);
        await evaluate(`document.querySelector('#editor').remove()`);
    }
    await key('ArrowLeft'); await ply(1);
    const backgroundSounds = await evaluate('__sounds.length');
    await evaluate('__update(__fixture(3))'); await ply(1);
    assert.equal(await evaluate('__sounds.length'),backgroundSounds,'background moves do not sound over history');
    assert.equal(await evaluate('__state().latestPly'),3);
    assert.equal(await active(),'1. White: e4');
    await key('ArrowUp'); await ply(3);
    assert.ok(await evaluate(`Boolean(${shown('wn','f3')})`));
    await evaluate('__update(__fixture(2))'); await ply(2);
    assert.equal(await evaluate('__requests.length'),requestCount,'navigation must not call API');
    await key('ArrowLeft'); await ply(1);
    await evaluate('__update(__fixture(3,{status:"finished",finishedReason:"resignation",winner:"white"}))');
    await ply(1);
    assert.ok(await evaluate(`Boolean(${shown('bp','e7')})`));
    await key('ArrowUp'); await ply(3);
    assert.equal(await evaluate('__state().isActive'),false);
    await evaluate('__update(__fixture(2))'); await ply(2);
    console.log('PASS input guards, local-only navigation, live/history updates and completion while viewing past');

    const drag = await dragStart();
    await key('ArrowLeft'); await ply(1);
    await dragEnd(drag);
    assert.equal(await evaluate('__moves.length'),0);
    assert.equal(await evaluate(`[...document.querySelectorAll('[data-chess-board] img')].some(el=>el.style.transform)`),false);
    await key('ArrowUp'); await ply(2);
    await evaluate(`${shown('wn','g1')}.click()`);
    await evaluate(`document.querySelector('[data-square="f3"]').click()`);
    await waitFor('__moves.length===1');
    assert.deepEqual(await evaluate('__moves[0].body'),{gameId:'aaaaaaaaaaaaaaaaaaaaaaaa',pieceID:'server-g1',targetSquare:'f3'});
    await key('ArrowLeft'); await ply(1);
    await evaluate('__moves[0].resolve({game:__fixture(3),gameStatus:"playing"})');
    await waitFor('__state().latestPly===3 && !__state().isMovePending'); await ply(1);
    await key('ArrowUp'); await ply(3);
    console.log('PASS active drag cancellation and real-ID move response while viewing past');

    await evaluate('__update(__fixture(2))'); await ply(2);
    const validDrag = await dragStart(); await dragEnd(validDrag);
    await waitFor('__moves.length===2');
    assert.equal(await evaluate('__moves[1].body.pieceID'),'server-g1');
    await evaluate('__moves[1].resolve({game:__fixture(3),gameStatus:"playing"})');
    await waitFor('__state().latestPly===3 && !__state().isMovePending');
    console.log('PASS normal drag sends a move from the latest active board');

    await evaluate(`__update(__fixture(2,{pieces:[{id:'wk',piece:'wk',square:'e1'},{id:'bk',piece:'bk',square:'e8'},{id:'promoting-pawn',piece:'wp',square:'a7'}]}))`);
    await ply(2);
    await evaluate(`${shown('wp','a7')}.click()`);
    await evaluate(`document.querySelector('[data-square="a8"]').click()`);
    await waitFor(`document.querySelector('[class*="promotion"] button')`);
    await evaluate(`(() => {const el=document.querySelector('[class*="promotion"] button'); window.__oldPromotion=el[Object.keys(el).find(k=>k.startsWith('__reactProps'))].onClick;})()`);
    // Navigate away before invoking a captured callback, including after returning live.
    await key('ArrowDown'); await ply(0);
    await key('ArrowUp'); await ply(2);
    await evaluate('__oldPromotion()');
    assert.equal(await evaluate('__moves.length'),2);
    console.log('PASS promotion reset and detached callback cannot send after navigation');

    await click('1. White: e4'); await ply(1);
    const joins = await evaluate('__packets.filter(p=>p[0]==="game:join").length');
    const requests = await evaluate('__requests.length');
    await evaluate('__server=__fixture(3); __reconnect()');
    await waitFor(`__requests.length===${requests+1} && __state().latestPly===3`);
    assert.equal(await evaluate('__packets.filter(p=>p[0]==="game:join").length'),joins+1);
    await ply(1);
    await evaluate('__server=__fixture(0,{_id:"bbbbbbbbbbbbbbbbbbbbbbbb"}); __navigate("/game/bbbbbbbbbbbbbbbbbbbbbbbb")');
    await waitFor('__state().gameId==="bbbbbbbbbbbbbbbbbbbbbbbb"'); await ply(0);
    assert.equal(await evaluate('__state().selectedPly'),null);
    assert.ok(await evaluate('__packets.some(p=>p[0]==="game:leave" && p[1]==="aaaaaaaaaaaaaaaaaaaaaaaa")'));
    console.log('PASS reconnect rejoins/refetches preserving cursor, route change leaves old room and resets cursor');

    await evaluate('__update(__fixture(2,{_id:"bbbbbbbbbbbbbbbbbbbbbbbb",positionHistory:[]}))');
    await waitFor('document.querySelector("[role=status]")');
    await key('ArrowDown'); await ply(2);
    assert.ok(await evaluate(`Boolean(${shown('bp','e5')})`));
    assert.equal(await evaluate(`document.querySelector('button[aria-label="Initial position"]').disabled`),true);
    await evaluate('__update(__fixture(0,{_id:"bbbbbbbbbbbbbbbbbbbbbbbb"}))'); await ply(0);
    assert.equal(await evaluate('Boolean(document.querySelector("[role=status]"))'),false);
    await evaluate(`(() => {
        const serverTime = Date.now();
        __server = __fixture(2, {
            _id: 'bbbbbbbbbbbbbbbbbbbbbbbb',
            serverTime,
            clock: { whiteMs: 120000, blackMs: 60000, deadlineAt: new Date(serverTime + 120000).toISOString() },
        });
        __login('333333333333333333333333');
    })()`);
    await waitFor('__state().gameId==="bbbbbbbbbbbbbbbbbbbbbbbb"'); await ply(2);
    const playerClocks = '[...document.querySelectorAll("button[data-rating-visible]")]';
    const clockLabels = `${playerClocks}.map(clock => clock.getAttribute('aria-label'))`;
    const visibleRatings = `${playerClocks}.filter(clock => clock.dataset.ratingVisible === 'true').length`;
    await waitFor(`${visibleRatings} === 2`);
    const ratingSeenAt = performance.now();
    assert.deepEqual(await evaluate(clockLabels), ['Rating 1200', 'Rating 1200']);
    await pause(700);
    assert.equal(await evaluate(visibleRatings), 2);
    const spectatorDrag = await dragStart(); await dragEnd(spectatorDrag);
    assert.equal(await evaluate('__moves.length'),2);
    await waitFor(`${visibleRatings} === 0`);
    assert.ok(performance.now() - ratingSeenAt < 2400, 'spectator rating uses the shorter preview');
    const [blackTime, whiteTime] = await evaluate(clockLabels);
    assert.match(blackTime, /^1:00 remaining/);
    assert.match(whiteTime, /^1:5\d remaining/);
    await key('ArrowLeft'); await ply(1);
    await waitFor(`${clockLabels}[1] !== ${JSON.stringify(whiteTime)}`);
    const revisionBeforeClockReconnect = await evaluate('__state().revision');
    await evaluate('__server = { ...__server, serverTime: Date.now() }; __reconnect()');
    await waitFor(`__state().revision > ${revisionBeforeClockReconnect}`);
    assert.equal(await evaluate(visibleRatings), 0);
    console.log('PASS incomplete history fallback, valid empty game, spectator cannot drag/send');
    console.log('PASS spectator ratings switch to live clocks that keep running during history and reconnect');

    const clockCenter = await evaluate(`(() => {
        const { x, y, width, height } = ${playerClocks}[0].getBoundingClientRect();
        return { x: x + width / 2, y: y + height / 2 };
    })()`);
    await command('Input.dispatchMouseEvent', { type: 'mouseMoved', ...clockCenter });
    await waitFor(`${clockLabels}[0] === 'Rating 1200' && ${visibleRatings} === 1`);
    await command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
    await waitFor(`${visibleRatings} === 0`);

    await command('Emulation.setTouchEmulationEnabled', { enabled: true });
    await command('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [clockCenter] });
    const tapStartedAt = performance.now();
    await command('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await waitFor(`${clockLabels}[0] === 'Rating 1200' && ${visibleRatings} === 1`);
    await pause(2200);
    assert.equal(await evaluate(visibleRatings), 1, 'a tap keeps the rating longer than the opening preview');
    await waitFor(`${visibleRatings} === 0`);
    assert.ok(performance.now() - tapStartedAt < 3900, 'tap rating returns to the clock after three seconds');
    await command('Emulation.setTouchEmulationEnabled', { enabled: false });
    console.log('PASS spectator ratings reappear on hover and for three seconds after a touch');

    await evaluate("__login(); __navigate('/game/' + __server._id, { state: { matchFoundAt: Date.now() } })");
    await waitFor(`${visibleRatings} === 2`);
    const participantRatingSeenAt = performance.now();
    await pause(700);
    assert.equal(await evaluate(visibleRatings), 2);
    await waitFor(`${visibleRatings} === 0`);
    assert.ok(performance.now() - participantRatingSeenAt < 2400, 'participant rating uses the same opening preview');
    console.log('PASS players see the same short rating preview when a match is found');

    const setClock = (whiteMs, blackMs) => evaluate(`(() => {
        const serverTime = Date.now();
        const deadlineAt = new Date(serverTime + ${whiteMs}).toISOString();
        __update({ ...__server, serverTime, clock: { whiteMs: ${whiteMs}, blackMs: ${blackMs}, deadlineAt } });
    })()`);
    const waitForWhiteTime = time => waitFor(`${clockLabels}[1]?.startsWith('${time} remaining')`);
    await setClock(11_300, 1);
    await waitForWhiteTime('0:11');
    assert.match((await evaluate(clockLabels))[0], /^0:00\.1 remaining/);
    await waitForWhiteTime('0:10');
    await waitForWhiteTime('0:09.9');
    await waitForWhiteTime('0:09.8');
    await setClock(260, 1);
    await waitForWhiteTime('0:00.1');
    await waitForWhiteTime('0:00.0');
    console.log('PASS clocks show seconds at ten and above, and count tenths down to zero below ten');

    const checkedCell = `document.querySelector('[data-square="e1"]')`;
    await evaluate(`__server=__fixture(2,{pieces:[
        {id:'wk',piece:'wk',square:'e1'}, {id:'bk',piece:'bk',square:'a8'}, {id:'br',piece:'br',square:'e8'}
    ]}); __login('222222222222222222222222'); __renderGame()`);
    await waitFor(`${checkedCell}?.getAnimations().length === 1`);
    // Test the live CSS animation before pausing it with the Web Animations API.
    await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    assert.equal(await evaluate(`getComputedStyle(${checkedCell}).boxShadow`), 'rgba(255, 6, 6, 0.32) 0px 0px 0px 9999px inset');
    assert.equal(await evaluate(`${checkedCell}.getAnimations().length`), 0);
    await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
    await waitFor(`${checkedCell}.getAnimations().length === 1`);
    await key('ArrowLeft'); await ply(1);
    await waitFor(`${checkedCell}.getAnimations().length === 0`);
    await key('ArrowRight'); await ply(2);
    await waitFor(`${checkedCell}.getAnimations().length === 1`);
    assert.deepEqual(await evaluate(`(() => {
        const square = ${checkedCell};
        const [pulse] = square.getAnimations();
        pulse.pause();
        return [0, .5, 1].map(progress => {
            pulse.currentTime = pulse.effect.getTiming().duration * progress;
            return getComputedStyle(square).boxShadow;
        });
    })()`), [
        'rgba(255, 6, 6, 0.32) 0px 0px 0px 9999px inset',
        'rgba(255, 6, 6, 0.08) 0px 0px 0px 9999px inset',
        'rgba(255, 6, 6, 0.32) 0px 0px 0px 9999px inset',
    ]);
    assert.equal(await evaluate(`getComputedStyle(${shown('wk','e1')}).filter`), 'none');
    console.log('PASS check pulses only on the king square and stays static with reduced motion');

    await evaluate('__server=__mate(); __login(); __renderGame()');
    await waitFor('__state().latestPly===4 && document.querySelector("[data-chess-board]")');
    const matedKing = boardResult('White: Checkmate');
    const winningKing = boardResult('Black: Winner');
    await waitFor(`${matedKing} && ${winningKing}`);
    assert.equal(await evaluate(`${checkedCell}.getAnimations().length`), 0, 'checkmate only plays the result animation');
    assert.equal(await evaluate(`${matedKing}.querySelector('img').getAttribute('src')`), '/svg/game-checkmate-icon.svg');
    assert.equal(await evaluate(`getComputedStyle(${matedKing}.querySelector('img')).filter`), 'brightness(0) invert(1)');
    assert.equal(await evaluate(`getComputedStyle(${winningKing}.querySelector('img')).filter`), 'brightness(0) invert(1)');
    const [pill, circle] = await evaluate(`(() => {
        const result = ${winningKing};
        const label = result.querySelector('span');
        const badge = label.parentElement;
        const icon = result.querySelector('img');
        const square = result.getBoundingClientRect();
        const animations = result.getAnimations({subtree:true});
        return [.4, 1].map(progress => {
            for (const animation of animations) {
                animation.pause();
                animation.currentTime = animation.effect.getTiming().duration * progress;
            }
            const { x, y, width, height } = badge.getBoundingClientRect();
            const glyph = icon.getBoundingClientRect();
            return { x: x + width / 2, y: y + height / 2, width, height,
                squareRight: square.right, squareTop: square.top, glyphTop: glyph.top,
                squareCenterX: square.x + square.width / 2, squareCenterY: square.y + square.height / 2,
                glyphX: glyph.x + glyph.width / 2, glyphY: glyph.y + glyph.height / 2,
                textOpacity: getComputedStyle(label).opacity, color: getComputedStyle(badge).backgroundColor };
        });
    })()`);
    assert.ok(pill.width > pill.height && Math.abs(circle.width - circle.height) < 1);
    assert.ok(Math.abs(pill.x - circle.x) < 1 && Math.abs(pill.y - circle.y) < 1);
    assert.ok(Math.abs(pill.glyphX - pill.squareCenterX) < 1 && Math.abs(pill.glyphY - pill.squareCenterY) < 1);
    assert.ok(Math.abs(circle.glyphX - circle.x) < 1 && Math.abs(circle.glyphY - circle.y) < 1);
    assert.ok(Math.abs(circle.x - circle.squareRight) < 1 && Math.abs(circle.y - circle.squareTop) < 1);
    assert.ok(pill.glyphTop > pill.y + pill.height / 2);
    assert.deepEqual([pill.textOpacity, circle.textOpacity, pill.color, circle.color], ['1', '0', 'rgb(255, 255, 255)', 'rgb(132, 185, 78)']);
    await evaluate('__sounds=[]');
    await key('ArrowDown'); await ply(0);
    await key('ArrowUp'); await ply(4);
    await key('ArrowLeft'); await ply(3);
    await waitFor(`!${matedKing} && !${winningKing}`);
    await key('ArrowRight'); await ply(4);
    await waitFor(`${matedKing}?.getAnimations({subtree:true}).some(animation => animation.playState === 'running')`);
    assert.deepEqual(await evaluate('__sounds'),Array(4).fill('/chess-sounds/move-check.mp3'));
    await key('ArrowUp'); await ply(4);
    assert.equal(await evaluate('__sounds.length'),4,'navigation at the boundary is silent');
    assert.equal(await evaluate(resultOpen),false);
    console.log('PASS checkmate animation replays only at the final position and arrows never replay game-end sound');

    await key('ArrowLeft'); await ply(3);
    await clickMove('bq', 'd8', 'h4');
    await waitFor(`!__state().variation && ${matedKing} && ${winningKing}`);
    assert.equal(await active(), '2. Black: Qh4#');

    await key('ArrowDown'); await ply(0);
    await clickMove('wp', 'f2', 'f4'); await ply(1);
    await clickMove('bp', 'e7', 'e5'); await ply(2);
    await clickMove('wp', 'g2', 'g4'); await ply(3);
    await clickMove('bq', 'd8', 'h4');
    await waitFor(`__state().variation?.cursor === 4 && ${matedKing} && !${winningKing}`);
    assert.equal(await evaluate(`${checkedCell}.getAnimations().length`), 0);
    assert.equal(await evaluate(`getComputedStyle(${matedKing}.firstElementChild).backgroundColor`), 'rgb(223, 48, 53)');
    assert.ok(await evaluate(`${matedKing}.firstElementChild.getAnimations().length`));
    assert.equal(await evaluate(resultOpen), false);
    await key('ArrowLeft'); await ply(3);
    await waitFor(`!${matedKing} && !${winningKing}`);
    await key('ArrowRight'); await ply(4);
    await waitFor(`${matedKing} && !${winningKing}`);
    await click('2. Black: Qh4#');
    await waitFor(`!__state().variation && ${matedKing} && ${winningKing}`);
    console.log('PASS analysis mate animates only the losing king and keeps the recorded result intact');

    await evaluate('__server=__mate(true); __login("222222222222222222222222"); __renderGame()');
    await waitFor(`__state().isActive && __state().latestPly === 3 && ${shown('bq','d8')}`);
    await evaluate('__sounds=[]; __moves=[]');
    await clickMove('bq', 'd8', 'h4');
    await waitFor(`__moves.length === 1 && ${matedKing} && ${winningKing}`);
    assert.equal(await evaluate(`${checkedCell}.getAnimations().length`), 0);
    assert.equal(await evaluate(resultOpen), false);
    assert.deepEqual(await evaluate('__sounds'), ['/chess-sounds/game-end.mp3']);
    await evaluate(`window.__mateAnimation = ${matedKing}.firstElementChild.getAnimations()[0]; __update(__mate())`);
    await ply(4);
    await evaluate('__moves[0].resolve({game:__mate(),gameStatus:"checkmate"})');
    await waitFor('!__state().isMovePending && !__state().isActive');
    assert.ok(await evaluate(`__mateAnimation && __mateAnimation === ${matedKing}.firstElementChild.getAnimations()[0]`));
    assert.deepEqual(await evaluate('__sounds'), ['/chess-sounds/game-end.mp3']);
    await waitFor(resultOpen);
    console.log('PASS local mate skips the check pulse and keeps one animation and sound through socket and HTTP confirmation');

    await evaluate('__server=__fixture(2); __login(); __renderGame()');
    await waitFor('__state().gameId==="aaaaaaaaaaaaaaaaaaaaaaaa" && __state().isActive && document.querySelector("[data-chess-board]")'); await ply(2);
    await evaluate('__sounds=[]; __update(__fixture(3,{status:"finished",finishedReason:"resignation",winner:"white"}))');
    const resignedKing = boardResult('Black: Resign');
    await waitFor(`${resignedKing} && Number(getComputedStyle(${resignedKing}.firstElementChild).opacity) >= .75`);
    assert.equal(await evaluate(`${resignedKing}.querySelector('img').getAttribute('src')`), '/svg/resign-icon.svg');
    assert.equal(await evaluate(`getComputedStyle(${resignedKing}.querySelector('img')).filter`), 'brightness(0) invert(1)');
    assert.equal(await evaluate(resultOpen),false,'the modal waits for the board animation');
    await waitFor(resultOpen);
    await waitFor(`Number(getComputedStyle(${resignedKing}.firstElementChild).opacity) === 0`);
    assert.ok(await evaluate(`(() => {
        const square = ${resignedKing}.getBoundingClientRect();
        const badge = ${resignedKing}.querySelector('span').parentElement.getBoundingClientRect();
        return badge.width < square.width * .4 && badge.right > square.right &&
            Math.abs(badge.top + badge.height / 2 - square.top) < 1;
    })()`),'the flag is centered on the upper-right corner even on the first row');
    assert.deepEqual(await evaluate('__sounds'),['/chess-sounds/game-end.mp3']);
    await click('Close game result');
    await waitFor(`!${resultOpen}`);
    await key('ArrowDown'); await key('ArrowUp'); await ply(3);
    assert.equal(await evaluate(resultOpen),false);
    await evaluate('__reconnect()');
    await pause(80);
    assert.equal(await evaluate(resultOpen),false);
    await evaluate('__sounds=[]; __renderGame()');
    await waitFor('document.querySelector("[data-chess-board]") && !__state().isActive');
    await pause(60);
    assert.equal(await evaluate(resultOpen),false,'reopening a completed game never shows the result');
    assert.deepEqual(await evaluate('__sounds'),[],'reopening a completed game is silent');
    console.log('PASS result appears once for live participant completion, never on rewind, reconnect or finished-game entry');

    await evaluate('__server=__fixture(2); __renderGame()');
    await waitFor('__state().isActive && document.querySelector("[data-chess-board]")'); await ply(2);
    await evaluate('__update(__fixture(2,{status:"finished",finishedReason:"timeout",winner:"black"}))');
    const timedOutKing = boardResult('White: Timeout');
    const timeoutWinner = boardResult('Black: Winner');
    await waitFor(`${timedOutKing}?.querySelector('img')?.naturalWidth > 0 && ${timeoutWinner}`);
    assert.equal(await evaluate(`${timedOutKing}.querySelector('img').getAttribute('src')`), '/svg/game-timeout-icon.svg');
    await waitFor(`${timedOutKing}.getAnimations({subtree:true}).some(animation => animation.playState === 'running')`);
    assert.equal(await evaluate(resultOpen), false, 'the timeout modal waits for the board animation');
    await waitFor(resultOpen);
    await evaluate('__renderGame()');
    await waitFor(`${timedOutKing} && ${timeoutWinner}`);
    assert.equal(await evaluate(resultOpen), false, 'replays show the timeout on the board');
    console.log('PASS timeout animates both kings and delays the live result dialog');

    await evaluate('__server=__fixture(2); __renderGame()');
    await waitFor('__state().isActive && document.querySelector("[data-chess-board]")'); await ply(2);
    await evaluate('__sounds=[]; __server=__fixture(3,{status:"finished",finishedReason:"resignation"}); __renderGame()');
    await waitFor('!__state().isActive && document.querySelector("[data-chess-board]")');
    assert.equal(await evaluate(resultOpen),false,'cached active state must not turn replay entry into live completion');
    assert.deepEqual(await evaluate('__sounds'),[]);

    await evaluate('__server=__fixture(2); __renderGame()');
    await waitFor('__state().isActive && document.querySelector("[data-chess-board]")');
    await key('ArrowLeft'); await ply(1);
    await evaluate('__update(__fixture(3,{status:"finished",finishedReason:"resignation"}))');
    await key('ArrowUp'); await ply(3);
    assert.equal(await evaluate(resultOpen),false,'completion while viewing history must not appear on return');
    await evaluate('__server=__fixture(2); __login("333333333333333333333333"); __renderGame()');
    await waitFor('__state().isActive && document.querySelector("[data-chess-board]")');
    await evaluate('__update(__fixture(3,{status:"finished",finishedReason:"resignation"}))');
    await waitFor('!__state().isActive');
    await waitFor(resultOpen);
    await click('Close game result');
    await key('ArrowLeft'); await ply(2);
    await key('ArrowRight'); await ply(3);
    await evaluate('__reconnect()');
    await pause(80);
    assert.equal(await evaluate(resultOpen),false,'spectator result appears only once');
    await evaluate('__renderGame()');
    await waitFor('!__state().isActive && document.querySelector("[data-chess-board]")');
    assert.equal(await evaluate(resultOpen),false,'entering a finished game as a spectator keeps the result hidden');
    console.log('PASS replay entry and completion in history keep result hidden; live spectators see it once');

    await evaluate('__server=__fixture(2,{status:"finished",finishedReason:"resignation"}); __renderGame()');
    await waitFor('__state().latestPly===2 && !__state().isActive && document.querySelector("[data-chess-board]")');
    await click('1. White: e4'); await ply(1);
    const analysisRequests = await evaluate('__moves.length');
    const recorded = await evaluate('JSON.stringify({pieces:__state().pieces,moves:__state().moves,history:__state().positionHistory,turn:__state().currentTurn})');
    const recordedRows = await evaluate(`document.querySelectorAll('[aria-label*=". White:"], [aria-label*=". Black:"]').length`);
    assert.deepEqual(await highlightedPlayer(),['black']);
    const localDrag = await dragStart('bp','c7','c5'); await dragEnd(localDrag);
    await waitFor('__state().variation?.rootPly===1'); await ply(2);
    assert.equal(await active(),'1. White: e4');
    assert.deepEqual(await highlightedPlayer(),['white']);
    await clickMove('wn','g1','f3'); await ply(3);
    assert.equal(await active(),'1. White: e4');
    assert.deepEqual(await highlightedPlayer(),['black']);
    assert.deepEqual(await highlights(),['f3','g1']);
    assert.equal(await evaluate('__moves.length'),analysisRequests);
    assert.equal(await evaluate(`document.querySelectorAll('[aria-label*=". White:"], [aria-label*=". Black:"]').length`),recordedRows);
    assert.equal(await evaluate('JSON.stringify({pieces:__state().pieces,moves:__state().moves,history:__state().positionHistory,turn:__state().currentTurn})'),recorded);
    await key('ArrowLeft'); await ply(2);
    assert.ok(await evaluate(`Boolean(${shown('wn','g1')})`));
    await key('ArrowRight'); await ply(3);
    await key('ArrowDown'); await ply(0);
    assert.ok(await evaluate(`Boolean(${shown('wp','e2')})`));
    assert.equal(await active(),'1. White: e4');
    await key('ArrowUp'); await ply(3);
    assert.ok(await evaluate(`Boolean(${shown('bp','c5')})`));
    await key('ArrowLeft'); await ply(2);
    await clickMove('wp','d2','d4'); await ply(3);
    assert.ok(await evaluate(`Boolean(${shown('wn','g1')})`),'new continuation replaces the discarded local future');
    await click('1. White: e4'); await ply(1);
    assert.equal(await evaluate('__state().variation'),null);
    assert.ok(await evaluate(`Boolean(${shown('bp','c7')})`));
    assert.ok(await evaluate(`Boolean(${shown('bp','e7')})`));
    assert.deepEqual(await highlightedPlayer(),['black']);
    console.log('PASS local drag/click moves for both sides, pinned root, navigation, replace continuation and same-move reset without API or new sidebar rows');

    await click('Initial position'); await ply(0);
    await clickMove('wp','e2','e4'); await ply(1);
    assert.equal(await evaluate('__state().variation'), null);
    assert.equal(await active(), '1. White: e4');
    await dragEnd(await dragStart('bp','e7','e5')); await ply(2);
    assert.equal(await evaluate('__state().variation'), null);
    assert.equal(await active(), '1. Black: e5');
    await click('Initial position'); await ply(0);
    await clickMove('wp','d2','d4'); await ply(1);
    assert.equal(await evaluate('__state().variation.rootPly'),0);
    assert.equal(await active(),null);
    await evaluate(`[...document.querySelectorAll('button')].find(el=>el.textContent==='Return to recorded position').click()`);
    await ply(0);
    assert.equal(await evaluate('__state().variation'),null);
    assert.ok(await evaluate(`Boolean(${shown('wp','e2')})`));

    await evaluate(`__server=__fixture(2,{status:'finished',finishedReason:'resignation',
        positionHistory:['8/P7/7k/8/8/8/8/4K3 b - -','8/P7/7k/8/8/8/8/4K3 w - -'],
        pieces:[{id:'wk',piece:'wk',square:'e1'},{id:'bk',piece:'bk',square:'h6'},{id:'promotion',piece:'wp',square:'a7'}]}); __renderGame()`);
    await waitFor(`Boolean(${shown('wp','a7')})`); await ply(2);
    await clickMove('wp','a7','a8');
    await waitFor(`document.querySelector('[class*="promotion"] button')`);
    await evaluate(`(() => {const el=document.querySelector('[class*="promotion"] button'); window.__oldLocalPromotion=el[Object.keys(el).find(k=>k.startsWith('__reactProps'))].onClick;})()`);
    await click('1. White: e4'); await click('1. Black: e5'); await ply(2);
    await evaluate('__oldLocalPromotion()');
    assert.equal(await evaluate('__state().variation'),null);
    await clickMove('wp','a7','a8');
    await waitFor(`document.querySelector('[class*="promotion"] button')`);
    await evaluate(`document.querySelector('[class*="promotion"] img[alt="wn"]').closest('button').click()`);
    await ply(3);
    assert.ok(await evaluate(`Boolean(${shown('wn','a8')})`));
    await clickMove('bk', 'h6', 'g6');
    await dragEnd(await dragStart('bk', 'h6', 'g6'));
    assert.equal(await evaluate('__state().variation.cursor'), 3);
    assert.ok(await evaluate(`Boolean(${shown('bk','h6')})`));
    assert.equal(await active(),'1. Black: e5');
    assert.equal(await evaluate('__moves.length'),analysisRequests);
    await click('1. Black: e5'); await ply(2);
    assert.ok(await evaluate(`Boolean(${shown('wp','a7')})`));
    console.log('PASS analysis from initial/final positions, local underpromotion and cancelled promotion callbacks');

    await evaluate('__server=__fixture(2); __login(); __renderGame()');
    await waitFor('__state().isActive && __state().latestPly===2 && document.querySelector("[data-chess-board]")');
    await click('1. White: e4'); await ply(1);
    await clickMove('bp','c7','c5'); await ply(1);
    assert.equal(await evaluate('__state().variation'),null,'active games cannot start local analysis');
    await evaluate('__sounds=[]; __update(__fixture(3)); __reconnect()');
    await waitFor('__state().latestPly===3');
    assert.equal(await evaluate('__state().variation'),null);
    assert.ok(await evaluate(`Boolean(${shown('bp','c7')})`));
    assert.ok(await evaluate(`Boolean(${shown('wn','g1')})`));
    assert.deepEqual(await highlightedPlayer(),['black'],'historical turn remains visible');
    await evaluate('__update(__fixture(3,{status:"finished",finishedReason:"resignation"}))');
    await pause(60);
    assert.equal(await evaluate(resultOpen),false);
    assert.deepEqual(await evaluate('__sounds'),[]);
    await click('1. White: e4'); await ply(1);
    await click('Latest position'); await ply(3);
    assert.ok(await evaluate(`Boolean(${shown('wn','f3')})`));
    assert.equal(await evaluate('__moves.length'),analysisRequests);
    console.log('PASS active history blocks local moves through reconnect and completion, and returning restores the newest recorded board');

    await evaluate('__server=__fixture(2,{status:"finished",finishedReason:"resignation"}); __login("222222222222222222222222"); __renderGame()');
    await waitFor('__state().latestPly===2 && !__state().isActive && document.querySelector("[data-chess-board]")');
    assert.equal(await evaluate(`document.querySelector('[data-row="0"][data-col="0"]').dataset.square`),'h1');
    assert.deepEqual(await highlightedPlayer(),['white']);
    await verifyBoardArrows(true);
    const oppositeSide = await dragStart('wn','g1','f3'); await dragEnd(oppositeSide); await ply(3);
    assert.equal(await active(),'1. Black: e5');
    assert.deepEqual(await highlightedPlayer(),['black']);
    assert.equal(await evaluate('__moves.length'),analysisRequests);
    await click('1. Black: e5'); await ply(2);
    assert.ok(await evaluate(`Boolean(${shown('wn','g1')})`));
    console.log('PASS a black participant can analyze white moves by drag on the flipped board');
    await evaluate('__server=__fixture(3,{status:"finished",finishedReason:"resignation"}); __login(); __renderGame()');
    await waitFor('__state().latestPly===3 && !__state().isActive && document.querySelector("[data-chess-board]")');

    await command('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await click('1. White: e4'); await ply(1);
    assert.equal(await evaluate('document.documentElement.scrollWidth <= window.innerWidth'),true);
    await writeFile('/private/tmp/chesshub-move-navigation-mobile.png',Buffer.from((await command('Page.captureScreenshot',{format:'png'})).data,'base64'));
    assert.deepEqual(errors,[]);
    await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    assert.equal(await evaluate(`getComputedStyle(${shown('wp','e4')}).transitionDuration`),'0s');
    console.log('PASS mobile 390px layout, reduced motion, no runtime exceptions');

    await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
    await evaluate(`__server=__fixture(2,{status:'finished',finishedReason:'checkmate',winner:'black',pieces:[
        {id:'wk',piece:'wk',square:'h8'}, {id:'bk',piece:'bk',square:'f7'}, {id:'bq',piece:'bq',square:'g7'}
    ]}); __renderGame()`);
    await waitFor('__state().gameStatus === "checkmate" && document.querySelector("[data-chess-board]")');
    await key('ArrowUp');
    await waitFor(`${matedKing} && ${shown('wk','h8')}`);
    const [labelFits, cornerAligned] = await evaluate(`(() => {
        const result = ${matedKing};
        const square = result.getBoundingClientRect();
        const badge = result.querySelector('span').parentElement;
        const icon = result.querySelector('img');
        const animations = result.getAnimations({subtree:true});
        return [.4, 1].map(progress => {
            for (const animation of animations) {
                animation.pause();
                animation.currentTime = animation.effect.getTiming().duration * progress;
            }
            const { x, y, width, height, right } = badge.getBoundingClientRect();
            const glyph = icon.getBoundingClientRect();
            return progress === .4
                ? right <= window.innerWidth + 1 && document.documentElement.scrollWidth <= window.innerWidth &&
                    Math.abs(y + height / 2 - square.top) < 1 &&
                    Math.abs(glyph.x + glyph.width / 2 - (square.x + square.width / 2)) < 1 &&
                    Math.abs(glyph.y + glyph.height / 2 - (square.y + square.height / 2)) < 1
                : Math.abs(x + width / 2 - square.right) < 1 && Math.abs(y + height / 2 - square.top) < 1;
        });
    })()`);
    assert.ok(labelFits && cornerAligned, 'the h8 label fits on mobile with a centered icon and a badge at the corner');

    await command('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    assert.ok(await evaluate(`(() => {
        const result = ${matedKing};
        const badge = result.querySelector('span').parentElement;
        for (const animation of result.getAnimations({subtree:true})) {
            animation.currentTime = animation.effect.getTiming().duration * .4;
        }
        const avatar = document.querySelector('section[class*="userCard"] img[alt$=" Avatar"]');
        const a = avatar.getBoundingClientRect();
        const b = badge.getBoundingClientRect();
        // Board overlays normally ignore pointer events. Enable hit testing just for the overlap.
        badge.style.pointerEvents = 'auto';
        const stack = document.elementsFromPoint((a.left + b.right) / 2, (a.top + b.bottom) / 2);
        badge.style.pointerEvents = '';
        return stack.includes(badge) && stack.indexOf(badge) < stack.indexOf(avatar);
    })()`), 'the checkmate badge paints above the player avatar');
    await verifyAnnotationStyle();
    await verifySquareHoverModes();
    await verifyAnnotationClearModes();
    await verifyPremoves();
    await verifyAppearanceRetry();
    assert.deepEqual(errors,[]);
} finally {
    await command('Page.close');
    ws.close();
}
