import React from 'react';
import {
  Wifi,
  Car,
  Bell,
  Zap,
  Landmark,
  Users,
  Flame,
  ShieldCheck,
  Wind,
  Bath,
  CheckCircle2,
} from 'lucide-react';

export const FacilityIcon: React.FC<{ icon: string; size?: number }> = ({ icon, size = 22 }) => {
  const props = { size, strokeWidth: 1.75, 'aria-hidden': true as const };

  switch (icon) {
    case 'wifi':
      return <Wifi {...props} />;
    case 'car':
      return <Car {...props} />;
    case 'bell':
      return <Bell {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'landmark':
      return <Landmark {...props} />;
    case 'users':
      return <Users {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'shield':
      return <ShieldCheck {...props} />;
    case 'wind':
      return <Wind {...props} />;
    case 'bath':
      return <Bath {...props} />;
    default:
      return <CheckCircle2 {...props} />;
  }
};
