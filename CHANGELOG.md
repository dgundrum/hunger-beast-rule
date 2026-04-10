# Changelog

## 1.0.0

- Initial release
- Implements the Hunger Beast Rule for wod5e (Vampire: The Masquerade 5th Edition)
- Patches WOD5eDice.Roll via dynamic ES module import for sheet button rolls
- Patches WOD5E.api.Roll for macro and chat button rolls
- Roll dialog indicator banner showing when and how the rule has applied
- GM-only chat notification on rule trigger (toggleable)
- Configurable roll categories:
  - Physical attributes (Strength, Dexterity, Stamina) — default on
  - Combat skills (Brawl, Melee, Firearms, Athletics) — default on
  - Pursuit & survival skills (Drive, Stealth, Survival) — default on
  - Intimidation — default on
  - All skill rolls (nuclear option, overrides all categories) — default off
- Blood Surge interaction: surge dice added on top of Hunger floor as normal dice
- Foundry v12/v13 compatible, wod5e 5.0.0+
