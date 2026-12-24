import type { Database, Game } from "@/types/xenesis";
import { upgradePasses } from "./coupons";

/** In-place upgrade of the previous browser demo. Keep account IDs and scan history. */
export function upgrade(db: Database): Database {
  db.historicalPayments ??= [];
  db.settings.isSiteLive ??= true;
  db.settings.lockdownMessage ??= "";
  db.games = db.games.map((g) => {
    const { size, open, ...game } = g as Game & {
      size?: number;
      open?: boolean;
    };
    game.maxTeamSize ??= size ?? 1;
    game.minTeamSize ??= game.maxTeamSize;
    game.registrationOpen ??= open ?? true;
    game.announcementActive ??= false;
    return game;
  });
  upgradePasses(db);
  db.schemaVersion = 3;
  return db;
}
