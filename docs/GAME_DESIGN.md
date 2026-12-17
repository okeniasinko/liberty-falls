# Liberty Falls: design notes

## The match

Two factions, Rustborn (top right) and Tidewatch (bottom left), five roles each. Destroy the enemy Main Base to win. Bot matches last 12 minutes at the median, and 80% fall between 7.5 and 16.3. After 14 minutes buildings slowly weaken so every match ends.

## Taken straight from the brief

- The sketch layout: Main Base in each corner, energy and weapons bases along one edge, farm and oil along the other, two mid towers per side, river down the middle with the swarm at its centre.
- Tower strength: oil has five weak mini towers and weapons has four small ones with the same damage. Farm has one mage tower and energy one volt tower, both much stronger.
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
| Mid towers match energy and oil | One cannon at energy strength plus a second gun at oil strength |
| City prosperity | Supplies beyond penalties raise the city to level 4; each level gives 4% health and damage |
| Supply chain | Trucks drive from bases to the Main Base and can be destroyed for loot |
| Tokens | Earned from fights and found on the map, spent on four personal upgrades |

## Not in yet

- Accounts, ranks, unlocks, skins, voice or text chat.
- More than one hero per role, and a hero-specific passive.
- Music. Sounds are generated in code.
