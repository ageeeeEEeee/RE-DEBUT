import { Orbit } from 'lucide-react';
import twice from '../assets/group-marks/twice.svg';
import seventeen from '../assets/group-marks/seventeen.svg';
import blackpink from '../assets/group-marks/blackpink.svg';
import itzy from '../assets/group-marks/itzy.svg';
import ilife from '../assets/group-marks/ilife.svg';
import izna from '../assets/group-marks/izna.svg';
import ive from '../assets/group-marks/ive.svg';
import aespa from '../assets/group-marks/aespa.svg';

const marks: Record<string, string> = { twice, seventeen, blackpink, itzy, ilife, izna, ive, aespa };

export default function GroupMark({ groupId }: { groupId: string }) {
  const mark = marks[groupId];
  if (!mark) return <Orbit size={17} aria-hidden="true"/>;
  return <span className="journey-group-mark" style={{ maskImage: `url("${mark}")` }} aria-hidden="true"/>;
}
