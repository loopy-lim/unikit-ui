import { autocomplete } from '@ui-sdk/core/autocomplete'
import { combobox } from '@ui-sdk/core/combobox'
import { command } from '@ui-sdk/core/command'
import { datePicker } from '@ui-sdk/core/date-picker'
import { listbox } from '@ui-sdk/core/listbox'
import { menu } from '@ui-sdk/core/menu'
import { navigationMenu } from '@ui-sdk/core/navigation-menu'
import { select } from '@ui-sdk/core/select'
import { timeline } from '@ui-sdk/core/timeline'
import { tokenInput } from '@ui-sdk/core/token-input'
import { toolbar } from '@ui-sdk/core/toolbar'
import { tree } from '@ui-sdk/core/tree'
import { waterfall } from '@ui-sdk/core/waterfall'
import type { InteractionCase } from './case-types'

const item = { slot: 'item', props: { value: 'notes', label: 'Notes' }, text: 'Notes' }
const trigger = { slot: 'trigger', tag: 'button', text: 'Options' }
const queryInput = { slot: 'input', tag: 'input' }
const token = { id: 'ada', type: 'mention', value: 'ada', label: '@Ada' }
type Context = Parameters<InteractionCase['run']>[0]
const state = (ctx: Context, field: string) => (ctx.instance.get() as Record<string, unknown>)[field]

const typeQuery: InteractionCase['run'] = ctx => {
  ctx.expect(state(ctx, 'query'), '')
  ctx.input('input', 'not')
  ctx.expect(state(ctx, 'query'), 'not')
}

const chooseItem: InteractionCase['run'] = ctx => {
  ctx.expect(state(ctx, 'value'), null)
  ctx.click('item')
  ctx.expect(state(ctx, 'value'), 'notes')
}

function traverse(ctx: Context, key: string) {
  const { root, first, second } = ctx.elements
  root.append(first, second)
  first.focus()
  ctx.expect(first.ownerDocument.activeElement === first, true)
  ctx.key('first', key)
  ctx.expect(first.ownerDocument.activeElement === second, true)
}

export const listCases: readonly InteractionCase[] = [
  { sdk: 'autocomplete', create: id => autocomplete({ id }), parts: [queryInput], run: typeQuery },
  { sdk: 'combobox', create: id => combobox({ id }), parts: [queryInput], run: typeQuery },
  { sdk: 'command', create: id => command({ id }), parts: [queryInput], run: typeQuery },
  {
    sdk: 'date-picker', create: id => datePicker({ id, defaultOpen: true }),
    parts: [{ slot: 'preset', props: { value: '2026-06-17' }, tag: 'button' }],
    run(ctx) {
      ctx.expect(state(ctx, 'value'), null)
      ctx.click('preset')
      ctx.expect(state(ctx, 'value'), '2026-06-17')
    },
  },
  { sdk: 'listbox', create: id => listbox({ id }), parts: [item], run: chooseItem },
  {
    sdk: 'menu', create: id => menu({ id }), parts: [trigger],
    run(ctx) {
      ctx.expect(state(ctx, 'open'), false)
      ctx.click('trigger')
      ctx.expect(state(ctx, 'open'), true)
    },
  },
  {
    sdk: 'navigation-menu', create: id => navigationMenu({ id }),
    parts: [{ ...trigger, props: { value: 'docs' } }],
    run(ctx) {
      ctx.expect(state(ctx, 'value'), null)
      ctx.click('trigger')
      ctx.expect(state(ctx, 'value'), 'docs')
    },
  },
  {
    sdk: 'select', create: id => select({ id }), parts: [trigger, item],
    run(ctx) {
      ctx.click('trigger')
      ctx.expect(state(ctx, 'open'), true)
      chooseItem(ctx)
      ctx.expect(state(ctx, 'open'), false)
    },
  },
  {
    sdk: 'timeline', create: id => timeline({ id, feed: true }),
    parts: [{ slot: 'root' }, { slot: 'item', name: 'first', props: { value: 'draft' } }, { slot: 'item', name: 'second', props: { value: 'published' } }],
    run: ctx => traverse(ctx, 'PageDown'),
  },
  {
    sdk: 'token-input', create: id => tokenInput({ id, defaultValue: ['Ask ', token] }),
    parts: [{ slot: 'token-remove', props: { token: 'ada' }, tag: 'button' }],
    run(ctx) {
      ctx.expect(state(ctx, 'value'), ['Ask ', token])
      ctx.click('token-remove')
      ctx.expect(state(ctx, 'value'), ['Ask '])
    },
  },
  {
    sdk: 'toolbar', create: id => toolbar({ id }),
    parts: [{ slot: 'root' }, { slot: 'button', tag: 'button', name: 'first', props: { id: 'back' } }, { slot: 'button', tag: 'button', name: 'second', props: { id: 'next' } }],
    run: ctx => traverse(ctx, 'ArrowRight'),
  },
  { sdk: 'tree', create: id => tree({ id, items: [{ value: 'notes', label: 'Notes' }] }), parts: [item], run: chooseItem },
  {
    sdk: 'waterfall', create: id => waterfall({ id, items: [{ value: 'trace', label: 'Trace', start: 0, duration: 20 }] }),
    parts: [{ slot: 'row', props: { value: 'trace' } }],
    run(ctx) {
      ctx.expect(state(ctx, 'value'), null)
      ctx.click('row')
      ctx.expect(state(ctx, 'value'), 'trace')
    },
  },
]
