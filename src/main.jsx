// The existing Canvas engine stays in charge of the game; only its artwork is replaced.
import WorldArt from '@/components/world/WorldArt';
import { installTowerEntry } from '@/tower/entry.js';
WorldArt();
installTowerEntry();