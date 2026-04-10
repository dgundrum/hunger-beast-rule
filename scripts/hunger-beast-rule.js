/**
 * Hunger Beast Rule — wod5e House Rule Module
 * ============================================
 *
 * House Rule:
 *   When a vampire's total dice pool (basic + advanced) is LESS than their
 *   current Hunger on a Beast-driven roll, the Hunger dice are raised to equal
 *   the actor's full Hunger value. Any surplus dice (e.g. Blood Surge) remain
 *   as normal vampire dice on top.
 *
 * Configurable roll categories (all default to current implementation):
 *   - All skill rolls (overrides everything below)
 *   - Physical attributes (Strength, Dexterity, Stamina)
 *   - Combat skills (Brawl, Melee, Firearms, Athletics)
 *   - Pursuit & survival skills (Drive, Stealth, Survival)
 *   - Intimidation
 */

const MODULE_ID = 'hunger-beast-rule'

// ── Selector sets ─────────────────────────────────────────────────────────

const PHYSICAL_ATTRIBUTES = new Set(['physical'])

const COMBAT_SKILLS = new Set([
  'skills.brawl',
  'skills.melee',
  'skills.firearms',
  'skills.athletics'
])

const PURSUIT_SKILLS = new Set([
  'skills.drive',
  'skills.stealth',
  'skills.survival'
])

const INTIMIDATION = new Set(['skills.intimidation'])

// All skills combined — used when allSkills setting is on
const ALL_SKILLS = new Set([
  'skills.academics',
  'skills.animal_ken',
  'skills.athletics',
  'skills.awareness',
  'skills.brawl',
  'skills.crafter',
  'skills.drive',
  'skills.etiquette',
  'skills.finance',
  'skills.firearms',
  'skills.insight',
  'skills.intimidation',
  'skills.investigation',
  'skills.languages',
  'skills.leadership',
  'skills.larceny',
  'skills.medicine',
  'skills.melee',
  'skills.occult',
  'skills.performance',
  'skills.persuasion',
  'skills.politics',
  'skills.science',
  'skills.stealth',
  'skills.streetwise',
  'skills.subterfuge',
  'skills.survival',
  'skills.technology'
])

// ── Beast roll classification ─────────────────────────────────────────────

function isBeastRoll (selectors = []) {
  if (!selectors || selectors.length === 0) return false
  const arr = typeof selectors === 'string' ? selectors.split(' ') : selectors
  const selectorSet = new Set(arr)

  // ALL SKILLS overrides everything
  if (game.settings.get(MODULE_ID, 'allSkills')) {
    // Trigger if any skill selector or any attribute selector is present
    for (const s of selectorSet) {
      if (s.startsWith('skills.') || s === 'physical' || s === 'mental' || s === 'social') {
        return true
      }
    }
    return false
  }

  // Physical attributes
  if (game.settings.get(MODULE_ID, 'physicalAttributes')) {
    for (const s of selectorSet) {
      if (PHYSICAL_ATTRIBUTES.has(s)) return true
    }
  }

  // Combat skills
  if (game.settings.get(MODULE_ID, 'combatSkills')) {
    for (const s of selectorSet) {
      if (COMBAT_SKILLS.has(s)) return true
    }
  }

  // Pursuit & survival
  if (game.settings.get(MODULE_ID, 'pursuitSkills')) {
    for (const s of selectorSet) {
      if (PURSUIT_SKILLS.has(s)) return true
    }
  }

  // Intimidation
  if (game.settings.get(MODULE_ID, 'intimidation')) {
    for (const s of selectorSet) {
      if (INTIMIDATION.has(s)) return true
    }
  }

  return false
}

// ── Core rule ─────────────────────────────────────────────────────────────

function applyBeastRule ({ basicDice, advancedDice, hunger, actorName }) {
  const totalPool = basicDice + advancedDice
  if (totalPool >= hunger) return { basicDice, advancedDice, triggered: false }

  const newAdvancedDice = hunger
  const newBasicDice = basicDice // surge/bonus dice survive as normal dice

  console.log(
    `[${MODULE_ID}] Beast Rule triggered for ${actorName}: ` +
    `pool ${totalPool} < hunger ${hunger}. ` +
    `Result: ${newBasicDice}dv + ${newAdvancedDice}dg`
  )

  if (game.settings.get(MODULE_ID, 'notifyOnTrigger')) {
    ChatMessage.create({
      content: `<em>${game.i18n.format('HBR.Notification', {
        name: actorName ?? 'Unknown',
        hunger,
        pool: totalPool
      })}</em>`,
      speaker: { alias: game.i18n.localize('HBR.ModuleName') },
      whisper: ChatMessage.getWhisperRecipients('GM')
    })
  }

  return { basicDice: newBasicDice, advancedDice: newAdvancedDice, triggered: true }
}

// ── Dialog indicator ──────────────────────────────────────────────────────

const pendingBeastIndicator = new Map()

function injectBeastIndicator (dialogElement, hunger, originalPool) {
  if (dialogElement.querySelector('.hbr-beast-indicator')) return

  const banner = document.createElement('div')
  banner.className = 'hbr-beast-indicator'
  banner.innerHTML = `
    <div class="hbr-banner">
      <span class="hbr-icon">☽</span>
      <span class="hbr-text">
        <strong>Beast Hungers</strong> — pool ${originalPool} &lt; Hunger ${hunger}.
        Hunger dice raised to ${hunger}.
      </span>
    </div>
  `

  const situationalMods = dialogElement.querySelector('.situational-modifiers')
  if (situationalMods) {
    situationalMods.parentNode.insertBefore(banner, situationalMods)
  } else {
    const content = dialogElement.querySelector('.dialog-content') ||
                    dialogElement.querySelector('.window-content') ||
                    dialogElement
    content.appendChild(banner)
  }
}

// ── Patch WOD5eDice.Roll ──────────────────────────────────────────────────

function wrapWOD5eDiceRoll (WOD5eDice) {
  const originalRoll = WOD5eDice.Roll.bind(WOD5eDice)

  WOD5eDice.Roll = async function (params) {
    if (!game.settings.get(MODULE_ID, 'enabled')) return originalRoll(params)

    const actor = params.actor
    const system = params.system ?? actor?.system?.gamesystem
    if (system !== 'vampire') return originalRoll(params)

    const rawSelectors = params.selectors ?? []
    const selectors = typeof rawSelectors === 'string'
      ? rawSelectors.split(' ') : rawSelectors
    if (!isBeastRoll(selectors)) return originalRoll(params)

    const hunger = actor?.system?.hunger?.value ?? 0
    if (hunger === 0) return originalRoll(params)

    const originalPool = (params.basicDice ?? 0) + (params.advancedDice ?? 0)

    const { basicDice, advancedDice, triggered } = applyBeastRule({
      basicDice: params.basicDice ?? 0,
      advancedDice: params.advancedDice ?? 0,
      hunger,
      actorName: actor?.name
    })

    if (triggered && actor?.uuid) {
      pendingBeastIndicator.set(actor.uuid, { hunger, originalPool })
    }

    return originalRoll(triggered ? { ...params, basicDice, advancedDice } : params)
  }

  console.log(`[${MODULE_ID}] WOD5eDice.Roll patched successfully.`)
}

// ── Fallback: patch public API ────────────────────────────────────────────

function patchPublicAPI () {
  if (typeof WOD5E === 'undefined' || !WOD5E?.api?.Roll) return false

  const originalRoll = WOD5E.api.Roll

  WOD5E.api.Roll = async function (params) {
    if (!game.settings.get(MODULE_ID, 'enabled')) return originalRoll(params)

    const actor = params.actor ?? game.actors.get(ChatMessage.getSpeaker().actor)
    const system = params.system ?? actor?.system?.gamesystem
    if (system !== 'vampire') return originalRoll(params)

    const rawSelectors = params.selectors ?? []
    const selectors = typeof rawSelectors === 'string'
      ? rawSelectors.split(' ') : rawSelectors
    if (!isBeastRoll(selectors)) return originalRoll(params)

    const hunger = actor?.system?.hunger?.value ?? 0
    if (hunger === 0) return originalRoll(params)

    const originalPool = (params.basicDice ?? 0) + (params.advancedDice ?? 0)

    const { basicDice, advancedDice, triggered } = applyBeastRule({
      basicDice: params.basicDice ?? 0,
      advancedDice: params.advancedDice ?? 0,
      hunger,
      actorName: actor?.name
    })

    if (triggered && actor?.uuid) {
      pendingBeastIndicator.set(actor.uuid, { hunger, originalPool })
    }

    return originalRoll(triggered ? { ...params, basicDice, advancedDice } : params)
  }

  console.log(`[${MODULE_ID}] WOD5E.api.Roll patched (fallback).`)
  return true
}

// ── Dialog injection hook ─────────────────────────────────────────────────

function registerDialogHook () {
  Hooks.on('renderDialogV2', (dialog, html) => {
    if (!game.settings.get(MODULE_ID, 'enabled')) return
    if (pendingBeastIndicator.size === 0) return

    const element = html instanceof HTMLElement ? html : html[0]
    if (!element) return

    const hasHungerDice = element.querySelector('#inputAdvancedDice')
    const hasDiceGroup = element.querySelector('.base-dice-group')
    if (!hasHungerDice || !hasDiceGroup) return

    const entries = [...pendingBeastIndicator.entries()]
    const [actorUuid, { hunger, originalPool }] = entries[entries.length - 1]

    injectBeastIndicator(element, hunger, originalPool)
    pendingBeastIndicator.delete(actorUuid)
  })
}

// ── Inject dialog styles ──────────────────────────────────────────────────

function injectStyles () {
  const style = document.createElement('style')
  style.id = 'hbr-styles'
  style.textContent = `
    .hbr-beast-indicator {
      margin: 6px 0 8px;
    }
    .hbr-banner {
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(139, 0, 0, 0.15);
      border: 1px solid rgba(196, 30, 58, 0.5);
      border-left: 3px solid #C41E3A;
      border-radius: 3px;
      padding: 6px 10px;
      font-size: 12px;
      line-height: 1.4;
      color: #e8dcc8;
    }
    .hbr-icon {
      color: #C41E3A;
      font-size: 16px;
      flex-shrink: 0;
      line-height: 1;
    }
    .hbr-text strong {
      color: #fff;
      font-weight: 600;
    }
  `
  document.head.appendChild(style)
}

// ── Settings ──────────────────────────────────────────────────────────────

function registerSettings () {
  // Master toggle
  game.settings.register(MODULE_ID, 'enabled', {
    name: game.i18n.localize('HBR.Settings.Enabled'),
    hint: game.i18n.localize('HBR.Settings.EnabledHint'),
    scope: 'world',
    config: true,
    type: Boolean,
    default: true
  })

  // Notify toggle
  game.settings.register(MODULE_ID, 'notifyOnTrigger', {
    name: game.i18n.localize('HBR.Settings.NotifyOnTrigger'),
    hint: game.i18n.localize('HBR.Settings.NotifyOnTriggerHint'),
    scope: 'world',
    config: true,
    type: Boolean,
    default: true
  })

  // Separator hint — use a non-functional string setting as a section label
  // (Foundry doesn't have native section headers in settings, so we use a hint-only field)

  // ALL SKILLS — overrides all below
  game.settings.register(MODULE_ID, 'allSkills', {
    name: game.i18n.localize('HBR.Settings.AllSkills'),
    hint: game.i18n.localize('HBR.Settings.AllSkillsHint'),
    scope: 'world',
    config: true,
    type: Boolean,
    default: false
  })

  // Physical attributes
  game.settings.register(MODULE_ID, 'physicalAttributes', {
    name: game.i18n.localize('HBR.Settings.PhysicalAttributes'),
    hint: game.i18n.localize('HBR.Settings.PhysicalAttributesHint'),
    scope: 'world',
    config: true,
    type: Boolean,
    default: true
  })

  // Combat skills
  game.settings.register(MODULE_ID, 'combatSkills', {
    name: game.i18n.localize('HBR.Settings.CombatSkills'),
    hint: game.i18n.localize('HBR.Settings.CombatSkillsHint'),
    scope: 'world',
    config: true,
    type: Boolean,
    default: true
  })

  // Pursuit & survival skills
  game.settings.register(MODULE_ID, 'pursuitSkills', {
    name: game.i18n.localize('HBR.Settings.PursuitSkills'),
    hint: game.i18n.localize('HBR.Settings.PursuitSkillsHint'),
    scope: 'world',
    config: true,
    type: Boolean,
    default: true
  })

  // Intimidation
  game.settings.register(MODULE_ID, 'intimidation', {
    name: game.i18n.localize('HBR.Settings.Intimidation'),
    hint: game.i18n.localize('HBR.Settings.IntimidationHint'),
    scope: 'world',
    config: true,
    type: Boolean,
    default: true
  })
}

// ── Debug helper ──────────────────────────────────────────────────────────

function enableDebugLogging () {
  import('/systems/wod5e/system/scripts/system-rolls.js').then(m => {
    if (!m?.WOD5eDice) {
      console.warn('[HBR Debug] Could not reach WOD5eDice via import.')
      return
    }
    const current = m.WOD5eDice.Roll.bind(m.WOD5eDice)
    m.WOD5eDice.Roll = async (p) => {
      console.group('[HBR Debug] WOD5eDice.Roll intercepted')
      console.log('Actor:', p.actor?.name)
      console.log('System:', p.system ?? p.actor?.system?.gamesystem)
      console.log('basicDice:', p.basicDice)
      console.log('advancedDice:', p.advancedDice)
      console.log('selectors:', p.selectors)
      console.log('isBeastRoll:', isBeastRoll(p.selectors ?? []))
      console.log('hunger:', p.actor?.system?.hunger?.value)
      console.log('active settings:', {
        allSkills: game.settings.get(MODULE_ID, 'allSkills'),
        physicalAttributes: game.settings.get(MODULE_ID, 'physicalAttributes'),
        combatSkills: game.settings.get(MODULE_ID, 'combatSkills'),
        pursuitSkills: game.settings.get(MODULE_ID, 'pursuitSkills'),
        intimidation: game.settings.get(MODULE_ID, 'intimidation')
      })
      console.groupEnd()
      return current(p)
    }
    console.log('[HBR Debug] WOD5eDice.Roll debug logging enabled.')
  }).catch(e => console.error('[HBR Debug] Import failed:', e))
}

window.HungerBeastRule = {
  debugNextRoll: enableDebugLogging,
  isBeastRoll,
  PHYSICAL_ATTRIBUTES,
  COMBAT_SKILLS,
  PURSUIT_SKILLS,
  INTIMIDATION,
  ALL_SKILLS,
  pendingBeastIndicator
}

// ── Init ──────────────────────────────────────────────────────────────────

Hooks.once('init', () => {
  console.log(`[${MODULE_ID}] Initialising Hunger Beast Rule module.`)
  registerSettings()
  injectStyles()
})

Hooks.once('ready', async () => {
  let primarySuccess = false
  try {
    const systemModule = await import('/systems/wod5e/system/scripts/system-rolls.js')
    if (systemModule?.WOD5eDice) {
      wrapWOD5eDiceRoll(systemModule.WOD5eDice)
      primarySuccess = true
    }
  } catch (e) {
    console.warn(`[${MODULE_ID}] Dynamic import failed:`, e.message)
  }

  patchPublicAPI()
  registerDialogHook()

  if (!primarySuccess) {
    console.warn(`[${MODULE_ID}] Primary patch failed — sheet button rolls may not be intercepted.`)
  }
})
