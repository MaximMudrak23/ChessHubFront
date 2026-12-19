import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build, resolveConfig } from 'vite';
import { resolveApiOrigin } from '../src/api/apiOrigin.ts';

test('API origins are normalized and limited to HTTP(S) hosts', () => {
    assert.equal(resolveApiOrigin('  https://api.example.test:8443/  '), 'https://api.example.test:8443');
    assert.equal(resolveApiOrigin(undefined), 'http://localhost:3000');
    for (const url of ['ftp://api.example.test', 'https://api.example.test/path', 'https://name@api.example.test']) {
        assert.throws(() => resolveApiOrigin(url), /VITE_API_URL/);
    }
});

test('the production build and preview use the same policy with the configured HTTPS and WSS origins', async t => {
    const oldOrigin = process.env.VITE_API_URL;
    t.after(() => {
        if (oldOrigin === undefined) delete process.env.VITE_API_URL;
        else process.env.VITE_API_URL = oldOrigin;
    });
    process.env.VITE_API_URL = 'https://api.example.test';
    const options = { logLevel: 'silent', build: { write: false } };
    const [result, config] = await Promise.all([build(options), resolveConfig(options, 'build')]);
    const pages = result.output.find(asset => asset.fileName === '_headers');
    const policy = config.preview.headers['Content-Security-Policy'];
    assert.equal(pages.source.split('\n')[0], '/*');
    assert.ok(pages.source.includes(`  Content-Security-Policy: ${policy}\n`));
    assert.ok(policy.includes("script-src 'self'"));
    assert.doesNotMatch(policy, /unsafe-eval|unsafe-inline/);
    assert.ok(policy.includes("connect-src 'self' https://api.example.test wss://api.example.test"));
    assert.ok(policy.includes("frame-ancestors 'none'"));
    const steamSources = policy.split('; ').flatMap(directive => {
        const [name, ...sources] = directive.split(' ');
        return sources.filter(source => source.includes('steamstatic.com')).map(source => [name, source]);
    });
    assert.deepEqual(steamSources, [
        ['img-src', 'https://shared.fastly.steamstatic.com/community_assets/images/items/251110/6e7e7168dc57947b87333038e60b397af824b0bf.png'],
    ]);
});
