#!/usr/bin/env node
const { readFileSync, writeFileSync } = require('node:fs');
const { transform } = require('lightningcss');

function compileMotionCss(css, filename = 'motion.css') {
  const keyframes = Object.create(null);
  const classes = [];
  const fail = message => { throw new Error(`${filename}: ${message}`); };
  const number = n => Number(n.toPrecision(7));
  const time = t => number(t.value * (t.type === 'seconds' ? 1000 : 1));
  const duration = t => t.value >= 0 ? time(t) : fail('negative duration');
  const unprefixed = prefix => { if (prefix?.length) fail('vendor prefixes are not supported'); };
  const timing = t => ['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out'].includes(t.type) ? t.type : fail(`unsupported easing: ${t.type}`);
  const properties = new Map(Object.entries({ opacity: 'opacity', transform: 'transform', 'background-color': 'backgroundColor', 'border-color': 'borderColor' }));
  function transforms({ type, value }) {
    if (['translateX', 'translateY'].includes(type) && value.type === 'dimension' && value.value.unit === 'px') return [{ [type]: number(value.value.value) }];
    if (['scaleX', 'scaleY'].includes(type) && value.type === 'number') return [{ [type]: number(value.value) }];
    if (type === 'scale' && value.every(v => v.type === 'number')) return [{ scaleX: number(value[0].value) }, { scaleY: number(value[1].value) }];
    if (type === 'rotate' && ['deg', 'rad', 'turn', 'grad'].includes(value.type)) return [{ rotate: `${number(value.value * ({ deg: 1, rad: 180 / Math.PI, turn: 360, grad: 0.9 })[value.type])}deg` }];
    return fail(`unsupported transform or unit: ${type}`);
  }
  function declarations(block) {
    if (block.importantDeclarations.length) fail('!important is not supported');
    for (const d of block.declarations) unprefixed(d.vendorPrefix);
    return block.declarations;
  }
  function readRule(rule) {
    const r = rule.value;
    if (rule.type === 'keyframes') {
      unprefixed(r.vendorPrefix);
      const name = r.name.value;
      if (r.name.type !== 'ident' || Object.hasOwn(keyframes, name) || ['__proto__', 'constructor', 'prototype'].includes(name)) fail(`invalid or duplicate keyframes: ${name}`);
      const frames = {};
      for (const frame of r.keyframes) {
        const style = {};
        for (const { property, value } of declarations(frame.declarations)) {
          if (property === 'opacity') style.opacity = number(value);
          else if (property === 'transform') style.transform = value.flatMap(transforms);
          else fail(`unsupported keyframe property: ${property}`);
        }
        for (const s of frame.selectors) {
          const offset = s.type === 'from' ? 0 : s.type === 'to' ? 100 : s.type === 'percentage' ? number(s.value * 100) : fail('unsupported keyframe selector');
          if (offset < 0 || offset > 100) fail('keyframe offset must be 0–100%');
          const key = `${offset}%`;
          frames[key] = { ...frames[key], ...style };
        }
      }
      keyframes[name] = frames;
      return;
    }
    if (rule.type !== 'style' || r.rules.length) fail(`unsupported rule: ${rule.type}`);
    const style = {};
    for (const { property, value } of declarations(r.declarations)) {
      if (property === 'animation' && value.length === 1) {
        const a = value[0];
        if (a.name.type !== 'ident' || a.timeline.type !== 'auto') fail('expected a named keyframe animation');
        if (a.iterationCount.type === 'number' && a.iterationCount.value < 0) fail('negative iteration count');
        Object.assign(style, {
          animationName: a.name.value,
          animationDuration: duration(a.duration),
          animationTimingFunction: timing(a.timingFunction),
          animationDelay: time(a.delay),
          animationIterationCount: a.iterationCount.type === 'infinite' ? 'infinite' : number(a.iterationCount.value),
          animationDirection: a.direction,
          animationFillMode: a.fillMode,
          animationPlayState: a.playState,
        });
      } else if (property === 'transition') {
        Object.assign(style, {
          transitionProperty: value.map(t => {
            unprefixed(t.property.vendor_prefix);
            return properties.get(t.property.property) ?? fail(`unsupported transition property: ${t.property.property}`);
          }),
          transitionDuration: value.map(t => duration(t.duration)),
          transitionDelay: value.map(t => time(t.delay)),
          transitionTimingFunction: value.map(t => timing(t.timingFunction)),
        });
      } else fail(`expected animation or transition shorthand, got ${property}`);
    }
    for (const selector of r.selectors) {
      const [c] = selector;
      if (selector.length !== 1 || c.type !== 'class' || !/^motion-[a-zA-Z0-9_-]+$/.test(c.name)) fail('expected a single .motion-* class selector');
      classes.push({ name: c.name, style });
    }
  }
  transform({ filename, code: Buffer.from(css), visitor: { StyleSheet(sheet) { for (const rule of sheet.rules) readRule(rule); } } });
  for (const { style } of classes) {
    if (style.animationName && !Object.hasOwn(keyframes, style.animationName)) fail(`missing @keyframes ${style.animationName}`);
  }
  return { keyframes, classes };
}

module.exports = { compileMotionCss };
if (require.main === module) {
  const [source, target, flag] = process.argv.slice(2);
  if (!source || !target || (flag && flag !== '--check')) throw new Error('Usage: unikit-motion-css source.css generated.ts [--check]');
  const sheet = compileMotionCss(readFileSync(source, 'utf8'), source);
  const output = `import type { MotionStylesheet } from "@unikit-bridge/ui/motion";\n\nconst stylesheet: MotionStylesheet = ${JSON.stringify(sheet, null, 2)};\n\nexport default stylesheet;\n`;
  if (flag === '--check') {
    if (output !== readFileSync(target, 'utf8')) throw new Error(`Stale motion stylesheet: ${target}`);
  } else writeFileSync(target, output);
}
