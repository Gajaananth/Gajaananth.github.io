import { useEffect, useState } from "react";
import { CITADEL_STATIONS, type StationMeta } from "../data/stations";
import { citadelState, subscribeStationChange } from "../components/3d/citadel/citadelSpline";

export function useActiveStation(): { index: number; station: StationMeta } {
  const [index, setIndex] = useState(() => citadelState.activeStationIndex);

  useEffect(() => {
    setIndex(citadelState.activeStationIndex);
    return subscribeStationChange((nextIdx) => {
      setIndex(nextIdx);
    });
  }, []);

  return {
    index,
    station: CITADEL_STATIONS[index] ?? CITADEL_STATIONS[0],
  };
}
