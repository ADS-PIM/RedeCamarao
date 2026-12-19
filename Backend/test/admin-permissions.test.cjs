const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const jwt = require('jsonwebtoken');

Object.assign(process.env, {
    NODE_ENV: 'test', RATE_LIMIT_STORE: 'memory', JWT_ACCESS_SECRET: randomUUID(),
    DATABASE_URL: 'postgres://test:test@127.0.0.1:1/test',
});
const { connection } = require('../src/util/connection');
const { controllers } = require('../src/config/composition_root');
const app = require('../src/app').default;
const principal = randomUUID();
const moderator = randomUUID();
const justification = 'Revisão da equipe';
let server;

before(async context => {
    context.mock.method(connection, 'query', async (sql, [id]) => {
        assert.match(sql, /SELECT role FROM administrators WHERE id=\$1 AND active/);
        return { rows: [{ role: id === principal ? 'SUPER_ADMIN' : 'ADMIN' }] };
    });
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
});
after(async () => { server.close(); await connection.end(); });

async function send(id, method, path, body) {
    // A former administrator may still hold a token with the old role.
    const token = jwt.sign({ adminId: id, role: 'SUPER_ADMIN' }, process.env.JWT_ACCESS_SECRET);
    const result = await fetch('http://127.0.0.1:' + server.address().port + '/admin' + path, {
        method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    await result.text();
    return result.status;
}

test('somente o principal pode cadastrar moderadores e precisa justificar', async t => {
    const create = t.mock.method(controllers.adminController.createAdmin, 'execute', async () => null);
    const input = { name: 'Equipe', email: 'teste@example.com', password: 'senha-teste', justification };
    for (const path of ['/register', '/register/force']) {
        assert.equal(await send(moderator, 'POST', path, input), 403);
        assert.equal(await send(principal, 'POST', path, { ...input, role: 'SUPER_ADMIN' }), 403);
        assert.equal(await send(principal, 'POST', path, { ...input, justification: ' ' }), 400);
    }
    assert.equal(await send(principal, 'POST', '/register', input), 201);
    assert.equal(create.mock.callCount(), 1);
    assert.equal(create.mock.calls[0].arguments[0].role, 'ADMIN');
    assert.equal(create.mock.calls[0].arguments[1], principal);
});

test('um perfil não pode alterar acessos nem dados de terceiros', async t => {
    const update = t.mock.method(controllers.adminController.updateAdmin, 'execute', async () => {});
    const rename = { name: 'Novo nome' };
    assert.equal(await send(principal, 'PATCH', '/' + moderator, rename), 403);
    assert.equal(await send(moderator, 'PATCH', '/' + principal, rename), 403);
    assert.equal(await send(principal, 'PATCH', '/' + principal, { active: false }), 403);
    assert.equal(await send(moderator, 'PATCH', '/' + moderator, { role: 'SUPER_ADMIN' }), 403);
    assert.equal(await send(moderator, 'PATCH', '/' + moderator, { email: 'novo@example.com' }), 403);
    assert.equal(await send(moderator, 'PATCH', '/' + moderator, rename), 200);
    assert.equal(await send(principal, 'PATCH', '/' + principal, { email: 'novo@example.com' }), 200);
    assert.equal(update.mock.callCount(), 2);
});

test('gestão de acesso só altera a situação de um moderador com justificativa', async t => {
    const update = t.mock.method(controllers.adminController.updateAdmin, 'execute', async () => {});
    const path = '/moderation/team/';
    const change = { active: false, justification };
    assert.equal(await send(moderator, 'POST', path + principal, change), 403);
    assert.equal(await send(principal, 'POST', path + principal, change), 403);
    assert.equal(await send(principal, 'POST', path + moderator, { ...change, role: 'SUPER_ADMIN' }), 400);
    assert.equal(await send(principal, 'POST', path + moderator, { active: false }), 400);
    assert.equal(await send(principal, 'POST', path + moderator, change), 204);
    assert.equal(update.mock.callCount(), 1);
    assert.deepEqual(update.mock.calls[0].arguments[0], {
        id: moderator, data: { active: false }, audit: { actorId: principal, justification },
    });
});

test('a exclusão protege a conta principal e exige justificativa', async t => {
    const remove = t.mock.method(controllers.adminController.deleteAdmin, 'execute', async () => {});
    assert.equal(await send(moderator, 'DELETE', '/' + principal, { justification }), 403);
    assert.equal(await send(principal, 'DELETE', '/' + principal, { justification }), 403);
    assert.equal(await send(principal, 'DELETE', '/' + moderator, {}), 400);
    assert.equal(await send(principal, 'DELETE', '/' + moderator, { justification }), 200);
    assert.equal(remove.mock.callCount(), 1);
});
