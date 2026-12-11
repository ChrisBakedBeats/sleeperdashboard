import { useEffect, useState } from "react";
import type { Player } from "./sleeper";
import { entryFor, loadStats, type Stat, type StatsData } from "./stats";

type Card = [string, string];

const n0 = (n: number) => Math.round(n).toLocaleString();
const ratio = (a: number, b: number, digits = 1) => (b ? (a / b).toFixed(digits) : "-");

// Season totals for the stat lines that matter for each position.
function cardsFor(pos: string, t: Stat, games: number): Card[] {
  const v = (k: string) => t[k] ?? 0;
  const out: Card[] = [["Games", String(games)]];
  const rush: Card[] = [["Rush att", n0(v("rush_att"))], ["Rush yds", n0(v("rush_yd"))], ["Yds/carry", ratio(v("rush_yd"), v("rush_att"))], ["Rush TD", n0(v("rush_td"))]];
  const recv: Card[] = [["Targets", n0(v("rec_tgt"))], ["Receptions", n0(v("rec"))], ["Rec yds", n0(v("rec_yd"))], ["Yds/rec", ratio(v("rec_yd"), v("rec"))], ["Rec TD", n0(v("rec_td"))]];
  const fum: Card = ["Fumbles lost", n0(v("fum_lost"))];

  if (pos === "QB") {
    out.push(
      ["Completions", `${n0(v("pass_cmp"))}/${n0(v("pass_att"))}`], ["Comp %", v("pass_att") ? `${((v("pass_cmp") / v("pass_att")) * 100).toFixed(1)}%` : "-"],
      ["Pass yds", n0(v("pass_yd"))], ["Pass TD", n0(v("pass_td"))], ["INT", n0(v("pass_int"))], ["Sacks taken", n0(v("pass_sack"))],
      ["Rush att", n0(v("rush_att"))], ["Rush yds", n0(v("rush_yd"))], ["Rush TD", n0(v("rush_td"))], fum,
    );
  } else if (pos === "RB" || pos === "FB") out.push(...rush, ...recv, fum);
  else if (pos === "WR" || pos === "TE") out.push(...recv, ["Rush yds", n0(v("rush_yd"))], ["Rush TD", n0(v("rush_td"))], fum);
  else if (pos === "K") {
    const att = v("fgm") + v("fgmiss"), xatt = v("xpm") + v("xpmiss");
    out.push(
      ["FG made/att", `${n0(v("fgm"))}/${n0(att)}`], ["FG %", att ? `${((v("fgm") / att) * 100).toFixed(1)}%` : "-"],
      ["FG 40-49", n0(v("fgm_40_49"))], ["FG 50+", n0(v("fgm_50p"))],
      ["XP made/att", `${n0(v("xpm"))}/${n0(xatt)}`],
    );
  } else if (pos === "DEF") {
    out.push(
      ["Sacks", n0(v("sack"))], ["INT", n0(v("int"))], ["Fum rec", n0(v("fum_rec"))], ["Forced fum", n0(v("ff"))],
      ["TD", n0(v("def_td") + v("def_st_td"))], ["Safeties", n0(v("safe"))],
      ["Pts allowed", n0(v("pts_allow"))], ["Yds allowed", n0(v("yds_allow"))],
    );
  } else out.push(...rush, ...recv, fum);
  return out;
}

export default function SeasonStats({ id, p }: { id: string; p: Player }) {
  const [st, setSt] = useState<StatsData | null>();
  useEffect(() => { loadStats().then(setSt).catch(() => setSt(null)); }, []);

  let body;
  if (st === undefined) body = <p className="note">Loading season stats…</p>;
  else if (st === null || st.error) body = <p className="note">Season stats aren't available. They're built during each deploy. When running locally, run npm run data first.</p>;
  else {
    const entry = entryFor(st, id, p);
    if (!entry || !entry.weeks.length) body = <p className="note">No {st.season ?? "current season"} stats found for this player yet. They may not have played, or couldn't be matched by NFL ID or name.</p>;
    else {
      const totals: Stat = {};
      for (const w of entry.weeks) for (const [k, x] of Object.entries(w.s)) totals[k] = (totals[k] ?? 0) + x;
      body = (
        <>
          <dl className="bio">
            {cardsFor(p.pos, totals, entry.weeks.length).map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}
          </dl>
          <p className="note">{st.season} regular-season totals through week {st.through}. Games counts weeks with a recorded stat line.</p>
        </>
      );
    }
  }
  return (<><h3>Season stats</h3><section className="panel">{body}</section></>);
}
