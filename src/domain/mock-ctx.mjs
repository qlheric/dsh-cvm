// 插件单测基座：mock sessionProjections + systemPrompt（不跑慢 headless）
export function mockCtx() {
  const units = new Map();      // key -> { init, apply }
  const cells = new Map();      // sessionId -> { key: state }
  const variables = {};
  const sections = [];
  const warnings = [];
  const handlers = {};          // eventName -> handler（模拟 ctx.on）
  const guards = [];            // ctx.tools.guard 注册的同步拒绝器

  const sessionProjections = {
    register(def) { units.set(def.key, def); },
    stateOf(session, key) {
      const unit = units.get(key);
      if (!unit) return undefined;
      const sid = session?.id ?? session;
      let cell = cells.get(sid);
      if (!cell) { cell = {}; cells.set(sid, cell); }
      if (!(key in cell)) cell[key] = unit.init();
      return cell[key];
    },
    /** 测试驱动：把一个事件喂给所有已注册 unit（模拟 eager drive）。 */
    feed(session, event) {
      const sid = session?.id ?? session;
      for (const [key, unit] of units) {
        const prev = this.stateOf(session, key);
        const next = unit.apply(prev, event);
        if (next !== prev) {
          let cell = cells.get(sid);
          if (!cell) { cell = {}; cells.set(sid, cell); }
          cell[key] = next;
        }
      }
    },
    keys() { return [...units.keys()]; },
  };

  return {
    sessionProjections,
    tools: { guard(fn) { guards.push(fn); } },
    systemPrompt: {
      variable(name, provider) { variables[name] = provider; },
      section(opts) { sections.push(opts); },
    },
    on(event, handler) { handlers[event] = handler; },
    logger: { warn(...args) { warnings.push(args); } },
    variables, sections, warnings, handlers, guards,
  };
}

export const agentFor = (id) => ({ session: { id } });
