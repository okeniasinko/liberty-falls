# Liberty Falls: design notes

## The match

Two factions, Rustborn (top right) and Tidewatch (bottom left), five roles each. Destroy the enemy Main Base to win. Bot matches last 12 minutes at the median, and 80% fall between 7.5 and 16.3. After 14 minutes buildings slowly weaken so every match ends.

## Taken straight from the brief

- The sketch layout: Main Base in each corner, energy and weapons bases along one edge, farm and oil along the other, two mid towers per side, river down the middle with the swarm at its centre.
- Every outer base (oil, farm, weapons, energy) is itself one big attacking tower, with two watchtowers on opposite sides that cover the whole yard. The big tower takes 70% less damage while a watchtower stands. Each fires differently: fireballs, slowing spores, a fast cannon, heavy bolts.
- Every fallen base adds 3 seconds to its owner's respawn and weakens the Main Base.
- Cooldowns shrink with level. Dodge and ultimate recharge separately.
- Reeds (the hatched areas) hide you from enemies and their minimap. The server never sends hidden players to the other side, so a modified browser cannot reveal them.
- Swarm creatures you beat fight for you, up to five at once.

## Where the brief left room

| Brief | What the game does now |
|---|---|
| Dragon gives +0.8 damage | Adds 0.8x your base attack to every hit, for the whole faction, for 80 seconds |
| Lost bases weaken the main tower | The Main Base blocks 15% of damage for each of the six other positions still standing |
| Bring supplies to undo lost bases | 45 supplies at the Main Base remove one 3 second penalty |
| Mid towers match energy and oil | One heavy cannon plus a second light gun |
| City prosperity | Supplies beyond penalties raise the city to level 4; each level gives 4% health and damage |
| Supply chain | Trucks drive from bases to the Main Base and can be destroyed for loot |
| Items like Mobile Legends | A workbench at the Main Base sells 8 items (6 slots) and two weapon tiers, paid in parts. Recipes are shown like a crafting table |
| Heal near the main tower, less as supplies drop | Your Main Base is the only place that heals (medic skills and Leech Fangs still work in a fight). Within 16 m of it you heal at least 2.5% of your health a second. The farm adds 1.5% per level. Each base's trucks feed the rate, and it fades by half every 90 s, so lost bases mean weaker healing |
| Levelling makes you stronger | Each level adds the role's health and attack per level (for example +150 health, +8 attack for the Attacker) |
| Kills drop supplies | A downed survivor drops 3 or more piles of parts, marked with a gold beam |
| Weapons with ammunition | Guns have magazines and reload. Found guns carry spare rounds; when those run out each reload uses 1 ammo or energy you carry |
| Throwables | Smoke hides, firebombs burn, flashbangs blind (whole screen) and stun, the bear trap holds, the shock grenade blasts people apart and stuns, the scrap mine flings people 5 to 9 m |

## Not in yet

- Accounts, ranks, unlocks, skins, voice or text chat.
- More than one hero per role, and a hero-specific passive.
- Music. Sounds are generated in code.
