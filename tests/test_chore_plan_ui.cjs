const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('assets/chores_ui.html', 'utf8');
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];

function setup({ plans = {}, failures = {}, hash = 'chores', chores = [], states = [], delays = {} } = {}) {
  const elements = new Map();
  const calls = [];
  let interval;
  const getElementById = id => {
    if (!elements.has(id)) {
      elements.set(id, {
        id, textContent: '', innerHTML: '', value: '', disabled: false,
        style: {}, classList: { add() {}, remove() {}, toggle() {} },
      });
    }
    return elements.get(id);
  };
  const context = vm.createContext({
    document: { getElementById },
    location: { hash: '#' + hash },
    window: { addEventListener() {}, setInterval(callback) { interval = callback; } },
    fetch: async (url, opts) => {
      const path = url.replace('/api/v1/chores', '');
      calls.push({ path, method: opts.method, body: opts.body && JSON.parse(opts.body) });
      if (delays[path]) await delays[path];
      let status = failures[path] || 200;
      let data;
      if (opts.method === 'POST' && path === '/plans/generate') {
        const planDate = JSON.parse(opts.body).plan_date;
        if (status === 200) plans[planDate] = { plan_date: planDate, chores: [] };
        data = plans[planDate];
      } else if (path.startsWith('/plans/')) {
        data = plans[path.slice('/plans/'.length)];
        if (!data && status === 200) status = 404;
      } else if (path === '/people') {
        data = [];
      } else if (path === '/states') {
        data = states;
      } else if (path === '/chores') {
        data = chores;
      } else if (path === '/executions' || path === '/executions/bulk-next-due-date'
          || path === '/executions/next-executor' || path.startsWith('/chores/')) {
        data = { updated_count: 1 };
      } else {
        throw new Error('Unexpected request: ' + path);
      }
      return {
        ok: status >= 200 && status < 300,
        status,
        statusText: 'Request failed',
        json: async () => status === 200 ? { data } : { detail: 'Request failed' },
      };
    },
    console,
  });
  vm.runInContext(script, context);
  return {
    calls, plans, failures, get: getElementById,
    run: code => vm.runInContext(code, context),
    settle: () => new Promise(resolve => setImmediate(resolve)),
    tick: () => interval(),
  };
}

function dates() {
  const format = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return [format(today), format(tomorrow)];
}

const plan = plan_date => ({ plan_date, chores: [] });

test('initial load prefers today, falls back to tomorrow, and treats empty plans as existing', async () => {
  const [today, tomorrow] = dates();
  for (const [plans, expected] of [
    [{ [today]: plan(today), [tomorrow]: plan(tomorrow) }, 'Today'],
    [{ [tomorrow]: plan(tomorrow) }, 'Tomorrow'],
  ]) {
    const ui = setup({ plans });
    await ui.settle();
    assert.equal(ui.get('selected-plan-date-label').textContent, expected);
    assert.match(ui.get('chores-tbody').innerHTML, /No chores yet/);
    assert.equal(ui.calls.filter(call => call.method === 'POST').length, 0);
    assert.notEqual(ui.get('plan-create-dialog').style.display, '');
  }
});

test('missing initial plan requires a date choice; cancel does not create one', async () => {
  const [, tomorrow] = dates();
  const ui = setup();
  await ui.settle();
  assert.equal(ui.get('plan-create-dialog').style.display, '');
  assert.match(ui.get('plan-create-actions').innerHTML, /Today.*Tomorrow.*Cancel/);
  ui.run('cancelPlanCreation()');
  assert.equal(ui.get('selected-plan-date-label').textContent, 'No plan loaded');
  assert.equal(ui.get('refresh-plan-btn').disabled, true);
  assert.equal(ui.calls.filter(call => call.method === 'POST').length, 0);
  await ui.run('loadInitialPlan()');
  await ui.run("createMissingPlan('tomorrow')");
  assert.equal(ui.get('selected-plan-date-label').textContent, 'Tomorrow');
  assert.equal(ui.calls.find(call => call.method === 'POST').body.plan_date, tomorrow);
});

test('selection and failed creation preserve the loaded plan; explicit refresh targets it', async () => {
  const [today, tomorrow] = dates();
  const ui = setup({ plans: { [today]: plan(today), [tomorrow]: plan(tomorrow) } });
  await ui.settle();
  await ui.run(`loadChores('${tomorrow}')`);
  assert.equal(ui.get('selected-plan-date-label').textContent, 'Tomorrow');
  const other = '2035-02-20';
  await ui.run(`loadChores('${other}')`);
  assert.match(ui.get('plan-create-text').textContent, /2035-02-20/);
  ui.run('cancelPlanCreation()');
  assert.equal(ui.get('selected-plan-date-label').textContent, 'Tomorrow');
  await ui.run(`loadChores('${other}')`);
  ui.failures['/plans/generate'] = 500;
  await ui.run("createMissingPlan('selected')");
  assert.equal(ui.get('selected-plan-date-label').textContent, 'Tomorrow');
  assert.match(ui.get('chores-error').textContent, /Request failed/);
  delete ui.failures['/plans/generate'];
  await ui.run('refreshSelectedPlanDate()');
  assert.equal(ui.calls.filter(call => call.method === 'POST').at(-1).body.plan_date, tomorrow);
  assert.match(ui.get('chores-success').textContent, /refreshed/);
  ui.failures['/plans/generate'] = 500;
  await ui.run('refreshSelectedPlanDate()');
  assert.match(ui.get('chores-error').textContent, /Request failed/);
  assert.equal(ui.get('chores-success').textContent, '');
  ui.run("switchTab('management'); switchTab('chores')");
  await ui.settle();
  assert.equal(ui.get('selected-plan-date-label').textContent, 'Tomorrow');
});

test('arbitrary creation displays its date and relative labels follow local day changes', async () => {
  const [today] = dates();
  const ui = setup({ plans: { [today]: plan(today) } });
  await ui.settle();
  await ui.run("loadChores('2035-02-20')");
  await ui.run("createMissingPlan('selected')");
  assert.equal(ui.get('selected-plan-date-label').textContent, '2035-02-20');
  ui.run("getTodayIsoDate = () => '2035-02-19'; getTomorrowIsoDate = () => '2035-02-20'");
  ui.tick();
  assert.equal(ui.get('selected-plan-date-label').textContent, 'Tomorrow');
  ui.run("getTodayIsoDate = () => '2035-02-20'; getTomorrowIsoDate = () => '2035-02-21'");
  ui.tick();
  assert.equal(ui.get('selected-plan-date-label').textContent, 'Today');
});

test('an older lookup cannot overwrite a newer selection', async () => {
  const [today, tomorrow] = dates();
  let release;
  const delay = new Promise(resolve => { release = resolve; });
  const delays = {};
  const ui = setup({ plans: { [today]: plan(today), [tomorrow]: plan(tomorrow) }, delays });
  await ui.settle();
  delays['/plans/' + tomorrow] = delay;
  const oldRequest = ui.run(`loadChores('${tomorrow}')`);
  await ui.run(`loadChores('${today}')`);
  release();
  await oldRequest;
  assert.equal(ui.get('selected-plan-date-label').textContent, 'Today');
});

test('lookup errors are not mistaken for missing plans', async () => {
  const [today] = dates();
  const ui = setup({ failures: { ['/plans/' + today]: 500 } });
  await ui.settle();
  assert.match(ui.get('chores-error').textContent, /Request failed/);
  assert.notEqual(ui.get('plan-create-dialog').style.display, '');
  assert.equal(ui.calls.filter(call => call.method === 'POST').length, 0);
});

test('management loads chore definitions and current state without plan access', async () => {
  const ui = setup({
    hash: 'management',
    chores: [{ id: 1, name: 'Dishes', frequency_in_weeks: 1 }],
    states: [{ chore_id: 1, next_execution_date: '2035-02-20', fixed_executor_id: 2 }],
  });
  await ui.settle();
  assert.ok(ui.calls.some(call => call.path === '/chores'));
  assert.ok(ui.calls.some(call => call.path === '/states'));
  assert.ok(ui.calls.every(call => !call.path.startsWith('/plans/') && !call.path.startsWith('/summary')));
  assert.match(ui.get('mgmt-chores-tbody').innerHTML, /Dishes/);
  ui.run('showEditSchedule(1)');
  assert.equal(ui.get('sched-date-1').value, '2035-02-20');
  ui.get('sched-executor-1').value = '2';
  await ui.run('saveSchedule(1)');
  assert.equal(ui.calls.find(call => call.path === '/executions/next-executor').body.fixed_executor_id, 2);
  ui.get('edit-chore-name-1').value = 'Dishes';
  ui.get('edit-chore-freq-1').value = '2';
  ui.get('edit-chore-same-person-1').checked = false;
  await ui.run('saveChore(1)');
  assert.equal(ui.calls.find(call => call.path === '/chores/1').body.frequency_in_weeks, 2);
  const management = html.split('<div id="mgmt-chores"')[1].split('<!-- ============================================================ TAB 3')[0];
  assert.doesNotMatch(management, /plan-date-input|refreshSelectedPlanDate|Selected Plan Date/);
});

test('completion and bulk refresh retain the loaded date', async () => {
  const [today, tomorrow] = dates();
  const ui = setup({ plans: { [today]: plan(today), [tomorrow]: plan(tomorrow) } });
  await ui.settle();
  await ui.run('markDone(1, 2)');
  assert.equal(ui.calls.find(call => call.path === '/executions').body.plan_date, today);
  ui.run("pendingBulkRefresh = { updatedCount: 1, nextExecutionDate: '2035-02-20' }");
  await ui.run("handleBulkRefreshChoice('tomorrow')");
  assert.equal(ui.calls.filter(call => call.method === 'POST').at(-1).body.plan_date, tomorrow);
  assert.equal(ui.get('selected-plan-date-label').textContent, 'Today');
});
