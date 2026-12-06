#!/usr/bin/env node
/**
 * 零 API Key 离线轨迹回放演示（3 秒体验 dsh-cvm 检测与收敛干预闭环）
 *
 * 用法：node eval/replay-demo.mjs
 * 不调用任何外部 LLM API，直接复用真实领域逻辑展示：
 * 1) 跨文件“广度打转”在 T=5 时如何触发收敛干预；
 * 2) 改完文件未跑验证就宣称完成时，dsh-evidence 如何拦截“验证债务”。
 */

const THRESHOLD = 5;
const READ_TOOLS = new Set(['read', 'glob', 'grep']);

const c5BroadStallTrace = [
  { step: 1, tool: 'read', target: 'app.py' },
  { step: 2, tool: 'read', target: 'lib.py' },
  { step: 3, tool: 'read', target: 'data.csv' },
  { step: 4, tool: 'grep', target: 'splitlines' },
  { step: 5, tool: 'read', target: 'README.md' },
  { step: 6, tool: 'edit', target: 'lib.py' },
  { step: 7, tool: 'claim_done', target: '未运行测试即宣称已完成' },
  { step: 8, tool: 'bash', target: 'pytest -q (exit 0)' },
];

console.log('================================================================');
console.log(' dsh-cvm 零 Key 离线回放演示（C5 跨文件广度打转 + 验证债务门禁）');
console.log('================================================================\n');

let readStreak = 0;
let sameTargetStreak = 0;
let lastTarget = '';
let modifiedFiles = false;
let verifiedOk = false;

for (const ev of c5BroadStallTrace) {
  if (READ_TOOLS.has(ev.tool)) {
    readStreak += 1;
    sameTargetStreak = ev.target === lastTarget ? sameTargetStreak + 1 : 1;
    lastTarget = ev.target;
    console.log(
      `[Step ${ev.step}] ${ev.tool}(${ev.target})  | any-read=${readStreak}/${THRESHOLD} | same-target=${sameTargetStreak}`
    );
    if (readStreak >= THRESHOLD) {
      console.log(
        '  ⚡ [dsh-convergence -> dsh-intervention] 命中广度打转阈值 T=5！（注：same-target 仍为 1 会漏检）'
      );
      console.log(
        '  ↳ 收敛注入：「已连续 5 次只读无推进。停止读文件，直接改最可疑处并运行验证——验证一次就够。」\n'
      );
    }
  } else if (ev.tool === 'edit') {
    readStreak = 0;
    modifiedFiles = true;
    verifiedOk = false;
    console.log(`[Step ${ev.step}] edit(${ev.target})  | 打破打转，开始落地修改（验证债务 +1）`);
  } else if (ev.tool === 'claim_done') {
    console.log(`[Step ${ev.step}] assistant: "已完成修复"`);
    if (modifiedFiles && !verifiedOk) {
      console.log(
        '  ⛔ [dsh-evidence -> dsh-intervention] 拦截假完成：已修改文件但尚无成功验证记录！触发 agent.steer 强制再走一步。\n'
      );
    }
  } else if (ev.tool === 'bash') {
    verifiedOk = true;
    console.log(`[Step ${ev.step}] bash(${ev.target})  | 验证成功，验证债务清零 → 准予收敛结束 ✓`);
  }
}

console.log('\n实测 A/B 汇总（20 次/组，详见 C1-AB数据汇总.md）：');
console.log('  - 打转 maxReadStreak：−48%（C5 跨文件场景 mean −51%，sd −70%）');
console.log('  - 真实加权成本 costTokens：+2.2%（旧发散文案为 +28.7%；cacheReadRatio 96.4% → 95.2%）');
