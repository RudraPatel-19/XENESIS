"use client";
import { useState } from "react";
import { Trophy, Play, CheckCircle2, Clock, Swords } from "lucide-react";
import { PageTitle } from "./DashboardShell";
import { useStore } from "./Store";
import { StatusBadge, Modal } from "./UI";

export interface MatchItem {
  id: string;
  gameId: string;
  gameName: string;
  round: "Quarterfinals" | "Semifinals" | "Finals";
  team1: string;
  team2: string;
  score1: number;
  score2: number;
  status: "Scheduled" | "Live" | "Completed";
  winner?: string;
}

export function Matches({ canEdit = false }: { canEdit?: boolean }) {
  const { data, notify } = useStore();
  const { games, registrations } = data;

  // Mock initial match brackets derived from registrations or default fixtures
  const [matches, setMatches] = useState<MatchItem[]>([
    {
      id: "m-1",
      gameId: games[0]?.id || "g1",
      gameName: games[0]?.name || "BGMI Championship",
      round: "Quarterfinals",
      team1: registrations[0]?.squad || "Team Alpha",
      team2: registrations[1]?.squad || "Team Beta",
      score1: 2,
      score2: 1,
      status: "Completed",
      winner: registrations[0]?.squad || "Team Alpha",
    },
    {
      id: "m-2",
      gameId: games[0]?.id || "g1",
      gameName: games[0]?.name || "BGMI Championship",
      round: "Quarterfinals",
      team1: registrations[2]?.squad || "Team Gamma",
      team2: registrations[3]?.squad || "Team Delta",
      score1: 0,
      score2: 2,
      status: "Completed",
      winner: registrations[3]?.squad || "Team Delta",
    },
    {
      id: "m-3",
      gameId: games[0]?.id || "g1",
      gameName: games[0]?.name || "BGMI Championship",
      round: "Semifinals",
      team1: registrations[0]?.squad || "Team Alpha",
      team2: registrations[3]?.squad || "Team Delta",
      score1: 15,
      score2: 18,
      status: "Live",
    },
    {
      id: "m-4",
      gameId: games[0]?.id || "g1",
      gameName: games[0]?.name || "BGMI Championship",
      round: "Finals",
      team1: "TBD",
      team2: "TBD",
      score1: 0,
      score2: 0,
      status: "Scheduled",
    },
  ]);

  const [activeMatch, setActiveMatch] = useState<MatchItem | null>(null);
  const [s1, setS1] = useState(0);
  const [s2, setS2] = useState(0);
  const [status, setStatus] = useState<"Scheduled" | "Live" | "Completed">("Live");

  function saveScore() {
    if (!activeMatch) return;
    const winner =
      status === "Completed"
        ? s1 > s2
          ? activeMatch.team1
          : s2 > s1
          ? activeMatch.team2
          : "Draw"
        : undefined;

    setMatches((prev) =>
      prev.map((m) =>
        m.id === activeMatch.id
          ? { ...m, score1: s1, score2: s2, status, winner }
          : m
      )
    );
    notify("Match score updated successfully");
    setActiveMatch(null);
  }

  const rounds = ["Quarterfinals", "Semifinals", "Finals"] as const;

  return (
    <div className="space-y-6">
      <PageTitle
        title="Live tournament brackets & scores"
        subtitle="Real-time match progression and score tracking across championship rounds."
      />

      <div className="grid gap-6">
        {rounds.map((round) => {
          const roundMatches = matches.filter((m) => m.round === round);
          if (!roundMatches.length) return null;
          return (
            <div key={round} className="panel pad">
              <div className="flex items-center justify-between mb-4">
                <h2 className="panelTitle flex items-center gap-2">
                  <Swords size={20} className="text-[#ff781e]" />
                  {round}
                </h2>
                <span className="badge amber">{roundMatches.length} Matches</span>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {roundMatches.map((m) => (
                  <div
                    key={m.id}
                    className="p-4 rounded-lg bg-[#0e1117] border border-[rgba(255,255,255,0.08)] flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center justify-between">
                      <small className="text-[#9ca3af] font-semibold">{m.gameName}</small>
                      <StatusBadge value={m.status === "Live" ? "Confirmed" : m.status} />
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <div className="space-y-1">
                        <div className={`font-bold ${m.winner === m.team1 ? "text-[#59e4b3]" : "text-white"}`}>
                          {m.team1}
                        </div>
                        <div className={`font-bold ${m.winner === m.team2 ? "text-[#59e4b3]" : "text-white"}`}>
                          {m.team2}
                        </div>
                      </div>
                      <div className="text-right font-mono font-bold text-lg space-y-1">
                        <div className="text-[#ff781e]">{m.score1}</div>
                        <div className="text-[#ff781e]">{m.score2}</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[rgba(255,255,255,0.06)]">
                      <small className="text-gray-400">
                        {m.winner ? `Winner: ${m.winner}` : m.status === "Live" ? "Match in progress" : "Upcoming fixture"}
                      </small>
                      {canEdit && (
                        <button
                          className="btn secondary small"
                          onClick={() => {
                            setActiveMatch(m);
                            setS1(m.score1);
                            setS2(m.score2);
                            setStatus(m.status);
                          }}
                        >
                          Update score
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {activeMatch && (
        <Modal title={`Update Score — ${activeMatch.team1} vs ${activeMatch.team2}`} close={() => setActiveMatch(null)}>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <label>
                {activeMatch.team1} Score
                <input
                  type="number"
                  className="w-full mt-1 bg-[#141821] border border-[rgba(255,255,255,0.12)] rounded px-3 py-2 text-white"
                  value={s1}
                  onChange={(e) => setS1(parseInt(e.target.value) || 0)}
                />
              </label>
              <label>
                {activeMatch.team2} Score
                <input
                  type="number"
                  className="w-full mt-1 bg-[#141821] border border-[rgba(255,255,255,0.12)] rounded px-3 py-2 text-white"
                  value={s2}
                  onChange={(e) => setS2(parseInt(e.target.value) || 0)}
                />
              </label>
            </div>
            <label>
              Match Status
              <select
                className="w-full mt-1 bg-[#141821] border border-[rgba(255,255,255,0.12)] rounded px-3 py-2 text-white"
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
              >
                <option value="Scheduled">Scheduled</option>
                <option value="Live">Live</option>
                <option value="Completed">Completed</option>
              </select>
            </label>
            <div className="flex justify-end gap-3 pt-4">
              <button className="btn secondary" onClick={() => setActiveMatch(null)}>
                Cancel
              </button>
              <button className="btn" onClick={saveScore}>
                Save Match Score
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
