const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadWithReact(react, globals = {}) {
  react.forwardRef ??= fn => fn;
  react.Children ??= { count: value => value == null ? 0 : Array.isArray(value) ? value.length : 1 };
  const context = { window: {}, React: react, ...globals };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', '_ds_bundle.js'), 'utf8'), context);
  return context.window.KaiDesignSystemV4_3b9cf5;
}
const createElement = (type, props, ...children) => ({ type, props: { ...props, children } });
function find(node, predicate) {
  if (!node) return null;
  if (Array.isArray(node)) return node.map(item => find(item, predicate)).find(Boolean) ?? null;
  if (predicate(node)) return node;
  return find(node.props?.children, predicate);
}

function statefulReact(hooks = {}) {
  const states = [], refs = [];
  let stateIndex, refIndex;
  return {
    react: {
      createElement,
      useState(initial) {
        const index = stateIndex++;
        if (!(index in states)) states[index] = initial;
        return [states[index], value => { states[index] = value; }];
      },
      useRef(initial) {
        const index = refIndex++;
        return refs[index] ??= { current: initial };
      },
      ...hooks,
    },
    render(component, props) {
      stateIndex = refIndex = 0;
      return component(props);
    },
  };
}

test('ConfirmAction blocks confirmation if it becomes disabled while open', async () => {
  let effect, confirmed = 0, triggerFocused = 0, cancelFocused = 0, finish;
  const { react, render } = statefulReact({ useId: () => 'confirm', useEffect: fn => { effect = fn; } });
  const ds = loadWithReact(react);
  const props = {
    triggerLabel: '打开', confirmLabel: '确认', cancelLabel: '取消',
    onConfirm: () => { confirmed++; return new Promise(resolve => { finish = resolve; }); },
  };
  const button = (tree, label) => find(tree, node => node.props?.children?.[0] === label);
  function show(disabled) {
    const tree = render(ds.ConfirmAction, { ...props, disabled });
    button(tree, '打开').props.ref.current = { focus: () => { triggerFocused++; } };
    const cancel = button(tree, '取消');
    if (cancel) cancel.props.ref.current = { focus: () => { cancelFocused++; } };
    effect();
    return tree;
  }

  button(show(false), '打开').props.onClick();
  assert.equal(button(show(false), '确认').props.disabled, false);
  assert.equal(cancelFocused, 1);
  const disabled = show(true);
  assert.equal(button(disabled, '确认').props.disabled, true);
  await button(disabled, '确认').props.onClick();
  assert.equal(confirmed, 0);
  assert.equal(button(disabled, '取消').props.disabled, false);
  button(disabled, '取消').props.onClick();
  assert.equal(button(show(true), '确认'), null);
  assert.equal(triggerFocused, 0);

  button(show(false), '打开').props.onClick();
  const open = show(false);
  const pending = button(open, '确认').props.onClick();
  await button(open, '确认').props.onClick();
  assert.equal(confirmed, 1);
  assert.equal(button(show(false), '取消').props.disabled, true);
  finish();
  await pending;
  assert.equal(button(show(false), '确认'), null);
  assert.equal(triggerFocused, 1);
});

test('FocusInput joins visible and caller-provided labels, descriptions and input styles', () => {
  const react = { createElement, useState: () => [false, () => {}], useRef: () => ({ current: false }), useId: () => 'focus' };
  const ds = loadWithReact(react);
  const tree = ds.FocusInput({
    eyebrow: '重点', prompt: '写一件事', hint: '按回车',
    'aria-labelledby': 'outside-label', 'aria-describedby': 'outside-hint',
    className: 'custom', style: { maxWidth: 360, width: '100%' },
  });
  const input = find(tree, node => node.type === 'input');
  const [externalLabel, ...labelIds] = input.props['aria-labelledby'].split(' ');
  const [externalHint, hintId] = input.props['aria-describedby'].split(' ');
  assert.equal(externalLabel, 'outside-label');
  assert.equal(externalHint, 'outside-hint');
  assert.deepEqual(labelIds.map(id => find(tree, node => node.props?.id === id).props.children[0]), ['重点', '写一件事']);
  assert.equal(find(tree, node => node.props?.id === hintId).props.children[0], '按回车');
  assert.equal(input.props.className, 'kai-focus-input custom');
  assert.equal(input.props.style.display, 'block');
  assert.equal(input.props.style.maxWidth, 360);
  assert.equal(input.props.style.width, '100%');

  const named = find(ds.FocusInput({ 'aria-label': '自定义名称' }), node => node.type === 'input');
  assert.equal(named.props['aria-label'], '自定义名称');
  assert.equal(named.props['aria-labelledby'], undefined);
  assert.equal(named.props['aria-describedby'], hintId);
});

test('FocusInput preserves IME selection and respects caller key handling', () => {
  const react = { createElement, useState: () => [false, () => {}], useRef: () => ({ current: false }), useId: () => 'focus' };
  const ds = loadWithReact(react);
  let confirmed = 0;
  let callerKeys = 0;
  const input = find(ds.FocusInput({ onConfirm: () => confirmed++, onKeyDown: () => callerKeys++ }), node => node.type === 'input');
  input.props.onCompositionStart({});
  input.props.onKeyDown({ key: 'Enter', keyCode: 13 });
  assert.equal(confirmed, 0);
  input.props.onCompositionEnd({});
  input.props.onKeyDown({ key: 'Enter', nativeEvent: { isComposing: true }, keyCode: 13 });
  input.props.onKeyDown({ key: 'Enter', keyCode: 229 });
  assert.equal(confirmed, 0);
  input.props.onKeyDown({ key: 'Enter', nativeEvent: { isComposing: false }, keyCode: 13, defaultPrevented: false });
  assert.equal(confirmed, 1);
  assert.equal(callerKeys, 4);
  const guarded = find(ds.FocusInput({ onConfirm: () => confirmed++, onKeyDown: e => { e.defaultPrevented = true; } }), node => node.type === 'input');
  guarded.props.onKeyDown({ key: 'Enter', nativeEvent: { isComposing: false }, keyCode: 13, defaultPrevented: false });
  assert.equal(confirmed, 1);
});

test('StreamViewport preserves reading while overflowing and resumes following when resized to fit', () => {
  let scrollHeight = 1000;
  let scrollTop = 800;
  let clientHeight = 200;
  const node = {
    firstElementChild: {},
    get clientHeight() { return clientHeight; },
    get scrollHeight() { return scrollHeight; },
    get scrollTop() { return scrollTop; },
    set scrollTop(value) { scrollTop = Math.min(value, Math.max(0, scrollHeight - clientHeight)); },
  };
  let layout, observe, resize, disconnected = false;
  const observed = [];
  class ResizeObserver {
    constructor(fn) { resize = fn; }
    observe(target) { observed.push(target); }
    disconnect() { disconnected = true; }
  }
  const { react, render } = statefulReact({
    useCallback: fn => fn,
    useLayoutEffect: fn => { layout = fn; },
    useEffect: fn => { observe = fn; },
  });
  const ds = loadWithReact(react, { ResizeObserver });
  const show = updateKey => render(ds.StreamViewport, { updateKey, children: 'content' });
  const jump = tree => find(tree, item => item.props?.className === 'kai-stream-jump');
  const view = show(1);
  const viewport = find(view, item => item.props?.className === 'kai-stream-viewport');
  viewport.props.ref.current = node;
  layout();
  const cleanup = observe();
  assert.deepEqual(observed, [node, node.firstElementChild]);
  scrollTop = 300;
  viewport.props.onScroll();
  assert.ok(jump(show(1)));

  scrollHeight = 1200;
  show(2);
  layout();
  resize();
  assert.equal(scrollTop, 300);
  assert.ok(jump(show(2)));

  clientHeight = 880;
  resize();
  assert.equal(scrollTop, 300);
  assert.ok(jump(show(2)));

  clientHeight = 1200;
  scrollTop = 0;
  resize();
  assert.equal(jump(show(2)), null);
  scrollHeight = 1500;
  resize();
  assert.equal(scrollTop, 300);
  assert.equal(jump(show(2)), null);
  cleanup();
  assert.equal(disconnected, true);
});

test('ProcessDisclosure keeps details under user control and exposes recovery on failure', () => {
  const react = { createElement, useState: () => [false, () => {}], useId: () => 'detail-1' };
  const ds = loadWithReact(react);
  const tree = ds.ProcessDisclosure({ status: 'error', title: '整理资料', children: '失败的步骤', onRetry: () => {} });
  const toggle = find(tree, node => node.type === 'button' && node.props?.['aria-controls'] === 'detail-1');
  const detail = find(tree, node => node.props?.id === 'detail-1');
  const retry = find(tree, node => typeof node.type === 'function' && typeof node.props?.onClick === 'function');
  assert.equal(toggle.props['aria-expanded'], false);
  assert.equal(detail.props.hidden, true);
  assert.ok(retry, 'retry remains visible when details are closed');
});

test('ProcessDisclosure announces running outside its busy region', () => {
  const ds = loadWithReact({ createElement, useState: () => [false], useId: () => 'detail-1' });
  const tree = ds.ProcessDisclosure({ status: 'running', title: '整理资料', children: '正在索引' });
  const status = find(tree, node => node.props?.role === 'status');
  const busy = find(tree, node => node.props?.['aria-busy'] === true);
  assert.equal(status.props.children[0], '正在处理……');
  assert.ok(busy);
  assert.equal(find(busy, node => node === status), null);
});

test('SegmentedControl falls back as uncontrolled options arrive, become disabled or disappear', () => {
  const { react, render } = statefulReact();
  const ds = loadWithReact(react);
  const show = options => render(ds.SegmentedControl, { label: '范围', options });
  const pressed = tree => find(tree, node => node.type === 'button' && node.props['aria-pressed']);
  const a = { value: 'a', label: 'A' }, b = { value: 'b', label: 'B' };
  assert.equal(pressed(show([])), null);
  assert.equal(pressed(show([a])).props.children[0], 'A');

  const withBoth = show([a, b]);
  find(withBoth, node => node.type === 'button' && node.props.children[0] === 'B').props.onClick();
  assert.equal(pressed(show([a, b])).props.children[0], 'B');
  assert.equal(pressed(show([a, { ...b, disabled: true }])).props.children[0], 'A');
  assert.equal(pressed(show([a])).props.children[0], 'A');
  assert.equal(pressed(show([{ ...a, disabled: true }])), null);
});
