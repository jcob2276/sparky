import { Cake, Car, CreditCard, FileText, HeartPulse, Home } from 'lucide-react';
import type { LifeObligationKind } from '@vanguard/domain';

export const KIND_ICON: Record<LifeObligationKind, typeof Cake> = {
  people: Cake, vehicle: Car, document: FileText, home: Home, finance: CreditCard, health_admin: HeartPulse,
};
