// GI-5 (REQ-626): the lucide component for each icon name of lib/iconWords.js (App side; exports draw the same names as SVG paths).
import { BarChart3, Brain, CheckCircle2, Clock, Coins, Database, FileText, Gauge, Layers, ListChecks, MapPin, MessageSquare, Monitor, Network, Phone, Receipt, Route, Scale, Send, ShieldCheck, ShoppingCart, SlidersHorizontal, Sparkles, Target, TrendingUp, Truck, Users } from 'lucide-react';

export const ICON_COMPONENTS = {
  trendUp: TrendingUp, brain: Brain, sliders: SlidersHorizontal, gauge: Gauge, shield: ShieldCheck, phone: Phone, checklist: ListChecks, pin: MapPin,
  network: Network, clock: Clock, receipt: Receipt, coin: Coins, scale: Scale, message: MessageSquare, monitor: Monitor, bars: BarChart3, route: Route,
  check: CheckCircle2, truck: Truck, document: FileText, cart: ShoppingCart, users: Users, database: Database, sparkles: Sparkles, layers: Layers, target: Target, send: Send,
};
