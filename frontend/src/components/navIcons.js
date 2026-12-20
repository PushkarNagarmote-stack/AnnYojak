import {
  HandHeart,
  Inbox,
  LayoutDashboard,
  MapPin,
  PlusCircle,
  Route,
  SlidersHorizontal,
  Store,
} from "lucide-react";

const ICON_MAP = {
  LayoutDashboard,
  PlusCircle,
  MapPin,
  Route,
  Inbox,
  SlidersHorizontal,
  Store,
  HandHeart,
};

export function getNavIcon(name) {
  return ICON_MAP[name] || LayoutDashboard;
}
