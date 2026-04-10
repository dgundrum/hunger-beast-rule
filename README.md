# Hunger Beast Rule

A module for [Foundry Virtual Tabletop](https://foundryvtt.com) implementing the **Hunger Beast Rule**, as I am calling it, for Vampire: The Masquerade 5th Edition, using the [World of Darkness 5e (wod5e)](https://foundryvtt.com/packages/wod5e/) game system.

This house rule has circulated in the VTM community and gained wider attention through **Dimension 20: City of Darkness**, which uses it as part of their chronicle rules.

Details of the implementation are based on what I've observed so far in D20's new season, as well as how I would implement it at my table. I am open to feedback to changing implementation details, or making more things configurable.

---

## What It Does

By RAW, when a vampire's dice pool is smaller than their Hunger, they simply roll fewer dice the pool is capped at its size and all dice become Hunger dice. This creates a hard ceiling that can feel anticlimactic, especially on Beast-driven actions where a starving vampire *should* be more dangerous, not less.

This module replaces that ceiling with a floor.

---

## The Rule

**When a vampire's total dice pool (basic + advanced) is lower than their Hunger on a Beast-driven roll:**

- The Hunger dice are raised to equal the actor's full Hunger value
- Any surplus dice such as those added by Blood Surge remain as normal vampire dice on top
- The roll proceeds with more total dice, but all the added dice are Hunger dice

**Example:** 
Pool = 2 (Strength 1 + Brawl 1), Hunger = 4, Blood Surge (+2 at Blood Potency 1)

| | Basic (dv) | Hunger (dg) | Total |
|---|---|---|---|
| RAW | 0 | 2 | 2 |
| With this rule + Surge | 2 | 4 | 6 |

The vampire becomes more capable but the Beast is driving. Every extra die is another opportunity for a Messy Critical or Bestial Failure.

---

## Beast-Driven Rolls

Which rolls trigger the rule is configurable in module settings. The defaults reflect the intended design predatory, violent, and survival-instinct driven actions.

**Default: ON**

| Category | Skills / Attributes |
|---|---|
| Physical attributes | Strength, Dexterity, Stamina (any roll using a physical attribute) |
| Combat skills | Brawl, Melee, Firearms, Athletics |
| Pursuit & survival | Drive, Stealth, Survival |
| Intimidation | The Beast is genuinely terrifying |

**Default: OFF**

| Category | Description |
|---|---|
| All skill rolls | Nuclear option applies the rule to every skill roll regardless of category. Overrides all other category settings. For storytellers who want to get nuts. |

**Never triggers on:**
- Discipline activations
- Willpower rolls
- Rouse checks
- Humanity / remorse rolls
- Rolls by non-vampire actors (ghouls, mortals, hunters, werewolves)
- Actors at Hunger 0

---

## Blood Surge Interaction

Blood Surge adds dice **on top of** the Hunger floor, not before it. Not all may agree with this decision of mine, but I feel the opposite way would nerf blood surges for a hungry vamp.

**Order of operations:**
1. Base pool is calculated (attribute + skill)
2. The Hunger floor is checked if pool < Hunger, Hunger dice are raised to equal Hunger
3. Blood Surge bonus dice are added as normal vampire dice above that floor

---

## Roll Dialog Indicator

When the rule modifies a roll, a banner appears in the roll dialog:

> ☽ **Beast Hungers** pool 2 < Hunger 4. Hunger dice raised to 4.

This is informational only. The dice inputs remain adjustable if the Storyteller decides the rule should not apply in a particular situation, they can manually correct the values before rolling.

---

## Module Settings

| Setting | Default | Description |
|---|---|---|
| Enable Hunger Beast Rule | On | Master toggle |
| Notify when rule triggers | On | GM-only chat message on trigger |
| ⚠ Apply to ALL skill rolls | Off | Overrides all category settings. Applies to every skill roll. |
| Physical attributes | On | Strength, Dexterity, Stamina |
| Combat skills | On | Brawl, Melee, Firearms, Athletics |
| Pursuit & survival skills | On | Drive, Stealth, Survival |
| Intimidation | On | Intimidation rolls |

All settings are world-scoped (GM controlled).

---

## Installation

**Via Foundry Package Manager:** 
Search for "Hunger Beast Rule" in the Add-on Modules browser.

**Via Manifest URL:**
```
https://raw.githubusercontent.com/dgundrum/hunger-beast-rule/main/module.json
```

**Manual:** 
Download the latest release zip, extract to your `Data/modules/hunger-beast-rule/` directory.

---

## Compatibility

| Software | Version |
|---|---|
| Foundry VTT | v12+ (verified v13) |
| wod5e system | 5.0.0+ |

This module patches `WOD5eDice.Roll` via dynamic ES module import of the wod5e system internals. It also patches `WOD5E.api.Roll` for rolls initiated via macros or the chat roll button. If wod5e significantly restructures its internal module paths in a future update, this module may require an update to match.

---

## Dark Pack

This module contains no licensed World of Darkness content. It implements only mechanical rules and contains no lore, setting text, artwork, or other protected material from Paradox Interactive or White Wolf.

---

## License

GNU General Public License v3.0 see [LICENSE.md](LICENSE.md)

---

## Credits

- House rule concept from the VTM community forums. If anyone can attribute this to a specific individual, let me know and I will add the credit here.
- As used in **Dimension 20: City of Darkness**
- Module by D.Gundrum
