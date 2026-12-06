// Entrée de l'application : la tour 3D est le jeu. Les anciens écrans 2D ont été retirés.
import { installTowerEntry } from '@/tower/entry.js';
import { installGameTheme } from '@/theme/gameTheme.js';
import { installLanding, dismissBoot } from '@/landing/landing.js';
import { installCreateScreen } from '@/create/createScreen.js';
import { installCareer } from '@/career/index.js';
import { installProgressGuard } from '@/career/progressGuard.js';
import { installMissionBoardHooks } from '@/career/missionBoardHooks.js';
import { installGrowth } from '@/growth/index.js';
import { installPortraits } from '@/tower/portrait3d.js';
import installSpeech from '@/tower/speech.js';

installGameTheme();
installSpeech();
installTowerEntry();
installLanding();
installCreateScreen();
installCareer();
installProgressGuard();
installMissionBoardHooks();
installGrowth();
installPortraits();

// Filet de sécurité : l'écran de chargement ne reste jamais bloqué.
setTimeout(dismissBoot, 9000);