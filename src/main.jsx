// The existing Canvas engine stays in charge of the game; only its artwork is replaced.
import WorldArt from '@/components/world/WorldArt';
import { installTowerEntry } from '@/tower/entry.js';
import { installGameTheme } from '@/theme/gameTheme.js';
import { installLanding } from '@/landing/landing.js';
import { installCreateScreen } from '@/create/createScreen.js';
import { installCareer } from '@/career/index.js';

WorldArt();
installGameTheme();
installTowerEntry();
installLanding();
installCreateScreen();
installCareer();